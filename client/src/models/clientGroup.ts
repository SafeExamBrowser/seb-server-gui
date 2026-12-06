import { z } from "zod";

import {
    zClientGroup,
    zClientGroupTemplate,
    zPageClientGroup,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { requiredInt, requiredString } from "@/models/codecs.ts";
import type { DecodedPage } from "@/models/types.ts";

// The Client Group of an exam template and of an exam (glossary: Client Group,
// Screen-Proctored Client Group). The app schemas below decode the field shapes of the
// exam template wire (`zClientGroupTemplate`), so another wire plugs in with codecs
// that map its group onto those shapes and pipe into `clientGroupSchema` (a new group)
// or `clientGroupExistingSchema`, the way `examTemplateClientGroupSchema` narrows the
// exam template wire and the exam codecs at the end map the exam wire.

const { shape } = zClientGroupTemplate;

const clientGroupTypeSchema = shape.type.exclude(["NONE"]);

export const CLIENT_GROUP_TYPES = clientGroupTypeSchema.options;

const clientOSSchema = shape.clientOS.unwrap().exclude(["NONE"]);

export const CLIENT_OS_VALUES = clientOSSchema.options;

export type ClientOS = z.infer<typeof clientOSSchema>;

const clientOSCodec = z.codec(shape.clientOS, clientOSSchema, {
    decode: (clientOS, ctx) => {
        if (clientOS === undefined || clientOS === "NONE") {
            ctx.issues.push({
                code: "custom",
                message: "Client OS group is missing its client OS",
                input: clientOS,
            });
            return z.NEVER;
        }
        return clientOS;
    },
    encode: (clientOS) => clientOS,
});

// the backend treats an absent flag as false
const screenProctoringEnabledCodec = z.codec(
    shape.screenProctoringEnabled,
    z.boolean(),
    {
        decode: (enabled) => enabled ?? false,
        encode: (enabled) => enabled,
    },
);

const requiredId = requiredInt(
    shape.id,
    "Client group response is missing its id",
);

const clientGroupBaseSchema = zClientGroupTemplate
    .pick({ name: true })
    .extend({ screenProctoringEnabled: screenProctoringEnabledCodec });

// the wire has one object for every group type, so the fields of a type are optional there
const ipV4RangeGroupSchema = clientGroupBaseSchema.extend({
    type: clientGroupTypeSchema.extract(["IP_V4_RANGE"]),
    ipRangeStart: requiredString(
        shape.ipRangeStart,
        "Client group is missing its ipRangeStart",
    ),
    ipRangeEnd: requiredString(
        shape.ipRangeEnd,
        "Client group is missing its ipRangeEnd",
    ),
});

const clientOSGroupSchema = clientGroupBaseSchema.extend({
    type: clientGroupTypeSchema.extract(["CLIENT_OS"]),
    clientOS: clientOSCodec,
});

const nameRangeGroupSchema = clientGroupBaseSchema.extend({
    type: clientGroupTypeSchema.extract(["NAME_ALPHABETICAL_RANGE"]),
    nameRangeStartLetter: requiredString(
        shape.nameRangeStartLetter,
        "Client group is missing its nameRangeStartLetter",
    ),
    nameRangeEndLetter: requiredString(
        shape.nameRangeEndLetter,
        "Client group is missing its nameRangeEndLetter",
    ),
});

export const clientGroupSchema = z.discriminatedUnion("type", [
    ipV4RangeGroupSchema,
    clientOSGroupSchema,
    nameRangeGroupSchema,
]);

export type ClientGroup = z.infer<typeof clientGroupSchema>;

export const clientGroupExistingSchema = z.discriminatedUnion("type", [
    ipV4RangeGroupSchema.extend({ id: requiredId }),
    clientOSGroupSchema.extend({ id: requiredId }),
    nameRangeGroupSchema.extend({ id: requiredId }),
]);

export type ClientGroupExisting = z.infer<typeof clientGroupExistingSchema>;

// the exam template wire: its type can be NONE, which no group the app handles has
export const examTemplateClientGroupSchema = z.codec(
    zClientGroupTemplate,
    clientGroupExistingSchema,
    {
        decode: (group, ctx) => {
            const { type } = group;
            if (type === "NONE") {
                ctx.issues.push({
                    code: "custom",
                    message: `Client group ${group.name} has no type`,
                    input: group,
                });
                return z.NEVER;
            }
            return { ...group, type };
        },
        encode: (group) => group,
    },
);

// The exam wire names the screen-proctored flag isSPSGroup. The backend ignores it on create and edit:
// applying the exam's screen proctoring groups sets it (examService.applyScreenProctoringGroups).
const examWireClientGroupSchema = zClientGroup.pick({
    name: true,
    type: true,
    ipRangeStart: true,
    ipRangeEnd: true,
    clientOS: true,
    nameRangeStartLetter: true,
    nameRangeEndLetter: true,
    isSPSGroup: true,
});

// a new group of an exam, which gets its id from the backend
export const examClientGroupCreateSchema = z.codec(
    examWireClientGroupSchema.extend({ type: clientGroupTypeSchema }),
    clientGroupSchema,
    {
        decode: ({ isSPSGroup, ...group }) => ({
            ...group,
            screenProctoringEnabled: isSPSGroup,
        }),
        encode: ({ screenProctoringEnabled, ...group }) => ({
            ...group,
            isSPSGroup: screenProctoringEnabled,
        }),
    },
);

// like the exam template wire, its type can be NONE, which no group the app handles has
export const examClientGroupSchema = z.codec(
    examWireClientGroupSchema.extend({ id: zClientGroup.shape.id }),
    clientGroupExistingSchema,
    {
        decode: ({ isSPSGroup, ...group }, ctx) => {
            const { type } = group;
            if (type === "NONE") {
                ctx.issues.push({
                    code: "custom",
                    message: `Client group ${group.name} has no type`,
                    input: group,
                });
                return z.NEVER;
            }
            return { ...group, type, screenProctoringEnabled: isSPSGroup };
        },
        encode: ({ screenProctoringEnabled, ...group }) => ({
            ...group,
            isSPSGroup: screenProctoringEnabled,
        }),
    },
);

// the groups of an exam come as one page, of which the GUI reads the rows only
export const examClientGroupPageSchema = zPageClientGroup
    .pick({ content: true })
    .extend({ content: z.array(examClientGroupSchema).optional() });

export type ExamClientGroupPage = DecodedPage<
    z.infer<typeof examClientGroupPageSchema>
>;
