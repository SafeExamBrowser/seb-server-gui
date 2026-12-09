import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { readEntity } from "@/services/errors/wireCodec.ts";
import { editGate, type InvalidValuesArea } from "@/utils/invalidValues.ts";

const fromWire = (data: object): unknown => JSON.parse(JSON.stringify(data));

const examSchema = z.object({
    id: z.int(),
    quizName: z.string().max(10),
    type: z.enum(["MANAGED", "BYOD"]),
    status: z.enum(["UP_COMING", "RUNNING"]),
    supporter: z.array(z.string()),
    owner: z.string(),
});

const valid = {
    id: 1,
    quizName: "exam",
    type: "BYOD",
    status: "RUNNING",
    supporter: ["a"],
    owner: "admin",
};

const BASIC_SETTINGS = "examDetail.boxes.basicSettings.title";
const SUPERVISORS = "boxSupervisors.title";

const area: InvalidValuesArea = {
    fixIn: { type: BASIC_SETTINGS, supporter: SUPERVISORS },
    labels: {
        quizName: "examDetail.info.name",
        type: "examDetail.info.type",
        status: "examDetail.info.status",
        supporter: "boxSupervisors.title",
    },
};

const read = (changes: object) =>
    readEntity(examSchema, fromWire({ ...valid, ...changes }));

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("editGate", () => {
    it("leaves a box enabled while its entity is loading", () => {
        expect(editGate(area, SUPERVISORS)).toEqual({ disabled: false });
    });

    it("leaves a box enabled while the entity has no invalid value", () => {
        expect(editGate(area, SUPERVISORS, read({}))).toEqual({
            disabled: false,
        });
    });

    it("disables a box whose save would send a value another box fixes, and says where", () => {
        expect(editGate(area, SUPERVISORS, read({ type: "NEW_TYPE" }))).toEqual(
            {
                disabled: true,
                tooltip:
                    "Exam Type has an invalid value. Fix it in Basic Settings first.",
            },
        );
    });

    it("leaves a box enabled when its own form fixes the invalid value", () => {
        expect(
            editGate(area, BASIC_SETTINGS, read({ type: "NEW_TYPE" })),
        ).toEqual({ disabled: false });
    });

    it("disables a box whose save would send a value no form fixes", () => {
        expect(
            editGate(area, BASIC_SETTINGS, read({ status: undefined })),
        ).toEqual({
            disabled: true,
            tooltip:
                "Exam Status has an invalid value and can't be corrected here. Contact your administrator.",
        });
    });

    it("names a field the page shows no label for by its wire name", () => {
        expect(editGate(area, SUPERVISORS, read({ owner: 5 }))).toEqual({
            disabled: true,
            tooltip:
                "owner has an invalid value and can't be corrected here. Contact your administrator.",
        });
    });

    it("names every field that blocks the box, grouped by where to fix them", () => {
        expect(
            editGate(
                { ...area, sends: { [BASIC_SETTINGS]: ["type"] } },
                SUPERVISORS,
                read({ owner: 5, status: "PAUSED", type: "NEW_TYPE" }),
            ),
        ).toEqual({
            disabled: true,
            tooltip:
                "Exam Status, owner have invalid values and can't be corrected here. Contact your administrator. Exam Type has an invalid value. Fix it in Basic Settings first.",
        });
    });

    it("leaves a box enabled whose save doesn't send the invalid value", () => {
        expect(
            editGate(
                { ...area, sends: { [SUPERVISORS]: ["id", "supporter"] } },
                SUPERVISORS,
                read({ status: undefined }),
            ),
        ).toEqual({ disabled: false });
    });

    // two boxes that each send the other's invalid value can't fix either while each saves the whole
    // entity
    it("says nobody can fix a value here when the box that fixes it is blocked itself", () => {
        const deadlocked = read({ type: "NEW_TYPE", supporter: "a" });

        expect(editGate(area, SUPERVISORS, deadlocked)).toEqual({
            disabled: true,
            tooltip:
                "Exam Type has an invalid value and can't be corrected here. Contact your administrator.",
        });
        expect(editGate(area, BASIC_SETTINGS, deadlocked)).toEqual({
            disabled: true,
            tooltip:
                "Exam Supervisors has an invalid value and can't be corrected here. Contact your administrator.",
        });
    });

    it("names no box to fix a value in while the entity as a whole has an issue", () => {
        const typeRead = read({ type: "NEW_TYPE" });
        const wholeEntryInvalid = {
            ...typeRead,
            issues: [...typeRead.issues, { path: "", message: "Ends early" }],
        };

        expect(editGate(area, SUPERVISORS, wholeEntryInvalid)).toEqual({
            disabled: true,
            tooltip:
                "Exam Type, Entry as a whole have invalid values and can't be corrected here. Contact your administrator.",
        });
    });

    it("disables every box while the entity as a whole has an issue", () => {
        const rangeSchema = examSchema
            .extend({ from: z.int(), to: z.int() })
            .superRefine((exam, ctx) => {
                if (exam.to < exam.from) {
                    ctx.addIssue({ code: "custom", message: "Ends early" });
                }
            });
        const ranged = readEntity(
            rangeSchema,
            fromWire({ ...valid, from: 5, to: 1 }),
        );

        expect(editGate(area, BASIC_SETTINGS, ranged)).toEqual({
            disabled: true,
            tooltip:
                "Entry as a whole has an invalid value and can't be corrected here. Contact your administrator.",
        });
    });
});
