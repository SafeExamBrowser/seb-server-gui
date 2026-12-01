import { z } from "zod";

export const isoDateTimeCodec = z.codec(z.iso.datetime(), z.date(), {
    decode: (isoString) => new Date(isoString),
    encode: (date) => date.toISOString(),
});

export const epochMillisCodec = z.codec(z.int(), z.date(), {
    decode: (millis) => new Date(millis),
    encode: (date) => date.getTime(),
});
