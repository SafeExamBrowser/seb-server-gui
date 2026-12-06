import {
    afterEach,
    beforeEach,
    describe,
    expect,
    expectTypeOf,
    it,
    vi,
} from "vitest";
import { z } from "zod";

import i18n from "@/i18n";
import {
    isKnownEnumValue,
    isoDateTimeCodec,
    requiredInt,
    tolerantEnum,
    type UnknownEnumValue,
} from "@/models/codecs.ts";
import { type Exam, examSchema } from "@/models/exam.ts";
import {
    getBackendMessageLines,
    getBackendMessageTitle,
    hasUntranslatableContent,
} from "@/services/errors/backendErrorText.ts";
import {
    formatErrorReport,
    formatSkippedRowsReport,
} from "@/services/errors/errorReport.ts";
import { toAppError } from "@/services/errors/toAppError.ts";
import {
    decodePage,
    decodeRows,
    decodeWire,
    encodeWire,
    UnreadableResponseError,
} from "@/services/errors/wireCodec.ts";
import { WIRE_WARNING_PREFIX } from "@/services/errors/wireWarnings.ts";

const t = (key: string) => i18n.global.t(key);

// Response data comes from JSON, whatever the API documents: these tests send values the
// generated types don't allow, the way an old database or another backend version does.
const fromWire = <T>(data: object): T => JSON.parse(JSON.stringify(data));

const statusEnum = z.enum(["UP_COMING", "RUNNING"]);

const entitySchema = z.object({
    id: requiredInt(z.int().optional(), "Entity is missing its id"),
    name: z.string().min(3).max(5),
    email: z.email().optional(),
    size: z.int().gte(0).lte(100).optional(),
    tags: z.array(z.string()).min(1),
    status: tolerantEnum(statusEnum),
    at: isoDateTimeCodec.optional(),
});

const pageSchema = z.object({
    number_of_pages: z.int().optional(),
    content: z.array(entitySchema).optional(),
});

const request = { method: "get", url: "/admin-api/v1/entity" };

const valid = {
    id: 1,
    name: "valid",
    tags: ["a"],
    status: "RUNNING",
    at: "2024-01-01T00:00:00Z",
};

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
    warn.mockRestore();
});

const wireWarnings = () =>
    warn.mock.calls.filter(
        ([message]: unknown[]) =>
            typeof message === "string" &&
            message.startsWith(WIRE_WARNING_PREFIX),
    );

describe("decodeWire", () => {
    it("decodes data that matches the model without a warning", () => {
        const entity = decodeWire(entitySchema, fromWire(valid), request);

        expect(entity.at).toEqual(new Date("2024-01-01T00:00:00Z"));
        expect(wireWarnings()).toHaveLength(0);
    });

    it("keeps values that break the write rules, and warns", () => {
        const old = {
            ...valid,
            name: "a name longer than five",
            email: "not-an-email",
            size: 500,
            tags: [],
        };

        const entity = decodeWire(entitySchema, fromWire(old), request);

        expect(entity).toMatchObject({
            name: "a name longer than five",
            email: "not-an-email",
            size: 500,
            tags: [],
        });
        expect(wireWarnings()).toHaveLength(1);
        expect(JSON.stringify(wireWarnings()[0])).toContain("name");
    });

    it("still enforces the write rules when encoding", () => {
        const entity = decodeWire(
            entitySchema,
            fromWire({ ...valid, name: "a name longer than five" }),
        );

        expect(() => encodeWire(entitySchema, entity)).toThrow(
            /Could not serialize API request/,
        );
    });

    it("keeps an unknown enum value, but can't write it", () => {
        const entity = decodeWire(
            entitySchema,
            fromWire({ ...valid, status: "PAUSED" }),
        );

        expect(entity.status).toBe("PAUSED");
        expect(isKnownEnumValue(statusEnum.options, entity.status)).toBe(false);
        expect(wireWarnings()).toHaveLength(1);
        expect(() => encodeWire(entitySchema, entity)).toThrow(/PAUSED/);
    });

    it("writes a known enum value", () => {
        const entity = decodeWire(entitySchema, fromWire(valid));

        expect(encodeWire(entitySchema, entity).status).toBe("RUNNING");
    });

    it("fails an entity it can't read with its fields, id and request", () => {
        const data = { ...valid, id: 7, at: "not a date", tags: "a" };

        const read = () => decodeWire(entitySchema, fromWire(data), request);

        expect(read).toThrow(UnreadableResponseError);
        const error = toAppError(captured(read));
        expect(error).toMatchObject({
            kind: "unreadable",
            entityId: "7",
            method: "GET",
            url: "/admin-api/v1/entity",
        });
        expect(
            error.kind === "unreadable" && error.issues.map((i) => i.path),
        ).toEqual(["tags", "at"]);
    });

    it("keeps only the method and url of the request, never its headers", () => {
        const config = {
            ...request,
            headers: { Authorization: "Bearer secret-token" },
        };

        decodeWire(
            entitySchema,
            fromWire({ ...valid, name: "a name longer than five" }),
            config,
        );
        const error = captured(() =>
            decodeWire(entitySchema, fromWire({ ...valid, tags: "a" }), config),
        );

        expect(JSON.stringify(wireWarnings())).not.toContain("secret-token");
        expect(error).toBeInstanceOf(UnreadableResponseError);
        expect(
            error instanceof UnreadableResponseError && error.request,
        ).toEqual(request);
    });

    it("reports a missing required field with its path (codecs don't throw)", () => {
        const withoutId = { ...valid, id: undefined };

        const error = toAppError(
            captured(() => decodeWire(entitySchema, fromWire(withoutId))),
        );

        expect(error).toMatchObject({
            kind: "unreadable",
            issues: [{ path: "id", message: "Entity is missing its id" }],
        });
    });
});

