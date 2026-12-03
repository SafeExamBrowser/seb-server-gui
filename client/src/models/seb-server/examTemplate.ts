import { z } from "zod";

import {
    ClientGroupEnum,
    clientOSLimitedValues,
} from "@/models/seb-server/clientGroupEnum.ts";
import { IndicatorEnum } from "@/models/seb-server/monitoringEnums.ts";

// RGB hash translation:
// - the API delivers/expects colors without a "#", the app works with a "#"
// - decode adds the hash (API -> app), encode strips it (app -> API)
export const colorCodec = z.codec(z.string(), z.string(), {
    decode: (api) => (api.startsWith("#") ? api : `#${api}`),
    encode: (app) => (app.startsWith("#") ? app.slice(1) : app),
});

export const thresholdSchema = z.object({
    value: z.number(), // the value of the threshold, range from 0 to 100 (%) for Battery and WiFi
    color: colorCodec, // the hex color value with the "#"
});

export type Threshold = z.infer<typeof thresholdSchema>;

export const indicatorSchema = z.object({
    name: z.string(),
    type: z.enum([IndicatorEnum.BATTERY_STATUS, IndicatorEnum.WLAN_STATUS]),
    thresholds: z.array(thresholdSchema),
});

export type Indicator = z.infer<typeof indicatorSchema>;

export const indicatorExistingSchema = indicatorSchema.extend({
    id: z.number(),
});

export type IndicatorExisting = z.infer<typeof indicatorExistingSchema>;

const clientGroupBaseShape = {
    name: z.string(), // rules: min 3 - max 255 chars, unique within an exam template
    screenProctoringEnabled: z.boolean(),
};

const ipV4RangeShape = {
    type: z.literal(ClientGroupEnum.IP_V4_RANGE),
    ipRangeStart: z.string(), // rules: IP address
    ipRangeEnd: z.string(), // rules: IP address
};

const clientOSShape = {
    type: z.literal(ClientGroupEnum.CLIENT_OS),
    clientOS: z.enum(clientOSLimitedValues),
};

const nameRangeShape = {
    type: z.literal(ClientGroupEnum.NAME_ALPHABETICAL_RANGE),
    nameRangeStartLetter: z.string(), // rules: first letter must be before nameRangeEndLetter
    nameRangeEndLetter: z.string(), // rules: first letter must be after nameRangeStartLetter
};

const ipV4RangeGroupSchema = z.object({
    ...clientGroupBaseShape,
    ...ipV4RangeShape,
});
const clientOSGroupSchema = z.object({
    ...clientGroupBaseShape,
    ...clientOSShape,
});
const nameRangeGroupSchema = z.object({
    ...clientGroupBaseShape,
    ...nameRangeShape,
});

export const clientGroupSchema = z.discriminatedUnion("type", [
    ipV4RangeGroupSchema,
    clientOSGroupSchema,
    nameRangeGroupSchema,
]);

export const clientGroupExistingSchema = z.discriminatedUnion("type", [
    ipV4RangeGroupSchema.extend({ id: z.number() }),
    clientOSGroupSchema.extend({ id: z.number() }),
    nameRangeGroupSchema.extend({ id: z.number() }),
]);

export type ExamAttribute = {
    enableScreenProctoring: string; // mandatory, screen proctoring enabled flag
    spsCollectingStrategy?: string; // mandatory, name of collecting strategy selection: "CollectingStrategyEnum" --> EXAM|APPLY_SEB_GROUPS
    spsCollectingGroupName?: string; // mandatory, min 3 - max 255 chars, name of the collecting of fallback room
    spsCollectingGroupSize?: string; // not used yet, must be null or absent
    spsSEBGroupsSelection?: string; // optional, comma separated list of selected ClientGroupTemplate ids that are used for screen proctoring. (1)
    quitPassword?: string; // optional, is not used yet, ignore it
};

// (1)  spsSEBGroupsSelection: In the Wizard within the Screen Proctoring selection there is the type selection. This only is needed when the type selection is "APPLY_SEB_GROUPS"
//      In this case the Wizard should show existing ClientGroupTemplates in a list for selection. The system should then store the ids of the selected ClientGroupTemplates
// 	    as a comma separated string into "spsSEBGroupsSelection" (the backend matches the values against ClientGroupTemplate ids, not list positions)
