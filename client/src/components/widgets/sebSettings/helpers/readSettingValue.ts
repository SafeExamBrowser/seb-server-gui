import { z } from "zod";

import { warnWire } from "@/services/errors/wireWarnings.ts";

// A stored value its input can't read (e.g. a number setting that holds no number) reads as no
// value, and is reported like every other value the GUI tolerates.
export const readSettingValue = <S extends z.ZodType>(
    codec: S,
    name: string,
    value: z.input<S>,
) => {
    const result = z.safeDecode(codec, value);
    if (result.success) {
        return result.data;
    }
    warnWire("read a SEB setting its input can't show", {
        name,
        issues: result.error.issues.map(({ message }) => message),
    });
    return undefined;
};
