import { z } from "zod";

import { strictReadOf } from "@/models/codecs.ts";

// A model schema is cherry-picked from the generated zod, so it carries the backend's write
// rules (lengths, email, ranges). Data that predates a rule still has to load, so a response is
// decoded with a relaxed copy that drops those rules and keeps every type. The strict copy is the
// model as written, minus the tolerance of tolerantEnum and tolerateOnRead, so a decode can tell
// when it had to tolerate something. Encoding and the form rules use the model itself.

type Variant = "relaxed" | "strict";

// string formats that are a representation, not a write rule
const KEPT_STRING_FORMATS = new Set(["datetime", "date", "time"]);

const cache: Record<Variant, WeakMap<z.core.$ZodType, z.core.$ZodType>> = {
    relaxed: new WeakMap(),
    strict: new WeakMap(),
};

const sameChildren = (a: readonly unknown[], b: readonly unknown[]) =>
    a.every((child, index) => child === b[index]);

function transform(schema: z.core.$ZodType, variant: Variant): z.core.$ZodType {
    const cached = cache[variant].get(schema);
    if (cached) {
        return cached;
    }
    const result = transformUncached(schema, variant);
    cache[variant].set(schema, result);
    return result;
}

function transformUncached(
    schema: z.core.$ZodType,
    variant: Variant,
): z.core.$ZodType {
    if (variant === "strict" && schema instanceof z.ZodType) {
        const strict = strictReadOf(schema);
        if (strict) {
            return transform(strict, "strict");
        }
    }

    if (schema instanceof z.core.$ZodObject) {
        const { def } = schema._zod;
        const entries = Object.entries(def.shape);
        const shape = Object.fromEntries(
            entries.map(([key, field]) => [key, transform(field, variant)]),
        );
        if (
            sameChildren(
                entries.map(([, field]) => field),
                Object.values(shape),
            )
        ) {
            return schema;
        }
        return z.core.clone(schema, { ...def, shape });
    }

    if (schema instanceof z.core.$ZodArray) {
        const { def } = schema._zod;
        const element = transform(def.element, variant);
        const checks = variant === "relaxed" ? [] : def.checks;
        if (element === def.element && checks === def.checks) {
            return schema;
        }
        return z.core.clone(schema, { ...def, element, checks });
    }

    if (
        schema instanceof z.core.$ZodOptional ||
        schema instanceof z.core.$ZodNullable ||
        schema instanceof z.core.$ZodDefault ||
        schema instanceof z.core.$ZodPrefault ||
        schema instanceof z.core.$ZodReadonly ||
        schema instanceof z.core.$ZodNonOptional ||
        schema instanceof z.core.$ZodCatch
    ) {
        const { def } = schema._zod;
        const innerType = transform(def.innerType, variant);
        if (innerType === def.innerType) {
            return schema;
        }
        return z.core.clone(schema, { ...def, innerType });
    }

    if (schema instanceof z.core.$ZodPipe) {
        const { def } = schema._zod;
        const input = transform(def.in, variant);
        const output = transform(def.out, variant);
        if (input === def.in && output === def.out) {
            return schema;
        }
        return z.core.clone(schema, { ...def, in: input, out: output });
    }

    if (schema instanceof z.core.$ZodUnion) {
        const { def } = schema._zod;
        const options = def.options.map((option) => transform(option, variant));
        if (sameChildren(def.options, options)) {
            return schema;
        }
        return z.core.clone(schema, { ...def, options });
    }

    if (schema instanceof z.core.$ZodRecord) {
        const { def } = schema._zod;
        const valueType = transform(def.valueType, variant);
        if (valueType === def.valueType) {
            return schema;
        }
        return z.core.clone(schema, { ...def, valueType });
    }

    if (variant === "strict") {
        return schema;
    }

    if (schema instanceof z.core.$ZodStringFormat) {
        if (KEPT_STRING_FORMATS.has(schema._zod.def.format)) {
            return schema;
        }
        return z.string();
    }

    if (
        (schema instanceof z.core.$ZodString ||
            schema instanceof z.core.$ZodNumber) &&
        schema._zod.def.checks?.length
    ) {
        return z.core.clone(schema, { ...schema._zod.def, checks: [] });
    }

    return schema;
}

// The overloads keep the model's type: a variant has the same input and output as the model
// (strict only narrows tolerant enums to their known values).
export function relaxedReadSchema<S extends z.ZodType>(schema: S): S;
export function relaxedReadSchema(schema: z.ZodType): z.core.$ZodType {
    return transform(schema, "relaxed");
}

export function strictReadSchema<S extends z.ZodType>(schema: S): S;
export function strictReadSchema(schema: z.ZodType): z.core.$ZodType {
    return transform(schema, "strict");
}
