import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
    permittedProcessArgumentsCodec,
    sebSettingBooleanCodec,
    sebSettingNumberCodec,
    sebSettingsViewSchema,
} from "@/models/sebSettings.ts";

describe("permittedProcessArgumentsCodec", () => {
    const stored =
        "active=true|argument=-a__COMMA__b,active=false|argument=x__PIPE__y__EQ__z";
    const args = [
        { active: true, argument: "-a,b" },
        { active: false, argument: "x|y=z" },
    ];

    it("reads the arguments, with the separators inside an argument", () => {
        expect(z.decode(permittedProcessArgumentsCodec, stored)).toEqual(args);
    });

    it("writes them as it reads them", () => {
        expect(z.encode(permittedProcessArgumentsCodec, args)).toBe(stored);
    });

    it("reads no value as no arguments", () => {
        expect(z.decode(permittedProcessArgumentsCodec, undefined)).toEqual([]);
        expect(z.decode(permittedProcessArgumentsCodec, "")).toEqual([]);
    });

    it("can't read an argument that is neither active nor inactive", () => {
        expect(
            z.safeDecode(
                permittedProcessArgumentsCodec,
                "active=yes|argument=-a",
            ).success,
        ).toBe(false);
    });

    it("can't read an entry that isn't an argument", () => {
        const result = z.safeDecode(
            permittedProcessArgumentsCodec,
            "active=true|argument=-a,-b",
        );
        expect(result.success).toBe(false);
        expect(result.error?.issues[0].message).toContain('"-b"');
    });
});

describe("sebSettingBooleanCodec", () => {
    it("reads true as checked, and false or no value as unchecked", () => {
        expect(z.decode(sebSettingBooleanCodec, "true")).toBe(true);
        expect(z.decode(sebSettingBooleanCodec, "TRUE")).toBe(true);
        expect(z.decode(sebSettingBooleanCodec, "false")).toBe(false);
        expect(z.decode(sebSettingBooleanCodec, undefined)).toBe(false);
        expect(z.decode(sebSettingBooleanCodec, "")).toBe(false);
    });

    it("can't read any other value", () => {
        expect(z.safeDecode(sebSettingBooleanCodec, "1").success).toBe(false);
    });
});

describe("sebSettingNumberCodec", () => {
    it("reads a number", () => {
        expect(z.decode(sebSettingNumberCodec, "1.5")).toBe(1.5);
    });

    it("reads an empty value as no number, and writes no number as one", () => {
        expect(z.decode(sebSettingNumberCodec, undefined)).toBeUndefined();
        expect(z.decode(sebSettingNumberCodec, " ")).toBeUndefined();
        expect(z.encode(sebSettingNumberCodec, undefined)).toBe("");
    });

    it("can't read a value that isn't a number", () => {
        expect(z.safeDecode(sebSettingNumberCodec, "1,5").success).toBe(false);
    });
});

describe("sebSettingsViewSchema", () => {
    it("reads the attributes, values and table rows by setting name", () => {
        const view = z.decode(sebSettingsViewSchema, {
            attributes: { URLFilterMessage: { resources: "0,1" } },
            singleValues: { URLFilterMessage: { id: 1, value: "0" } },
            tableValues: {
                URLFilterRules: [
                    {
                        listIndex: 0,
                        rowValues: {
                            "URLFilterRules.expression": { id: 2 },
                        },
                    },
                ],
            },
        });
        expect(view.attributes.get("URLFilterMessage")?.resources).toEqual([
            "0",
            "1",
        ]);
        expect(view.singleValues.get("URLFilterMessage")).toEqual({
            id: 1,
            value: "0",
        });
        expect(
            view.tableValues
                .get("URLFilterRules")?.[0]
                .rowValues.get("URLFilterRules.expression"),
        ).toEqual({ id: 2 });
    });

    it("can't read a view without its values, or a value without its id", () => {
        expect(
            z.safeDecode(sebSettingsViewSchema, {
                attributes: {},
                tableValues: {},
            }).success,
        ).toBe(false);
        expect(
            z.safeDecode(sebSettingsViewSchema, {
                attributes: {},
                singleValues: { allowQuit: { value: "true" } },
                tableValues: {},
            }).success,
        ).toBe(false);
    });
});
