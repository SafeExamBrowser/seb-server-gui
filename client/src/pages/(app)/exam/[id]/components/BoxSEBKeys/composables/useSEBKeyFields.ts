import { computed, ref, watch } from "vue";
import { useRules } from "vuetify";

import { FormField } from "@/components/widgets/formBuilder/types.ts";
import i18n from "@/i18n";
import { ALTERNATIVE_BROWSER_EXAM_KEY } from "@/models/sebRestriction.ts";
import { useSebRestrictionQuery } from "@/pages/(app)/exam/api/useSebRestrictionQuery.ts";

export const useSEBKeyFields = (examId: number) => {
    const rules = useRules();
    const { data: sebRestriction, isLoading: loading } =
        useSebRestrictionQuery(examId);

    const browserExamKeyRef = ref<string>("");
    const sebServerBEKRef = ref<string>("");
    const configKeyRef = ref<string>("");

    const alternativeBrowserExamKey = computed(
        () =>
            sebRestriction.value?.additionalProperties?.[
                ALTERNATIVE_BROWSER_EXAM_KEY
            ],
    );

    // fills the form with the saved keys
    const reset = () => {
        const restriction = sebRestriction.value;
        if (!restriction) {
            return;
        }

        configKeyRef.value = (restriction.configKeys ?? []).join("\n");
        browserExamKeyRef.value = (restriction.browserExamKeys ?? []).join(
            "\n",
        );
        sebServerBEKRef.value = alternativeBrowserExamKey.value ?? "";
    };
    watch(sebRestriction, reset, { immediate: true });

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
                model: sebServerBEKRef,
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
        loading,
        reset,

        browserExamKeyRef,
    };
};
