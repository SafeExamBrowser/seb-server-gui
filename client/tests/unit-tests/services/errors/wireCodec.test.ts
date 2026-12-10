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
    examClientGroupPageSchema,
    isReadOnlyClientGroup,
    readableExamTemplateClientGroupSchema,
} from "@/models/clientGroup.ts";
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
    formatUnexpectedFormatReport,
} from "@/services/errors/errorReport.ts";
import { toAppError } from "@/services/errors/toAppError.ts";
import {
    decodePage,
    decodeRows,
    decodeWire,
    encodeWire,
} from "@/services/errors/wireCodec.ts";
import {
    UnreadableResponseError,
    UnsavableDataError,
} from "@/services/errors/wireErrors.ts";
import { WIRE_WARNING_PREFIX } from "@/services/errors/wireWarnings.ts";
import { notificationQueue, notify } from "@/services/notifications/notify.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";

const t = (key: string, params: Record<string, unknown> = {}) =>
    i18n.global.t(key, params);

// Response data comes from JSON, whatever the API documents: these tests send values the
// generated types don't allow, the way an old database or another backend version does.
const fromWire = <T>(data: unknown): T => JSON.parse(JSON.stringify(data));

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
    notify.clearAll();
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

const warningToasts = () =>
    notificationQueue.value.filter((item) => item.kind === "warning");

const entryText = (entry: string, fields: string) =>
    t("errors.backend.unexpectedFormat.entry", { entry, fields });

describe("decodeWire", () => {
    it("decodes data that matches the model without a warning", () => {
        const entity = decodeWire(entitySchema, fromWire(valid), request);

        expect(entity.at).toEqual(new Date("2024-01-01T00:00:00Z"));
        expect(wireWarnings()).toHaveLength(0);
        expect(notificationQueue.value).toHaveLength(0);
    });

    it("keeps values that break the write rules, and tells the user which", () => {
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
        expect(warningToasts()).toMatchObject([
            {
                title: t("errors.backend.unexpectedFormat.title"),
                text: entryText(
                    '"a name longer than five" (1)',
                    "name, email, size, tags",
                ),
                actionLabel: t("errors.backend.unexpected.copyAction"),
            },
        ]);
    });

    it("still enforces the write rules when encoding", () => {
        const entity = decodeWire(
            entitySchema,
            fromWire({ ...valid, name: "a name longer than five" }),
        );

        expect(() => encodeWire(entitySchema, entity)).toThrow(
            UnsavableDataError,
        );
    });

    it("keeps an unknown enum value, but can't write it", () => {
        const entity = decodeWire(
            entitySchema,
            fromWire({ ...valid, status: "PAUSED" }),
        );

        expect(entity.status).toBe("PAUSED");
        expect(isKnownEnumValue(statusEnum.options, entity.status)).toBe(false);
        expect(warningToasts()).toHaveLength(1);
        expect(() => encodeWire(entitySchema, entity)).toThrow(/PAUSED/);
    });

    it("writes a known enum value", () => {
        const entity = decodeWire(entitySchema, fromWire(valid));

        expect(encodeWire(entitySchema, entity).status).toBe("RUNNING");
    });

    it("keeps the fields it can read and the others as they came in, and names them", () => {
        const data = { ...valid, id: 7, at: "not a date", tags: "a" };

        const entity = decodeWire(entitySchema, fromWire(data), request);

        expect(entity).toMatchObject({
            id: 7,
            name: "valid",
            tags: "a",
            at: "not a date",
        });
        expect(warningToasts()).toMatchObject([
            { text: entryText('"valid" (7)', "tags, at") },
        ]);
        expect(() => encodeWire(entitySchema, entity)).toThrow(
            UnsavableDataError,
        );
    });

    it("keeps an entity without a required field, and names the field", () => {
        const entity = decodeWire(
            entitySchema,
            fromWire({ ...valid, id: undefined }),
        );

        expect(entity.id).toBeUndefined();
        expect(entity.name).toBe("valid");
        expect(warningToasts()).toMatchObject([
            { text: entryText('"valid"', "id") },
        ]);
    });

    it("names a user account by its username, not its first name", () => {
        const accountSchema = z.object({
            uuid: z.string(),
            name: z.string(),
            username: z.string(),
            email: z.email(),
        });

        decodeWire(
            accountSchema,
            fromWire({
                uuid: "u-1",
                name: "Ada",
                username: "ada.l",
                email: "not-an-email",
            }),
        );

        expect(warningToasts()[0].text).toBe(
            entryText('"ada.l" (u-1)', "email"),
        );
    });

    it("copies the request, the entry and every issue", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, "clipboard", {
            value: { writeText },
            configurable: true,
        });

        decodeWire(
            entitySchema,
            fromWire({ ...valid, id: 7, at: "not a date" }),
            request,
        );
        warningToasts()[0].onAction?.();

        await vi.waitFor(() => {
            expect(writeText).toHaveBeenCalledTimes(1);
        });
        const report: string = writeText.mock.calls[0][0];
        expect(report).toContain("Request: GET /admin-api/v1/entity");
        expect(report).toContain("entry 7");
        expect(report).toMatch(/at: .+/);
    });

    it("tells the user once per session, so a refetch or a poll doesn't repeat it", () => {
        const old = { ...valid, status: "PAUSED" };

        decodeWire(entitySchema, fromWire(old), request);
        decodeWire(entitySchema, fromWire(old), request);

        expect(warningToasts()).toHaveLength(1);
        expect(wireWarnings()).toHaveLength(2);
    });

    it("fails a response that isn't the entity at all", () => {
        const read = () =>
            decodeWire(entitySchema, fromWire("<html></html>"), request);

        expect(read).toThrow(UnreadableResponseError);
        expect(toAppError(captured(read))).toMatchObject({
            kind: "unreadable",
            method: "GET",
            url: "/admin-api/v1/entity",
        });
        expect(
            captured(() =>
                decodeWire(entitySchema, fromWire([valid]), request),
            ),
        ).toBeInstanceOf(UnreadableResponseError);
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
            decodeWire(entitySchema, fromWire("<html></html>"), config),
        );

        expect(JSON.stringify(wireWarnings())).not.toContain("secret-token");
        expect(JSON.stringify(notificationQueue.value)).not.toContain(
            "secret-token",
        );
        expect(
            error instanceof UnreadableResponseError && error.request,
        ).toEqual(request);
    });
});

