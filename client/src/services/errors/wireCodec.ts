import { z } from "zod";

import {
    type EntityRead,
    InvalidValue,
    isInvalidValue,
} from "@/models/invalidValue.ts";
import type {
    DecodedPage as DecodedPageOf,
    SkippedRow,
    WireIssue,
    WireRequest,
} from "@/models/types.ts";
import {
    relaxedReadSchema,
    strictReadSchema,
} from "@/services/errors/readSchema.ts";
import { warnWire } from "@/services/errors/wireWarnings.ts";

// Only the method and url are kept: the axios config also carries the Authorization header,
// which must never reach a warning or an error report.
const nameRequest = (request?: WireRequest) =>
    request && { method: request.method, url: request.url };

// The server sent data this GUI can't read, e.g. an old or inconsistent entry, or a GUI that
// doesn't match the server version. toAppError turns it into the "unreadable" AppError.
export class UnreadableResponseError extends Error {
    readonly issues: WireIssue[];
    readonly entityId?: string;
    readonly request?: WireRequest;

    constructor(
        issues: WireIssue[],
        context: { entityId?: string; request?: WireRequest },
    ) {
        super(
            `Unexpected API response: ${issues.map(describeIssue).join("; ")}`,
        );
        this.name = "UnreadableResponseError";
        this.issues = issues;
        this.entityId = context.entityId;
        this.request = context.request;
    }
}

const describeIssue = (issue: WireIssue) =>
    issue.path ? `${issue.path}: ${issue.message}` : issue.message;

function formatPath(path: readonly PropertyKey[]): string {
    return path.reduce<string>((formatted, segment) => {
        if (typeof segment === "number") {
            return `${formatted}[${segment}]`;
        }
        const key = String(segment);
        return formatted ? `${formatted}.${key}` : key;
    }, "");
}

const toWireIssue = (
    issue: z.core.$ZodIssue,
    parentPath: readonly PropertyKey[] = [],
) => ({
    path: formatPath([...parentPath, ...issue.path]),
    message: issue.message,
});

const toWireIssues = (
    error: z.ZodError,
    parentPath: readonly PropertyKey[] = [],
) => error.issues.map((issue) => toWireIssue(issue, parentPath));

// the id a response row or entity carries, to name it in a message
export function entityIdOf(data: unknown) {
    if (typeof data !== "object" || data === null) {
        return undefined;
    }
    for (const key of ["id", "modelId", "uuid"]) {
        const value: unknown = Reflect.get(data, key);
        if (typeof value === "string" || typeof value === "number") {
            return String(value);
        }
    }
    return undefined;
}

type DecodeResult<T> =
    | { success: true; data: T; tolerated: WireIssue[] }
    | { success: false; issues: WireIssue[] };

// Strict first, so data that matches the model costs one decode. Data that breaks a write rule or
// carries an unknown enum value decodes with the relaxed schema; anything else is unreadable.
function decodeTolerantly<S extends z.ZodType>(
    schema: S,
    data: z.input<S>,
): DecodeResult<z.output<S>> {
    const strict = z.safeDecode(strictReadSchema(schema), data);
    if (strict.success) {
        return { success: true, data: strict.data, tolerated: [] };
    }
    const relaxed = z.safeDecode(relaxedReadSchema(schema), data);
    if (relaxed.success) {
        return {
            success: true,
            data: relaxed.data,
            tolerated: toWireIssues(strict.error),
        };
    }
    return { success: false, issues: toWireIssues(relaxed.error) };
}

function warnTolerated(
    tolerated: WireIssue[],
    data: unknown,
    request?: WireRequest,
) {
    if (tolerated.length === 0) {
        return;
    }
    warnWire("read data that breaks the model's write rules or enums", {
        request,
        entityId: entityIdOf(data),
        issues: tolerated,
    });
}

// A response the GUI reads (an entity, or anything that isn't a list of rows). Write rules don't
// apply and unknown enum values are kept; anything else that doesn't match fails the whole value,
// because an edit sends it back and nothing in it may be a guess.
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
    warnTolerated(result.tolerated, data, nameRequest(request));
    return result.data;
}

// The rows of a list or lookup response. A row the GUI can't read is skipped, so the others
// still show; lists tell the user how many were skipped.
export function decodeRows<S extends z.ZodType>(
    schema: S,
    rows: readonly z.input<S>[] | undefined,
    request?: WireRequest,
): { rows: z.output<S>[]; skipped: SkippedRow[] } {
    const decoded: z.output<S>[] = [];
    const skipped: SkippedRow[] = [];
    const tolerated: WireIssue[] = [];
    (rows ?? []).forEach((row, index) => {
        const result = decodeTolerantly(schema, row);
        if (!result.success) {
            skipped.push({
                index,
                entityId: entityIdOf(row),
                issues: result.issues,
            });
            return;
        }
        tolerated.push(
            ...result.tolerated.map((issue) => ({
                ...issue,
                path: formatPath([index, ...(issue.path ? [issue.path] : [])]),
            })),
        );
        decoded.push(result.data);
    });
    warnTolerated(tolerated, undefined, nameRequest(request));
    if (skipped.length > 0) {
        warnWire("skipped rows the GUI can't read", {
            request: nameRequest(request),
            skipped,
        });
    }
    return { rows: decoded, skipped };
}

