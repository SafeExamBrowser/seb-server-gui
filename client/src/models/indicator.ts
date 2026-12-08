import { z } from "zod";

import {
    zIndicator,
    zPageIndicator,
    zThreshold,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { colorCodec, requiredInt, tolerantEnum } from "@/models/codecs.ts";

export const INDICATOR_TYPE = zIndicator.shape.type.enum;
export const INDICATOR_TYPE_VALUES = zIndicator.shape.type.options;
export type IndicatorType = (typeof INDICATOR_TYPE_VALUES)[number];

const examIndicatorThresholdSchema = zThreshold.pick({ value: true }).extend({
    color: colorCodec.optional(),
});

export const examIndicatorSchema = zIndicator
    .pick({ name: true, icon: true })
    .extend({
        id: requiredInt(zIndicator.shape.id, "Indicator is missing its id"),
        type: tolerantEnum(zIndicator.shape.type),
        color: colorCodec.optional(),
        thresholds: z.array(examIndicatorThresholdSchema).optional(),
    });
export type ExamIndicator = z.infer<typeof examIndicatorSchema>;

export const examIndicatorPageSchema = zPageIndicator
    .pick({
        number_of_pages: true,
        page_number: true,
        page_size: true,
        sort: true,
    })
    .extend({
        content: z.array(examIndicatorSchema).optional(),
    });
