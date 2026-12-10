import { z } from "zod";

import type { UnexpectedEntry, WireIssue } from "@/models/types.ts";
import {
    relaxedReadSchema,
    strictReadSchema,
} from "@/services/errors/readSchema.ts";
import { reportUnexpectedFormat } from "@/services/errors/unexpectedFormat.ts";
import {
    topLevelField,
    UnreadableResponseError,
    UnsavableDataError,
    type WireRequest,
} from "@/services/errors/wireErrors.ts";

export type { WireRequest };

// Only the method and url are kept: the axios config also carries the Authorization header,
// which must never reach a warning or an error report.
const nameRequest = (request?: WireRequest) =>
    request && { method: request.method, url: request.url };

function formatPath(path: readonly PropertyKey[]): string {
    return path.reduce<string>((formatted, segment) => {
        if (typeof segment === "number") {
            return `${formatted}[${segment}]`;
        }
        const key = String(segment);
        return formatted ? `${formatted}.${key}` : key;
    }, "");
}

const toWireIssues = (error: z.ZodError) =>
    error.issues.map((issue) => ({
        path: formatPath(issue.path),
        message: issue.message,
    }));

const isPlainObject = (data: unknown): data is object =>
    typeof data === "object" && data !== null && !Array.isArray(data);

const ID_KEYS = ["id", "modelId", "uuid"];
// a user account's name is its first name, so its username names it better
const NAME_KEYS = ["quizName", "username", "name"];

// the id a response row or entity carries, to name it in a message
export function entityIdOf(data: unknown) {
    if (!isPlainObject(data)) {
        return undefined;
    }
    for (const key of ID_KEYS) {
        const value: unknown = Reflect.get(data, key);
        if (typeof value === "string" || typeof value === "number") {
            return String(value);
        }
    }
    return undefined;
}

// the name a response row or entity carries, to name it in a message
function entityNameOf(data: unknown) {
    if (!isPlainObject(data)) {
        return undefined;
    }
    for (const key of NAME_KEYS) {
        const value: unknown = Reflect.get(data, key);
        if (typeof value === "string" && value) {
            return value;
        }
    }
    return undefined;
}

const toEntry = (data: unknown, issues: WireIssue[]): UnexpectedEntry => ({
    entityId: entityIdOf(data),
    name: entityNameOf(data),
    issues,
});

// An object the model can't read as a whole: each field that decodes, and the others as they
// came in. Anything that isn't an object leaves nothing to show.
function decodeFieldByField(schema: z.ZodType, data: unknown) {
    if (!(schema instanceof z.ZodObject) || !isPlainObject(data)) {
        return undefined;
    }
    return Object.fromEntries(
        Object.entries(relaxedReadSchema(schema).shape).map(([key, field]) => {
            const value: unknown = Reflect.get(data, key);
            const decoded = z.safeParse(field, value);
            return [key, decoded.success ? decoded.data : value];
        }),
    );
}

type DecodeResult<T> =
    | { success: true; data: T; issues: WireIssue[] }
    | { success: false; issues: WireIssue[] };

// Strict first, so data that matches the model costs one decode. Data that breaks a write rule or
// carries an unknown enum value decodes with the relaxed schema. An object that still doesn't
// decode keeps the fields that do and the others as they came in, so the page can show it.
// encodeWire never sends such data back. The issues are everything that doesn't match the model.
function decodeTolerantly<S extends z.ZodType>(
    schema: S,
    data: z.input<S>,
): DecodeResult<z.output<S>> {
    const strict = z.safeDecode(strictReadSchema(schema), data);
    if (strict.success) {
        return { success: true, data: strict.data, issues: [] };
    }
    const issues = toWireIssues(strict.error);
    const relaxed = z.safeDecode(relaxedReadSchema(schema), data);
    if (relaxed.success) {
        return { success: true, data: relaxed.data, issues };
    }
    const fields = decodeFieldByField(schema, data);
    if (!fields) {
        return { success: false, issues };
    }
    // the type promises the model, but the fields that didn't decode are as they came in
    return { success: true, data: fields as z.output<S>, issues };
}

// A response the GUI reads (an entity, or anything that isn't a list of rows). What doesn't match
// the model is kept as it came in, and the user is told which fields. Only a response that isn't
// the data at all (e.g. HTML instead of an entity) fails.
export function decodeWire<S extends z.ZodType>(
    schema: S,
    data: z.input<S>,
    request?: WireRequest,
): z.output<S> {
    const result = decodeTolerantly(schema, data);
    if (!result.success) {
        throw new UnreadableResponseError(result.issues, {
            entityId: entityIdOf(data),
            request: nameRequest(request),
        });
    }
    if (result.issues.length > 0) {
        reportUnexpectedFormat(
            [toEntry(data, result.issues)],
            nameRequest(request),
        );
    }
    return result.data;
}

// a row whose id doesn't decode can't be opened or acted on
const hasInvalidId = (issues: WireIssue[]) =>
    issues.some((issue) => ID_KEYS.includes(topLevelField(issue.path)));

// The rows of a list or lookup response. A row with data that doesn't match the model stays, with
// what came in. A row the GUI can't identify (its id doesn't decode) or can't read at all is
// skipped. The user is told which rows either way.
export function decodeRows<S extends z.ZodType>(
    schema: S,
    rows: readonly z.input<S>[] | undefined,
    request?: WireRequest,
): z.output<S>[] {
    const decoded: z.output<S>[] = [];
    const unexpected: UnexpectedEntry[] = [];
    (rows ?? []).forEach((row, index) => {
        const result = decodeTolerantly(schema, row);
        const shown = result.success && !hasInvalidId(result.issues);
        if (result.issues.length > 0) {
            unexpected.push({
                ...toEntry(row, result.issues),
                index,
                skipped: !shown,
            });
        }
        if (shown) {
            decoded.push(result.data);
        }
    });
    reportUnexpectedFormat(unexpected, nameRequest(request));
    return decoded;
}

type PageShape = {
    content: z.ZodOptional<z.ZodArray<z.ZodType>>;
};

// A page of a list response: the paging fields decode like an entity, its rows like decodeRows.
export function decodePage<S extends z.ZodObject<PageShape>>(
    schema: S,
    data: z.input<S> | undefined,
    request?: WireRequest,
): z.output<S>;
export function decodePage(
    schema: z.ZodObject<PageShape>,
    data: { content?: unknown[] } | undefined,
    request?: WireRequest,
): { content?: unknown[] } {
    const rowSchema = schema.shape.content.unwrap().element;
    const rows = decodeRows(rowSchema, data?.content, request);
    const page = decodeWire(schema, { ...data, content: undefined }, request);
    return { ...page, content: rows };
}

// A save never sends data that doesn't match the model, e.g. a field the server sent in an
// unexpected format that the page shows as it came in, but no form corrects.
export function encodeWire<S extends z.ZodType>(
    schema: S,
    data: z.output<S>,
): z.input<S> {
    const result = z.safeEncode(schema, data);
    if (!result.success) {
        throw new UnsavableDataError(toWireIssues(result.error), result.error);
    }
    return result.data;
}
