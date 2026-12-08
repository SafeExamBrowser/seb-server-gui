import { afterEach, describe, expect, it, vi } from "vitest";

import {
    booleanCellValue,
    getBooleanValue,
    getCellsToSave,
} from "@/components/widgets/sebSettings/helpers/settingsTable.ts";

const row = {
    listIndex: 0,
    rowValues: new Map([
        ["URLFilterRules.active", { id: 1, value: "1" }],
        ["URLFilterRules.regex", { id: 2, value: "false" }],
        ["URLFilterRules.expression", { id: 3, value: "e2e-rule" }],
    ]),
};

describe("a table row's save", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("leaves a cell it couldn't read as it is stored", () => {
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const active = getBooleanValue(row, new Map(), "URLFilterRules.active");
        expect(active).toBeUndefined();

        expect(
            getCellsToSave(row.rowValues, {
                "URLFilterRules.active": booleanCellValue(active),
                "URLFilterRules.regex": booleanCellValue(true),
                "URLFilterRules.expression": "e2e-rule-changed",
            }),
        ).toEqual([
            { id: 2, value: "true" },
            { id: 3, value: "e2e-rule-changed" },
        ]);
    });
});
