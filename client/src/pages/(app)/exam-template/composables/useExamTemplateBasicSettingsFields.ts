import { computed, Ref } from "vue";
import { useRules } from "vuetify";

import { FormField } from "@/components/widgets/formBuilder/types.ts";
import { useClientConfigurationNames } from "@/composables/useClientConfigurationNames.ts";
import { useExamTemplateNames } from "@/composables/useExamTemplateNames.ts";
import { useZodFormRules } from "@/composables/useZodFormRules.ts";
import i18n from "@/i18n";
import { examTemplateCreateSchema } from "@/models/examTemplate.ts";
import {
    ExamTypeEnum,
    SELECTABLE_EXAM_TYPES,
} from "@/models/seb-server/examFiltersEnum.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";

export const useExamTemplateBasicSettingsFields = (
    models: {
        name: Ref<string | undefined>;
        description: Ref<string | undefined>;
        examType: Ref<ExamTypeEnum | undefined>;
        clientConfiguration: Ref<string | undefined>;
        lmsIntegration: Ref<boolean>;
        institutionalDefault: Ref<boolean>;
    },
    options?: {
        // model for the screen proctoring switch; field is only shown when provided
        screenProctoringEnabled?: Ref<boolean>;
        // name to exclude from the uniqueness check, so an existing template does not flag its own unchanged name as a duplicate (edit mode)
        nameToExcludeFromBlacklist?: Ref<string | undefined>;
        // an exam type this GUI doesn't know (models/codecs.ts tolerantEnum): the user picks a known one
        unknownExamType?: Ref<string | undefined>;
    },
) => {
    const {
        data: examTemplateNames,
        isLoading: loadingExamTemplateNames,
        error: examTemplateNamesQueryError,
    } = useExamTemplateNames();
    const errorExamTemplateNames = computed(() =>
        toAppErrorOrUndefined(examTemplateNamesQueryError.value),
    );

    const {
        data: clientConfigurationNames,
        isLoading: loadingClientConfigurationNames,
        error: clientConfigurationNamesQueryError,
    } = useClientConfigurationNames();
    const errorClientConfigurationNames = computed(() =>
        toAppErrorOrUndefined(clientConfigurationNamesQueryError.value),
    );

    const loading = computed(
        () =>
            loadingExamTemplateNames.value ||
            loadingClientConfigurationNames.value,
    );

    const errors = computed(() =>
        [
            errorExamTemplateNames.value,
            errorClientConfigurationNames.value,
        ].filter((error) => error !== undefined),
    );

    const blacklistedNames = computed(() => {
        const names = new Set(
            examTemplateNames.value?.map((examTemplate) => examTemplate.name) ??
                [],
        );

        if (options?.nameToExcludeFromBlacklist?.value !== undefined) {
            names.delete(options.nameToExcludeFromBlacklist.value);
        }

        return names;
    });

    const { isRequired, fieldRules } = useZodFormRules();

    const formFields = computed<FormField[]>(() => {
        if (loading.value) {
            return [];
        }

        const fields: FormField[] = [
            {
                type: "text" as const,
                name: "name",
                model: models.name,
                label: i18n.global.t("examTemplate.fields.name.label"),
                placeholder: i18n.global.t(
                    "examTemplate.fields.name.placeholder",
                ),
                required: isRequired(examTemplateCreateSchema.shape.name),
                rules: [
                    ...fieldRules(examTemplateCreateSchema.shape.name),
                    useRules().blacklisted(
                        blacklistedNames.value,
                        i18n.global.t(
                            "examTemplate.fields.name.validationErrorUniqueName",
                        ),
                    ),
                ],
            },
            {
                type: "textarea" as const,
                name: "description",
                model: models.description,
                label: i18n.global.t("examTemplate.fields.description.label"),
                placeholder: i18n.global.t(
                    "examTemplate.fields.description.placeholder",
                ),
                rules: [
                    ...fieldRules(examTemplateCreateSchema.shape.description),
                ],
            },
            {
                type: "select" as const,
                name: "examType",
                model: models.examType,
                options: SELECTABLE_EXAM_TYPES.map((enumValue) => ({
                    value: enumValue,
                    text: i18n.global.t(enumValue),
                })),
                label: i18n.global.t("examTemplate.fields.examType.label"),
                placeholder: i18n.global.t(
                    "examTemplate.fields.examType.placeholder",
                ),
                required: options?.unknownExamType?.value !== undefined,
                info:
                    options?.unknownExamType?.value === undefined
                        ? undefined
                        : i18n.global.t("general.unknownValueToReplace", {
                              value: options.unknownExamType.value,
                          }),
            },
            {
                type: "select" as const,
                name: "clientConfiguration",
                model: models.clientConfiguration,
                options: Object.values(
                    clientConfigurationNames.value ?? [],
                ).map((clientConfiguration) => ({
                    value: clientConfiguration.modelId,
                    text: clientConfiguration.name,
                })),
                label: i18n.global.t(
                    "examTemplate.fields.clientConfiguration.label",
                ),
                placeholder: i18n.global.t(
                    "examTemplate.fields.clientConfiguration.placeholder",
                ),
                required: isRequired(
                    examTemplateCreateSchema.shape.clientConfigurationId,
                ),
            },
            {
                type: "switch" as const,
                name: "lmsIntegration",
                model: models.lmsIntegration,
                label: i18n.global.t(
                    "examTemplate.fields.lmsIntegration.label",
                ),
            },
            {
                type: "switch" as const,
                name: "institutionalDefault",
                model: models.institutionalDefault,
                label: i18n.global.t(
                    "examTemplate.fields.institutionalDefault.label",
                ),
            },
        ];

        if (options?.screenProctoringEnabled !== undefined) {
            fields.push({
                type: "switch" as const,
                name: "screenProctoringEnabled",
                model: options.screenProctoringEnabled,
                label: i18n.global.t("screenProctoring.enabled.label"),
            });
        }

        return fields;
    });

    return {
        formFields,
        loading,
        errors,
    };
};
