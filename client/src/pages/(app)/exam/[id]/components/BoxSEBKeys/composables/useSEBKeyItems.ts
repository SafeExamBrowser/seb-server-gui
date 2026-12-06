import { computed, type Ref } from "vue";

import { KeyValueItem } from "@/components/widgets/keyValueList/types";
import i18n from "@/i18n";
import { ALTERNATIVE_BROWSER_EXAM_KEY } from "@/models/sebRestriction.ts";
import { useSebRestrictionQuery } from "@/pages/(app)/exam/api/useSebRestrictionQuery.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";

export const useSEBKeyItems = (
    examId: number,
    hasBrowserExamKeys: Readonly<Ref<boolean>>,
    lastModifiedItems: Readonly<Ref<KeyValueItem[]>>,
) => {
    const {
        data: sebRestriction,
        isLoading: loading,
        error: queryError,
    } = useSebRestrictionQuery(examId);
    const error = computed(() => toAppErrorOrUndefined(queryError.value));

    const items = computed<KeyValueItem[]>(() => {
        const result = [...lastModifiedItems.value];
        const restriction = sebRestriction.value;

        if (!restriction) {
            return result;
        }

        result.push({
            key: "configKey",
            type: "basic",
            label: i18n.global.t("examDetail.boxes.sebKeys.configKey"),
            value: {
                type: "string",
                value: restriction.configKeys?.[0] ?? "",
            },
        });

        const alternativeBrowserExamKey =
            restriction.additionalProperties?.[ALTERNATIVE_BROWSER_EXAM_KEY];
        if (alternativeBrowserExamKey) {
            result.push({
                key: "sebServerExamKey",
                type: "basic",
                label: i18n.global.t(
                    "examDetail.boxes.sebKeys.sebServerExamKey",
                ),
                value: {
                    type: "string",
                    value: alternativeBrowserExamKey,
                },
            });
        }

        if (hasBrowserExamKeys.value) {
            result.push({
                key: "browserExamKey",
                type: "basic",
                label: i18n.global.t("examDetail.boxes.sebKeys.browserExamKey"),
                value: {
                    type: "string",
                    value: (restriction.browserExamKeys ?? []).join("\n"),
                },
            });
        }

        return result;
    });

    return {
        items,
        loading,
        error,
    };
};
