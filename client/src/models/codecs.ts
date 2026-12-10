import { z } from "zod";

export const isoDateTimeCodec = z.codec(z.iso.datetime(), z.date(), {
    decode: (isoString) => new Date(isoString),
    encode: (date) => date.toISOString(),
});

// a point in time the backend sends as milliseconds since the epoch
export const epochMillisCodec = z.codec(z.int(), z.date(), {
    decode: (millis) => new Date(millis),
    encode: (date) => date.getTime(),
});

// The backend stores colours without their leading "#", the GUI renders them with it.
export const colorCodec = z.codec(z.string(), z.string(), {
    decode: (color) => (color.startsWith("#") ? color : `#${color}`),
    encode: (color) => (color.startsWith("#") ? color.slice(1) : color),
});

// The wire marks fields optional that the app needs on every decoded value (e.g. an id the
// server assigns on create). These codecs promote such a field to a required app value and
// fail the decode with `message` when a response lacks it. Unlike .unwrap(), they keep the wire
// input optional, so decode stays type-safe.
export const requiredInt = (wire: z.ZodOptional<z.ZodInt>, message: string) =>
    z.codec(wire, z.int(), {
        decode: (value, ctx) => {
            if (value === undefined) {
                ctx.issues.push({ code: "custom", message, input: value });
                return z.NEVER;
            }
            return value;
        },
        encode: (value) => value,
    });

export const requiredString = (
    wire: z.ZodOptional<z.ZodString>,
    message: string,
) =>
    z.codec(wire, z.string(), {
        decode: (value, ctx) => {
            if (value === undefined) {
                ctx.issues.push({ code: "custom", message, input: value });
                return z.NEVER;
            }
            return value;
        },
        encode: (value) => value,
    });

// An enum value this GUI doesn't know, e.g. from a newer backend (the GUI is updated
// independently of the backend). It keeps the raw wire string, so it can be shown, but it never
// equals a known value.
const unknownEnumValueSchema = z.string().brand<"UnknownEnumValue">();
export type UnknownEnumValue = z.output<typeof unknownEnumValueSchema>;

export const isKnownEnumValue = <T extends string>(
    options: readonly T[],
    value: string,
): value is T => options.some((option) => option === value);

// the value when it is set but this GUI doesn't know it, to name it in the UI
export const unknownEnumValue = <T extends string>(
    options: readonly T[],
    value?: string,
) =>
    value !== undefined && !isKnownEnumValue(options, value)
        ? value
        : undefined;

// an app enum (e.g. a TS enum a codec maps the wire values onto) that can also hold an
// UnknownEnumValue, for the output of a codec over a tolerantEnum
export const withUnknownValues = <S extends z.ZodType<string>>(known: S) =>
    z.union([known, unknownEnumValueSchema]);

const tolerantEnumWires = new WeakMap<z.ZodType, z.ZodEnum>();

// Every enum a model reads goes through this, so a value the GUI doesn't know decodes to an
// UnknownEnumValue instead of failing the whole response. It can't be written: the API only
// accepts the values it documents, and a guess would overwrite the server's value. A form that
// edits the field makes the user choose a known value first.
export const tolerantEnum = <
    E extends z.ZodEnum<{ readonly [key: string]: string }>,
>(
    wire: E,
) => {
    const schema = z.codec(
        // the wire type says "one of the documented values", the runtime accepts any string
        z.custom<z.output<E>>((value) => typeof value === "string"),
        z.union([wire, unknownEnumValueSchema]),
        {
            decode: (value) => value,
            encode: (value, ctx) => {
                const known = wire.safeParse(value);
                if (known.success) {
                    return known.data;
                }
                ctx.issues.push({
                    code: "custom",
                    message: `Can't write the value "${value}", which this version of the GUI doesn't know`,
                    input: value,
                });
                return z.NEVER;
            },
        },
    );
    tolerantEnumWires.set(schema, wire);
    return schema;
};

// A tolerantEnum the wire marks optional but every response carries: a response without it fails
// the decode with `message`. Like a tolerantEnum, it can't write a value this GUI doesn't know.
export const requiredTolerantEnum = <
    E extends z.ZodEnum<{ readonly [key: string]: string }>,
>(
    wire: E,
    message: string,
) => {
    const schema = tolerantEnum(wire);
    return z.codec(schema.in.optional(), schema, {
        decode: (value, ctx) => {
            if (value === undefined) {
                ctx.issues.push({ code: "custom", message, input: value });
                return z.NEVER;
            }
            return value;
        },
        encode: (value) => value,
    });
};

// the strict enum behind a tolerantEnum, so a decode can tell when it had to tolerate a value
export const wireEnumOf = (schema: z.ZodType) => tolerantEnumWires.get(schema);

const strictReads = new WeakMap<z.ZodType, z.ZodType>();

// A read that accepts more than the model, e.g. an entry this GUI can only show: `tolerant`
// decodes the response, and the strict read of a decode (services/errors/readSchema.ts) uses
// `strict` instead, so what only `tolerant` accepts is still reported.
export const tolerateOnRead = <T extends z.ZodType>(
    tolerant: T,
    strict: z.ZodType,
): T => {
    strictReads.set(tolerant, strict);
    return tolerant;
};

// what the strict read of a decode uses instead of `schema`, if anything
export const strictReadOf = (schema: z.ZodType) =>
    wireEnumOf(schema) ?? strictReads.get(schema);
