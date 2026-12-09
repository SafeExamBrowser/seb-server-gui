import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { toWritable } from "@/models/invalidValue.ts";
import { readEntity } from "@/services/errors/wireCodec.ts";

const fromWire = (data: object): unknown => JSON.parse(JSON.stringify(data));

const examSchema = z
    .object({
        id: z.int(),
        name: z.string(),
        type: z.enum(["MANAGED", "BYOD"]),
        from: z.int(),
        to: z.int(),
    })
    .superRefine((exam, ctx) => {
        if (exam.to < exam.from) {
            ctx.addIssue({ code: "custom", message: "Ends before it starts" });
        }
    });

const valid = { id: 1, name: "exam", type: "BYOD", from: 1, to: 2 };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("toWritable", () => {
    it("returns a valid entity as it was read", () => {
        const read = readEntity(examSchema, fromWire(valid));

        expect(toWritable(read)).toEqual({ success: true, entity: valid });
    });

    it("refuses an entity with an invalid value, naming the field", () => {
        const read = readEntity(
            examSchema,
            fromWire({ ...valid, type: "NEW_TYPE", name: undefined }),
        );

        expect(toWritable(read)).toEqual({
            success: false,
            invalidFields: ["name", "type"],
            entityIssues: [],
        });
    });

    it("applies the patch, which can replace an invalid value", () => {
        const read = readEntity(
            examSchema,
            fromWire({ ...valid, type: "NEW_TYPE" }),
        );

        expect(toWritable(read, { type: "MANAGED", name: "renamed" })).toEqual({
            success: true,
            entity: { ...valid, type: "MANAGED", name: "renamed" },
        });
    });

    it("keeps refusing while an invalid value outside the patch remains", () => {
        const read = readEntity(
            examSchema,
            fromWire({ ...valid, type: "NEW_TYPE", name: undefined }),
        );

        expect(toWritable(read, { type: "MANAGED" })).toMatchObject({
            success: false,
            invalidFields: ["name"],
        });
    });

    it("refuses an entity whose issue concerns it as a whole", () => {
        const read = readEntity(examSchema, fromWire({ ...valid, from: 5 }));

        expect(toWritable(read, { name: "renamed" })).toEqual({
            success: false,
            invalidFields: [],
            entityIssues: [{ path: "", message: "Ends before it starts" }],
        });
    });
});
