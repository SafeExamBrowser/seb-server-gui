import { z } from "zod";

import { zClientGroupTemplate } from "@/api/seb-server/generated/hey-api/zod.gen.ts";

// The Client Group of an exam template and of an exam (glossary: Client Group,
// Screen-Proctored Client Group). The app schemas below decode the field shapes of the
// exam template wire (`zClientGroupTemplate`), so another wire plugs in with one codec
// that maps its group onto those shapes and pipes into `clientGroupExistingSchema`, the
// way `examTemplateClientGroupSchema` narrows the exam template wire.

const { shape } = zClientGroupTemplate;

const clientGroupTypeSchema = shape.type.exclude(["NONE"]);

export const CLIENT_GROUP_TYPES = clientGroupTypeSchema.options;

const clientOSSchema = shape.clientOS.unwrap().exclude(["NONE"]);

export const CLIENT_OS_VALUES = clientOSSchema.options;

export type ClientOS = z.infer<typeof clientOSSchema>;

// the wire has one object for every group type, so the fields of a type are optional there
const requiredString = (wire: typeof shape.ipRangeStart, field: string) =>
    z.codec(wire, z.string(), {
        decode: (value) => {
            if (value === undefined) {
                throw new Error(`Client group is missing its ${field}`);
            }
            return value;
        },
        encode: (value) => value,
    });

const clientOSCodec = z.codec(shape.clientOS, clientOSSchema, {
    decode: (clientOS) => {
        if (clientOS === undefined || clientOS === "NONE") {
            throw new Error("Client OS group is missing its client OS");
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

const requiredId = z.codec(shape.id, z.int(), {
    decode: (id) => {
        if (id === undefined) {
            throw new Error("Client group response is missing its id");
        }
        return id;
    },
    encode: (id) => id,
});

const clientGroupBaseSchema = zClientGroupTemplate
    .pick({ name: true })
    .extend({ screenProctoringEnabled: screenProctoringEnabledCodec });

const ipV4RangeGroupSchema = clientGroupBaseSchema.extend({
    type: clientGroupTypeSchema.extract(["IP_V4_RANGE"]),
    ipRangeStart: requiredString(shape.ipRangeStart, "ipRangeStart"),
    ipRangeEnd: requiredString(shape.ipRangeEnd, "ipRangeEnd"),
});

const clientOSGroupSchema = clientGroupBaseSchema.extend({
    type: clientGroupTypeSchema.extract(["CLIENT_OS"]),
    clientOS: clientOSCodec,
});

const nameRangeGroupSchema = clientGroupBaseSchema.extend({
    type: clientGroupTypeSchema.extract(["NAME_ALPHABETICAL_RANGE"]),
    nameRangeStartLetter: requiredString(
        shape.nameRangeStartLetter,
        "nameRangeStartLetter",
    ),
    nameRangeEndLetter: requiredString(
        shape.nameRangeEndLetter,
        "nameRangeEndLetter",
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
        decode: (group) => {
            const { type } = group;
            if (type === "NONE") {
                throw new Error(`Client group ${group.name} has no type`);
            }
            return { ...group, type };
        },
        encode: (group) => group,
    },
);