describe("decodeRows / decodePage", () => {
    it("keeps the rows with data that doesn't match, skips a row without an id, and names both", () => {
        const rows = decodeRows(
            entitySchema,
            fromWire([
                valid,
                { ...valid, id: 2, at: "never" },
                { ...valid, id: undefined, name: "noid" },
            ]),
            request,
        );

        expect(rows.map((row) => row.id)).toEqual([1, 2]);
        expect(rows[1].at).toBe("never");
        expect(wireWarnings()).toHaveLength(1);
        expect(warningToasts()).toMatchObject([
            {
                text: t("errors.backend.unexpectedFormat.entries", {
                    count: 2,
                    entries: '"valid" (2), "noid"',
                }),
            },
        ]);
    });

    it("skips a row that isn't an entry at all, and names it by its row", () => {
        const rows = decodeRows(
            entitySchema,
            fromWire([valid, "not a row"]),
            request,
        );

        expect(rows.map((row) => row.id)).toEqual([1]);
        expect(warningToasts()[0].text).toContain(
            t("errors.backend.unexpectedFormat.row", { row: 2 }),
        );
    });

    it("names at most three entries, and says how many more there are", () => {
        decodeRows(
            entitySchema,
            fromWire(
                [1, 2, 3, 4, 5].map((id) => ({ ...valid, id, at: "never" })),
            ),
            request,
        );

        expect(warningToasts()[0].text).toBe(
            t("errors.backend.unexpectedFormat.entries", {
                count: 5,
                entries: `"valid" (1), "valid" (2), "valid" (3) ${t(
                    "errors.backend.unexpectedFormat.more",
                    { count: 2 },
                )}`,
            }),
        );
    });

    it("decodes a page with every row it can show", () => {
        const page = decodePage(
            pageSchema,
            fromWire({
                number_of_pages: 2,
                content: [valid, { ...valid, id: 9, at: "never" }],
            }),
            request,
        );

        expect(page.number_of_pages).toBe(2);
        expect(page.content?.map((row) => row.id)).toEqual([1, 9]);
        expect(warningToasts()).toHaveLength(1);
    });

    it("reports which rows it didn't show", () => {
        const report = formatUnexpectedFormatReport(
            [
                {
                    index: 1,
                    entityId: "9",
                    issues: [{ path: "at", message: "Invalid date" }],
                },
                {
                    index: 2,
                    skipped: true,
                    issues: [{ path: "id", message: "missing" }],
                },
            ],
            request,
        );

        expect(report).toContain("Request: GET /admin-api/v1/entity");
        expect(report).toContain("row 2, entry 9\n      at: Invalid date");
        expect(report).toContain("row 3, entry unknown (not shown)");
    });
});

