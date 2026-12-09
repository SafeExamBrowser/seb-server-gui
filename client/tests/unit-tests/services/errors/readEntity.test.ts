import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import {
    isoDateTimeCodec,
    requiredInt,
    tolerantEnum,
} from "@/models/codecs.ts";
import { InvalidValue } from "@/models/invalidValue.ts";
import {
    readEntity,
    UnreadableResponseError,
} from "@/services/errors/wireCodec.ts";

// Response data comes from JSON, whatever the API documents: these tests send values the
// generated types don't allow, the way an old database or another backend version does.
const fromWire = (data: object): unknown => JSON.parse(JSON.stringify(data));

const entitySchema = z.object({
    id: requiredInt(z.int().optional(), "Entity is missing its id"),
    name: z.string().max(5),
    status: tolerantEnum(z.enum(["UP_COMING", "RUNNING"])),
    at: isoDateTimeCodec.optional(),
    attributes: z.record(z.string(), z.string()).optional(),
});

const request = { method: "get", url: "/admin-api/v1/entity/1" };

const valid = {
    id: 1,
    name: "valid",
    status: "RUNNING",
    at: "2024-01-01T00:00:00.000Z",
    attributes: { start_url: "https://example.org" },
};

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
    warn.mockRestore();
});

describe("readEntity", () => {
    it("reads a valid entity as its values, with codecs applied", () => {
        const read = readEntity(entitySchema, fromWire(valid), request);

        expect(read.entity).toEqual({
            ...valid,
            at: new Date("2024-01-01T00:00:00.000Z"),
        });
        expect(read.issues).toEqual([]);
    });

    it("reads a required field the response lacks as missing", () => {
        const read = readEntity(
            entitySchema,
            fromWire({ ...valid, id: undefined }),
            request,
        );

        expect(read.entity.id).toEqual(
            new InvalidValue(undefined, "Entity is missing its id", "missing"),
        );
        expect(read.entity.name).toBe("valid");
    });

    it("reads an enum value this GUI doesn't know as unknown", () => {
        const read = readEntity(
            entitySchema,
            fromWire({ ...valid, status: "PAUSED" }),
            request,
        );

        expect(read.entity.status).toMatchObject({
            raw: "PAUSED",
            reason: "unknown",
        });
    });

    it("reads a value of the wrong type as wrong type, keeping the value as it came in", () => {
        const read = readEntity(
            entitySchema,
            fromWire({ ...valid, at: "yesterday" }),
            request,
        );

        expect(read.entity.at).toMatchObject({
            raw: "yesterday",
            reason: "wrongType",
        });
    });

    it("reads a value that breaks a save rule as a save rule break", () => {
        const read = readEntity(
            entitySchema,
            fromWire({ ...valid, name: "too long" }),
            request,
        );

        expect(read.entity.name).toMatchObject({
            raw: "too long",
            reason: "saveRule",
        });
    });

    it("marks the whole top-level field when a value inside it is invalid", () => {
        const read = readEntity(
            entitySchema,
            fromWire({ ...valid, attributes: { start_url: 5 } }),
            request,
        );

        expect(read.entity.attributes).toEqual(
            new InvalidValue(
                { start_url: 5 },
                "start_url: Invalid input: expected string, received number",
                "wrongType",
            ),
        );
    });

    it("names each invalid value by its wire path, the entity and the request", () => {
        // the axios config, whose Authorization header must not reach a report
        const config = {
            ...request,
            headers: { Authorization: "Bearer secret" },
        };
        const read = readEntity(
            entitySchema,
            fromWire({
                ...valid,
                status: undefined,
                attributes: { start_url: 5 },
            }),
            config,
        );

        expect(read.issues).toEqual([
            {
                path: "status",
                message:
                    'Invalid option: expected one of "UP_COMING"|"RUNNING"',
            },
            {
                path: "attributes.start_url",
                message: "Invalid input: expected string, received number",
            },
        ]);
        expect(read.entityId).toBe("1");
        expect(read.request).toEqual(request);
    });

    describe("a rule over several fields", () => {
        const rangeSchema = z
            .object({
                id: z.int(),
                from: z.int(),
                to: z.int(),
            })
            .superRefine((range, ctx) => {
                if (range.to < range.from) {
                    ctx.addIssue({
                        code: "custom",
                        message: "The range ends before it starts",
                    });
                }
                if (range.to === range.from) {
                    ctx.addIssue({
                        code: "custom",
                        path: ["to"],
                        message: "The range is empty",
                    });
                }
            });

        it("names the entity as a whole when it has no field path", () => {
            const read = readEntity(
                rangeSchema,
                fromWire({ id: 1, from: 5, to: 2 }),
                request,
            );

            expect(read.entity).toEqual({ id: 1, from: 5, to: 2 });
            expect(read.issues).toEqual([
                { path: "", message: "The range ends before it starts" },
            ]);
        });

        it("marks the field it names as a save rule break", () => {
            const read = readEntity(
                rangeSchema,
                fromWire({ id: 1, from: 5, to: 5 }),
                request,
            );

            expect(read.entity.to).toEqual(
                new InvalidValue(5, "The range is empty", "saveRule"),
            );
            expect(read.issues).toEqual([
                { path: "to", message: "The range is empty" },
            ]);
        });
    });
});

describe("readEntity of a response of the wrong shape", () => {
    it.each([
        ["a list", [valid], "Expected an object, received an array"],
        ["text", "<html>Login</html>", "Expected an object, received string"],
        ["nothing", undefined, "Expected an object, received undefined"],
    ])("fails on %s, naming the request", (_, data, message) => {
        const read = () => readEntity(entitySchema, data, request);

        expect(read).toThrow(UnreadableResponseError);
        expect(read).toThrow(
            expect.objectContaining({
                issues: [{ path: "", message }],
                request,
            }),
        );
    });
});

describe("the [wire] warning of readEntity", () => {
    it("lists the request, the entity and each invalid value once per response", () => {
        readEntity(
            entitySchema,
            fromWire({ ...valid, name: "too long", status: "PAUSED" }),
            request,
        );

        expect(warn).toHaveBeenCalledOnce();
        const message = String(warn.mock.calls[0][0]);
        expect(message).toMatch(/^\[wire\] /);
        expect(JSON.parse(message.slice(message.indexOf("{")))).toEqual({
            request,
            entityId: "1",
            issues: [
                {
                    path: "name",
                    message: "Too big: expected string to have <=5 characters",
                },
                {
                    path: "status",
                    message:
                        'Invalid option: expected one of "UP_COMING"|"RUNNING"',
                },
            ],
        });
    });

    it("stays silent for a valid entity", () => {
        readEntity(entitySchema, fromWire(valid), request);

        expect(warn).not.toHaveBeenCalled();
    });
});
