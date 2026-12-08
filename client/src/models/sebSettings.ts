import { z } from "zod";

import {
    zConfigurationAttribute,
    zSaveExamSebSettingsValueBody,
    zSebSettingsView,
    zTableRowValues,
    zValue,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { requiredInt } from "@/models/codecs.ts";

// The SEB settings of an exam and of a configuration template (an exam template's SEB settings) come
// from two controllers that answer with the same schemas, so one model serves both.

// whose SEB settings: an exam's or a configuration template's
export type SEBSettingsContainer = {
    isExam: boolean;
    containerId: number;
};

const viewTypeSchema = zSebSettingsView.shape.viewType.unwrap();

// the parts the SEB settings are read in, one per tab of the SEB settings panel
export const SEB_SETTINGS_VIEW_TYPE = viewTypeSchema.enum;
export type SEBSettingsViewType = z.infer<typeof viewTypeSchema>;

// The wire keys the settings by name; the GUI looks them up in a Map. Every view and every table
// row carries them.
const requiredMapByName = <S extends z.ZodType>(value: S, message: string) =>
    z.codec(
        z.record(z.string(), value).optional(),
        z.map(z.string(), z.custom<z.output<S>>()),
        {
            decode: (record, ctx) => {
                if (record === undefined) {
                    ctx.issues.push({ code: "custom", message, input: record });
                    return z.NEVER;
                }
                return new Map(Object.entries(record));
            },
            encode: (map) => Object.fromEntries(map),
        },
    );

// A SEB setting stores its value as a string. How it reads depends on the input that shows the
// setting, not on the attribute (a number input also shows selections), so the SEB settings panel
// reads and writes a value through the codec of its input.

// a checkbox; a setting without a value is unchecked
export const sebSettingBooleanCodec = z.codec(
    z.string().optional(),
    z.boolean(),
    {
        decode: (value, ctx) => {
            const checked = value?.toLowerCase() ?? "";
            if (checked === "" || checked === "false") {
                return false;
            }
            if (checked === "true") {
                return true;
            }
            ctx.issues.push({
                code: "custom",
                message: `"${value}" is neither checked nor unchecked`,
                input: value,
            });
            return z.NEVER;
        },
        encode: (checked) => (checked ? "true" : "false"),
    },
);

// a number; an empty value is no number
export const sebSettingNumberCodec = z.codec(
    z.string().optional(),
    z.number().optional(),
    {
        decode: (value, ctx) => {
            if (value === undefined || value.trim() === "") {
                return undefined;
            }
            const number = Number(value);
            if (Number.isNaN(number)) {
                ctx.issues.push({
                    code: "custom",
                    message: `"${value}" is not a number`,
                    input: value,
                });
                return z.NEVER;
            }
            return number;
        },
        encode: (number) => (number === undefined ? "" : String(number)),
    },
);

// a comma separated list, e.g. the allowed SEB versions or the options of a selection
export const sebSettingListCodec = z.codec(
    z.string().optional(),
    z.array(z.string()),
    {
        decode: (value) => (value ? value.split(",") : []),
        encode: (items) => items.join(","),
    },
);

// An argument of a permitted process. The setting stores them as
// "active=true|argument=-a,active=false|argument=-b", with the separators inside an argument escaped.
const permittedProcessArgumentSchema = z.object({
    active: z.boolean(),
    argument: z.string(),
});
export type PermittedProcessArgument = z.infer<
    typeof permittedProcessArgumentSchema
>;

const ARGUMENT_ESCAPES = [
    [",", "__COMMA__"],
    ["|", "__PIPE__"],
    ["=", "__EQ__"],
] as const;
const ARGUMENT_PATTERN = /^active=(true|false)\|argument=(.*)$/;

const escapeArgument = (argument: string) =>
    ARGUMENT_ESCAPES.reduce(
        (escaped, [separator, escape]) => escaped.replaceAll(separator, escape),
        argument,
    );

const unescapeArgument = (argument: string) =>
    ARGUMENT_ESCAPES.reduce(
        (unescaped, [separator, escape]) =>
            unescaped.replaceAll(escape, separator),
        argument,
    );

export const permittedProcessArgumentsCodec = z.codec(
    z.string().optional(),
    z.array(permittedProcessArgumentSchema),
    {
        decode: (value, ctx) => {
            if (!value) {
                return [];
            }
            const decoded: PermittedProcessArgument[] = [];
            for (const entry of value.split(",")) {
                const match = ARGUMENT_PATTERN.exec(entry);
                if (!match) {
                    ctx.issues.push({
                        code: "custom",
                        message: `"${entry}" is not an argument of a permitted process`,
                        input: value,
                    });
                    return z.NEVER;
                }
                decoded.push({
                    active: match[1] === "true",
                    argument: unescapeArgument(match[2]),
                });
            }
            return decoded;
        },
        encode: (args) =>
            args
                .map(
                    ({ active, argument }) =>
                        `active=${active}|argument=${escapeArgument(argument)}`,
                )
                .join(","),
    },
);

// a stored value, of a single setting or of a table cell; a save sends its id
export const sebSettingValueSchema = zValue.pick({ value: true }).extend({
    id: requiredInt(zValue.shape.id, "SEB setting value is missing its id"),
});
export type SEBSettingValue = z.infer<typeof sebSettingValueSchema>;

// what a save sends, to an exam's or a template's settings alike
export const sebSettingValueSaveSchema = zSaveExamSebSettingsValueBody;

// what the panel reads of a setting's attribute: the options of a selection and the value of a new
// table cell
const sebSettingAttributeSchema = zConfigurationAttribute
    .pick({ defaultValue: true })
    .extend({ resources: sebSettingListCodec });
export type SEBSettingAttribute = z.infer<typeof sebSettingAttributeSchema>;

export const sebSettingsTableRowSchema = zTableRowValues
    .pick({ listIndex: true, rowValues: true })
    .extend({
        listIndex: requiredInt(
            zTableRowValues.shape.listIndex,
            "SEB settings table row is missing its index",
        ),
        rowValues: requiredMapByName(
            sebSettingValueSchema,
            "SEB settings table row is missing its values",
        ),
    });
export type SEBSettingsTableRow = z.infer<typeof sebSettingsTableRowSchema>;

export const sebSettingsTableRowsSchema = z.array(sebSettingsTableRowSchema);

export const sebSettingsViewSchema = zSebSettingsView
    .pick({ attributes: true, singleValues: true, tableValues: true })
    .extend({
        attributes: requiredMapByName(
            sebSettingAttributeSchema,
            "SEB settings view is missing its attributes",
        ),
        singleValues: requiredMapByName(
            sebSettingValueSchema,
            "SEB settings view is missing its single values",
        ),
        tableValues: requiredMapByName(
            sebSettingsTableRowsSchema,
            "SEB settings view is missing its tables",
        ),
    });
export type SEBSettingsView = z.infer<typeof sebSettingsViewSchema>;
