import type { UnknownEnumValue } from "@/models/codecs.ts";
import type { WireIssue, WireRequest } from "@/models/types.ts";

export type InvalidValueReason =
    "unknown" | "wrongType" | "missing" | "saveRule";

// A value from the server that the GUI wouldn't accept when saving (client/CONTEXT.md). It keeps the
// value as it came in, so it can be shown, and is never sent back.
export class InvalidValue {
    // makes the type nominal: a plain object with the same fields is no InvalidValue
    declare private readonly brand: never;

    constructor(
        // undefined when the server sent no value
        readonly raw: unknown,
        readonly issue: string,
        readonly reason: InvalidValueReason,
    ) {}
}

export const isInvalidValue = (value: unknown) => value instanceof InvalidValue;

// a field's value, or undefined while it holds an invalid value
export const validValue = <T>(value: T | InvalidValue) =>
    isInvalidValue(value) ? undefined : value;

// An entity as a read returns it: each field holds its value or an InvalidValue. A read decodes
// strictly, so a field never holds an UnknownEnumValue (models/codecs.ts, the old decoding).
export type Readable<T> = {
    [K in keyof T]: Exclude<T[K], UnknownEnumValue> | InvalidValue;
};

// what services/errors/wireCodec.ts readEntity returns
export type EntityRead<T> = {
    entity: Readable<T>;
    // every invalid value by its wire path; an issue without a path is one of the entity as a whole
    issues: WireIssue[];
    entityId?: string;
    request?: WireRequest;
};

export const entityIssuesOf = (read: EntityRead<unknown>) =>
    read.issues.filter((issue) => !issue.path);

export const invalidFieldsOf = (entity: object) =>
    Object.entries(entity)
        .filter(([, value]) => isInvalidValue(value))
        .map(([field]) => field);

const holdsNoInvalidValue = <T>(
    entity: Readable<T>,
): entity is Readable<T> & T => invalidFieldsOf(entity).length === 0;

export type Writable<T> =
    | { success: true; entity: T }
    | { success: false; invalidFields: string[]; entityIssues: WireIssue[] };

// The entity a save sends: the read with the form's patch applied, as long as no invalid value
// remains and the entity as a whole has no issue.
export function toWritable<T>(
    read: EntityRead<T>,
    patch?: Partial<T>,
): Writable<T> {
    const entity = { ...read.entity, ...patch };
    const entityIssues = entityIssuesOf(read);
    if (holdsNoInvalidValue(entity) && entityIssues.length === 0) {
        return { success: true, entity };
    }
    return {
        success: false,
        invalidFields: invalidFieldsOf(entity),
        entityIssues,
    };
}

// a save that would send an invalid value; edit buttons are gated, so it shouldn't come to this
export class UnwritableEntityError extends Error {
    constructor(
        readonly invalidFields: string[],
        readonly entityIssues: WireIssue[],
    ) {
        super(
            `Can't save invalid values: ${[...invalidFields, ...entityIssues.map((issue) => issue.message)].join(", ")}`,
        );
        this.name = "UnwritableEntityError";
    }
}

export function writableOrThrow<T>(read: EntityRead<T>, patch?: Partial<T>) {
    const writable = toWritable(read, patch);
    if (!writable.success) {
        throw new UnwritableEntityError(
            writable.invalidFields,
            writable.entityIssues,
        );
    }
    return writable.entity;
}
