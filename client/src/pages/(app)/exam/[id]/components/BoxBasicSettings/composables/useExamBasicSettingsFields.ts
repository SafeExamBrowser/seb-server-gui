import { computed, Ref } from "vue";

import {
    FormField,
    TimeRange,
} from "@/components/widgets/formBuilder/types.ts";
import { useValidationRules } from "@/composables/useValidationRules.ts";
import { useZodFormRules } from "@/composables/useZodFormRules.ts";
import i18n from "@/i18n";
import {
    type ExamName,
    examSchema,
    type ExamType,
    SELECTABLE_EXAM_TYPES,
} from "@/models/exam.ts";
import type { InvalidValue } from "@/models/invalidValue.ts";
import { isURL } from "@/utils/generalUtils";

export const useExamBasicSettingsFields = (
    examWithURL: boolean,
    consecutiveExamNames: Ref<ExamName[] | undefined>,
    models: {
        quizName: Ref<string | undefined>;
        description: Ref<string | undefined>;
        startURL: Ref<string | undefined>;
        quizTimeRange: Ref<TimeRange | undefined>;
        type: Ref<ExamType | undefined>;
        consecutiveExam: Ref<string | undefined>;
        quitPassword: Ref<string | undefined>;
        encryptPassword: Ref<string | undefined>;
        screenProctoring: Ref<boolean>;
    },
    screenProctoringDisabled: Ref<boolean>,
    // an invalid type, e.g. one this GUI doesn't know: the user picks a known one
    invalidType: Ref<InvalidValue | undefined>,
) => {
    const rules = useValidationRules();
    const { fieldRules } = useZodFormRules();

    const formFields = computed<FormField[]>(() => {
        const fields: FormField[] = [];
        if (!consecutiveExamNames.value) {
            return fields;
        }

        if (examWithURL) {
            fields.push({
                type: "text" as const,
                name: "quizName",
                model: models.quizName,
                label: i18n.global.t("examDetail.info.name"),
                required: true,
                rules: [
                    rules.minLength(3),
                    ...fieldRules(examSchema.shape.quizName),
                ],
            });
            fields.push({
                type: "textarea" as const,
                name: "description",
                model: models.description,
                label: i18n.global.t("examDetail.info.description"),
                required: false,
                rules: fieldRules(examSchema.shape.quiz_description),
            });
            fields.push({
                type: "time-range" as const,
                name: "quizTimeRange",
                model: models.quizTimeRange,
                label: i18n.global.t(
                    "createExam.steps.withURL.fields.timeRange.label",
                ),
                labelFrom: i18n.global.t(
                    "createExam.steps.withURL.fields.timeRange.labelFrom",
                ),
                labelTo: i18n.global.t(
                    "createExam.steps.withURL.fields.timeRange.labelTo",
                ),
                required: true,
            });
            fields.push({
                type: "text" as const,
                name: "startURL",
                model: models.startURL,
                label: i18n.global.t("examDetail.info.url"),
                required: true,
                rules: [
                    (val: string) => {
                        return (
                            isURL(val) ||
                            i18n.global.t(
                                "createExam.steps.withURL.fields.examURL.invalid",
                            )
                        );
                    },
                ],
            });
        }

        fields.push({
            type: "select" as const,
            name: "type",
            model: models.type,
            options: SELECTABLE_EXAM_TYPES.map((enumValue) => ({
                value: enumValue,
                text: i18n.global.t(enumValue),
            })),
            label: i18n.global.t("examDetail.info.type"),
            required: invalidType.value !== undefined,
            info:
                invalidType.value?.reason === "unknown"
                    ? i18n.global.t("general.unknownValueToReplace", {
                          value: String(invalidType.value.raw),
                      })
                    : undefined,
        });

        fields.push({
            type: "select" as const,
            name: "consecutiveExam",
            model: models.consecutiveExam,
            options:
                consecutiveExamNames.value.map((entity) => ({
                    value: entity.modelId,
                    text: entity.name,
                })) ?? [],
            label: i18n.global.t("examDetail.info.consecutiveExam"),
            required: false,
        });

        fields.push({
            type: "text" as const,
            name: "quitPassword",
            model: models.quitPassword,
            label: i18n.global.t("examDetail.info.quitPassword"),
            required: false,
        });

        fields.push({
            type: "password" as const,
            name: "encryptPassword",
            model: models.encryptPassword,
            label: i18n.global.t("examDetail.info.encryptPassword"),
            required: false,
        });

        fields.push({
            type: "switch" as const,
            name: "screenProctoringEnabled",
            model: models.screenProctoring,
            label: i18n.global.t("screenProctoring.enabled.label"),
            disabled: screenProctoringDisabled.value,
        });

        return fields;
    });

    return {
        formFields,
    };
};