describe("enumValueLabel", () => {
    const label = (value?: string) =>
        enumValueLabel(statusEnum.options, value, (known) => `known ${known}`);

    it("names a known value, an unknown one and a missing one", () => {
        expect(label("RUNNING")).toBe("known RUNNING");
        expect(label("PAUSED")).toBe(
            t("general.unknownValue", { value: "PAUSED" }),
        );
        expect(label(undefined)).toBe(t("general.unknown"));
    });
});

describe("the client groups of an exam", () => {
    const group = (fields: Record<string, unknown>) => ({
        examId: 4,
        isSPSGroup: false,
        ...fields,
    });

    it("keeps a group it can only show read-only, and reports it", () => {
        const page = decodePage(
            examClientGroupPageSchema,
            fromWire({
                content: [
                    group({
                        id: 1,
                        name: "room",
                        type: "CLIENT_OS",
                        clientOS: "WINDOWS",
                    }),
                    group({ id: 2, name: "beacon", type: "BLUETOOTH_BEACON" }),
                    group({
                        id: 3,
                        name: "none",
                        type: "NONE",
                        isSPSGroup: true,
                    }),
                ],
            }),
            request,
        );

        const groups = page.content ?? [];
        expect(groups.map(isReadOnlyClientGroup)).toEqual([false, true, true]);
        expect(groups[1]).toMatchObject({ type: "BLUETOOTH_BEACON" });
        expect(groups[2]).toMatchObject({
            type: undefined,
            screenProctoringEnabled: true,
        });
        expect(warningToasts()[0].text).toBe(
            t("errors.backend.unexpectedFormat.entries", {
                count: 2,
                entries: '"beacon" (2), "none" (3)',
            }),
        );
    });

    it("never writes a group it can only show", () => {
        const page = decodePage(
            examClientGroupPageSchema,
            fromWire({
                content: [group({ id: 2, name: "beacon", type: "X" })],
            }),
        );

        expect(() => encodeWire(examClientGroupPageSchema, page)).toThrow(
            UnsavableDataError,
        );
    });

    it("reads the groups of an exam template the same way", () => {
        const groups = decodeWire(
            z.array(readableExamTemplateClientGroupSchema),
            fromWire([
                {
                    id: 1,
                    name: "range",
                    type: "IP_V4_RANGE",
                    ipRangeStart: "10.0.0.1",
                },
            ]),
        );

        expect(groups[0]).toMatchObject({
            name: "range",
            type: "IP_V4_RANGE",
            readOnly: true,
        });
        expect(warningToasts()).toHaveLength(1);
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

    it("reads an exam without a status, but can't save it", () => {
        const exam = decodeWire(
            examSchema,
            fromWire({ ...wireExam, status: undefined }),
        );

        expect(exam).toMatchObject({ id: 4, type: "BYOD" });
        expect(exam.status).toBeUndefined();
        expect(warningToasts()[0].text).toBe(entryText("4", "status"));
        expect(() => encodeWire(examSchema, exam)).toThrow(UnsavableDataError);
    });
});

describe("the unsavable AppError", () => {
    const error = toAppError(
        new UnsavableDataError([
            {
                path: "additionalAttributes.quiz_start_url",
                message: "Invalid input",
            },
            { path: "status", message: "Invalid input" },
        ]),
    );

    it("names the fields and asks the user to contact an administrator", () => {
        expect(error.kind).toBe("unsavable");
        expect(getBackendMessageTitle(error, { contextLabel: "exam" })).toBe(
            "Exam can't be saved",
        );
        expect(getBackendMessageTitle(error)).toBe(
            t("errors.backend.unsavable.title"),
        );
        expect(getBackendMessageLines(error)).toEqual([
            t("errors.backend.unsavable.text", {
                fields: "additionalAttributes, status",
            }),
        ]);
        expect(hasUntranslatableContent(error)).toBe(true);
    });

    it("puts every issue in the report, and no request, as nothing was sent", () => {
        const report = formatErrorReport(error);

        expect(report).toContain(
            "additionalAttributes.quiz_start_url: Invalid input",
        );
        expect(report).not.toContain("Request:");
        expect(report).not.toContain("Status:");
    });

    it("is shown as an error with Copy details", () => {
        notify.serverError(error);

        expect(notificationQueue.value).toMatchObject([
            {
                kind: "server-error",
                actionLabel: t("errors.backend.unexpected.copyAction"),
            },
        ]);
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
            t("errors.backend.unreadable.entity", { id: "12" }),
            t("errors.backend.unreadable.fields", {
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