type PageShape = {
    content: z.ZodOptional<z.ZodArray<z.ZodType>>;
};

export type DecodedPage<S extends z.ZodObject<PageShape>> = DecodedPageOf<
    z.output<S>
>;

// A page of a list response: the paging fields decode like an entity, its rows like decodeRows.
export function decodePage<S extends z.ZodObject<PageShape>>(
    schema: S,
    data: z.input<S> | undefined,
    request?: WireRequest,
): DecodedPage<S>;
export function decodePage(
    schema: z.ZodObject<PageShape>,
    data: { content?: unknown[] } | undefined,
    request?: WireRequest,
): { content?: unknown[]; skipped: SkippedRow[] } {
    const rowSchema = schema.shape.content.unwrap().element;
    const { rows, skipped } = decodeRows(rowSchema, data?.content, request);
    const page = decodeWire(schema, { ...data, content: undefined }, request);
    return { ...page, content: rows, skipped };
}

const describeIssueOf = (issue: z.core.$ZodIssue) =>
    describeIssue({ path: formatPath(issue.path), message: issue.message });

const isPlainObject = (data: unknown): data is Record<string, unknown> =>
    typeof data === "object" && data !== null && !Array.isArray(data);

const shapeOf = (data: unknown) => {
    if (Array.isArray(data)) {
        return "an array";
    }
    return data === null ? "null" : typeof data;
};

// Without a value, the field is missing. An enum value the GUI doesn't know is unknown. A value that
// only breaks a write rule (the relaxed schema drops those) breaks a save rule.
function reasonOf(
    raw: unknown,
    error: z.ZodError,
    relaxedField?: z.core.$ZodType,
) {
    if (raw === undefined) {
        return "missing";
    }
    if (error.issues.every((issue) => issue.code === "invalid_value")) {
        return "unknown";
    }
    if (relaxedField && z.safeDecode(relaxedField, raw).success) {
        return "saveRule";
    }
    return "wrongType";
}

// An entity response. Each of its fields decodes on its own with the model's field schema: a valid
// field holds its value, anything else an InvalidValue, so the page shows what came in and never
// sends it back.
export function readEntity<S extends z.ZodObject>(
    schema: S,
    data: unknown,
    request?: WireRequest,
): EntityRead<z.output<S>>;
export function readEntity(
    schema: z.ZodObject,
    data: unknown,
    request?: WireRequest,
): EntityRead<Record<string, unknown>> {
    if (!isPlainObject(data)) {
        throw new UnreadableResponseError(
            [
                {
                    path: "",
                    message: `Expected an object, received ${shapeOf(data)}`,
                },
            ],
            { request: nameRequest(request) },
        );
    }

    const strict = strictReadSchema(schema);
    const context = {
        entityId: entityIdOf(data),
        request: nameRequest(request),
    };
    const whole = z.safeDecode(strict, data);
    if (whole.success) {
        return { entity: whole.data, issues: [], ...context };
    }

    const relaxedShape = relaxedReadSchema(schema).shape;
    const entity: Record<string, unknown> = {};
    const issues: WireIssue[] = [];
    for (const [field, fieldSchema] of Object.entries(strict.shape)) {
        const raw = data[field];
        const decoded = z.safeDecode(fieldSchema, raw);
        if (decoded.success) {
            entity[field] = decoded.data;
            continue;
        }
        entity[field] = new InvalidValue(
            raw,
            decoded.error.issues.map(describeIssueOf).join("; "),
            reasonOf(raw, decoded.error, relaxedShape[field]),
        );
        issues.push(...toWireIssues(decoded.error, [field]));
    }

    // The fields are valid on their own, so what remains are the object's own rules: one naming a
    // field breaks a save rule there, one naming none concerns the entity as a whole.
    const ruleIssues = whole.error.issues.filter((issue) => {
        const [field] = issue.path;
        return field === undefined || !isInvalidValue(entity[String(field)]);
    });
    for (const issue of ruleIssues) {
        const [field] = issue.path;
        if (field === undefined) {
            continue;
        }
        const key = String(field);
        entity[key] = new InvalidValue(data[key], issue.message, "saveRule");
    }
    issues.push(...ruleIssues.map((issue) => toWireIssue(issue)));

    warnWire("read invalid values", { ...context, issues });
    return { entity, issues, ...context };
}

export function encodeWire<S extends z.ZodType>(
    schema: S,
    data: z.output<S>,
): z.input<S> {
    const result = z.safeEncode(schema, data);
    if (!result.success) {
        throw new Error(
            `Could not serialize API request: ${z.prettifyError(result.error)}`,
            { cause: result.error },
        );
    }
    return result.data;
}
