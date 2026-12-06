import i18n from "@/i18n";
import { isKnownEnumValue } from "@/models/codecs.ts";

// The label of an enum value a model read: a value this GUI doesn't know (models/codecs.ts
// tolerantEnum) shows as "Unknown (VALUE)", a known one as `labelOf` names it.
export const enumValueLabel = <T extends string>(
    options: readonly T[],
    value: string,
    labelOf: (known: T) => string,
) =>
    isKnownEnumValue(options, value)
        ? labelOf(value)
        : i18n.global.t("general.unknownValue", { value });
