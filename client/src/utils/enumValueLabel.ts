import i18n from "@/i18n";
import { isKnownEnumValue } from "@/models/codecs.ts";

// The label of an enum value a model read: a value this GUI doesn't know (models/codecs.ts
// tolerantEnum) shows as "Unknown (VALUE)", a missing one as "Unknown", a known one as `labelOf`
// names it.
export const enumValueLabel = <T extends string>(
    options: readonly T[],
    value: string | undefined,
    labelOf: (known: T) => string,
) => {
    if (!value) {
        return i18n.global.t("general.unknown");
    }
    return isKnownEnumValue(options, value)
        ? labelOf(value)
        : i18n.global.t("general.unknownValue", { value });
};
