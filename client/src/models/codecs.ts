import { z } from "zod";

export const isoDateTimeCodec = z.codec(z.iso.datetime(), z.date(), {
    decode: (isoString) => new Date(isoString),
    encode: (date) => date.toISOString(),
});

// The wire marks fields optional that the app needs on every decoded value (e.g. an id the
// server assigns on create). These codecs promote such a field to a required app value and
// throw `message` when a response lacks it. Unlike .unwrap(), they keep the wire input
// optional, so decode stays type-safe.
export const requiredInt = (wire: z.ZodOptional<z.ZodInt>, message: string) =>
    z.codec(wire, z.int(), {
        decode: (value) => {
            if (value === undefined) {
                throw new Error(message);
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
        decode: (value) => {
            if (value === undefined) {
                throw new Error(message);
            }
            return value;
        },
        encode: (value) => value,
    });
