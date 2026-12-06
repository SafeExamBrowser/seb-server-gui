import { computed, ref } from "vue";

import { FormField } from "@/components/widgets/formBuilder/types.ts";
import { useValidationRules } from "@/composables/useValidationRules.ts";
import i18n from "@/i18n";
import { getAlternativeBrowserExamKey } from "@/models/sebRestriction.ts";
import { useSebRestrictionQuery } from "@/pages/(app)/exam/api/useSebRestrictionQuery.ts";

export const useSEBKeyFields = (examId: number) => {
    const rules = useValidationRules();
    const { data: sebRestriction } = useSebRestrictionQuery(examId);

    const browserExamKeyRef = ref<string>("");
    const sebServerExamKeyRef = ref<string>("");
    const configKeyRef = ref<string>("");

    const alternativeBrowserExamKey = computed(() =>
        sebRestriction.value
            ? getAlternativeBrowserExamKey(sebRestriction.value)
            : undefined,
    );

    const fillWithSavedKeys = () => {
        const restriction = sebRestriction.value;
        if (!restriction) {
            return;
        }

        configKeyRef.value = (restriction.configKeys ?? []).join("\n");
        browserExamKeyRef.value = (restriction.browserExamKeys ?? []).join(
            "\n",
        );
        sebServerExamKeyRef.value = alternativeBrowserExamKey.value ?? "";
    };

    const editedSebRestriction = () => {
        const restriction = sebRestriction.value;
        if (!restriction) {
            return undefined;
        }

        return {
            ...restriction,
            browserExamKeys: browserExamKeyRef.value.split("\n"),
        };
    };

    const formFields = computed<FormField[]>(() => {
        const fields: FormField[] = [];
        if (!sebRestriction.value) {
            return fields;
        }

        fields.push({
            type: "text" as const,
            name: "configKey",
            model: configKeyRef,
            label: i18n.global.t("examDetail.boxes.sebKeys.configKey"),
            required: false,
            disabled: true,
        });

        if (alternativeBrowserExamKey.value) {
            fields.push({
                type: "text" as const,
                name: "sebServerExamKey",
                model: sebServerExamKeyRef,
                label: i18n.global.t(
                    "examDetail.boxes.sebKeys.sebServerExamKey",
                ),
                required: false,
                disabled: true,
            });
        }

        fields.push({
            type: "textarea" as const,
            name: "browserExamKey",
            model: browserExamKeyRef,
            label: i18n.global.t("examDetail.boxes.sebKeys.browserExamKey"),
            tooltip: "examDetail.boxes.sebKeys.browserExamKey_tooltip",
            required: false,
            rules: [rules.maxLength(4000)],
        });

        return fields;
    });

    return {
        sebRestriction,
        formFields,
        fillWithSavedKeys,
        editedSebRestriction,
    };
};