describe("decodeRows / decodePage", () => {
    it("skips the rows it can't read and keeps the rest", () => {
        const { rows, skipped } = decodeRows(
            entitySchema,
            fromWire([valid, { ...valid, id: undefined }, { ...valid, id: 3 }]),
            request,
        );

        expect(rows.map((row) => row.id)).toEqual([1, 3]);
        expect(skipped).toEqual([
            {
                index: 1,
                entityId: undefined,
                issues: [{ path: "id", message: "Entity is missing its id" }],
            },
        ]);
        expect(wireWarnings()).toHaveLength(1);
    });

    it("decodes a page with its skipped rows", () => {
        const page = decodePage(
            pageSchema,
            fromWire({
                number_of_pages: 2,
                content: [valid, { ...valid, id: 9, at: "never" }],
            }),
            request,
        );

        expect(page.number_of_pages).toBe(2);
        expect(page.content?.map((row) => row.id)).toEqual([1]);
        expect(page.skipped).toMatchObject([{ index: 1, entityId: "9" }]);
        expect(formatSkippedRowsReport(page.skipped)).toContain(
            "row 1, entry 9",
        );
    });
});

describe("the exam model", () => {
    const wireExam = {
        id: 4,
        institutionId: 1,
        externalId: "quiz",
        type: "BYOD",
        status: "RUNNING",
    } as const;

    it("types an unknown type and status as UnknownEnumValue", () => {
        expectTypeOf<Exam["status"]>().toExtend<string>();
        expectTypeOf<UnknownEnumValue>().toExtend<Exam["status"]>();
        expectTypeOf<UnknownEnumValue>().toExtend<Exam["type"]>();
    });

    it("reads an exam whose type and status this GUI doesn't know", () => {
        const exam = decodeWire(
            examSchema,
            fromWire({ ...wireExam, type: "NEW_TYPE", status: "PAUSED" }),
        );

        expect(exam).toMatchObject({ type: "NEW_TYPE", status: "PAUSED" });
    });

    it("can't write an exam with an unknown status", () => {
        const exam = decodeWire(
            examSchema,
            fromWire({ ...wireExam, status: "PAUSED" }),
        );

        expect(() => encodeWire(examSchema, exam)).toThrow(/PAUSED/);
    });

    it("fails an exam without a status", () => {
        const withoutStatus = { ...wireExam, status: undefined };

        expect(() => decodeWire(examSchema, fromWire(withoutStatus))).toThrow(
            /status: Exam response is missing its status/,
        );
    });
});

describe("the unreadable AppError", () => {
    const error = toAppError(
        new UnreadableResponseError(
            [{ path: "content[3].quizName", message: "Invalid input" }],
            { entityId: "12", request },
        ),
    );

    it("explains itself and names the entry and fields", () => {
        expect(getBackendMessageTitle(error, { contextLabel: "exam" })).toBe(
            t("errors.backend.unreadable.title"),
        );
        expect(getBackendMessageLines(error)).toEqual([
            t("errors.backend.unreadable.text"),
            i18n.global.t("errors.backend.unreadable.entity", { id: "12" }),
            i18n.global.t("errors.backend.unreadable.fields", {
                fields: "content[3].quizName",
            }),
        ]);
        expect(hasUntranslatableContent(error)).toBe(true);
    });

    it("puts the request, entry and every issue in the report", () => {
        const report = formatErrorReport(error);

        expect(report).toContain("Request: GET /admin-api/v1/entity");
        expect(report).toContain("Entity:  12");
        expect(report).toContain("content[3].quizName: Invalid input");
    });
});

function captured(run: () => unknown): unknown {
    try {
        run();
    } catch (error) {
        return error;
    }
    throw new Error("expected the call to throw");
}
