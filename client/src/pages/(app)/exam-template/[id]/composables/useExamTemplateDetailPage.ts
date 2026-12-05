import { computed } from "vue";
import { useRoute } from "vue-router";
import { z } from "zod";

import type { BreadCrumbItem } from "@/components/widgets/breadCrumb/types.ts";
import { useSupervisors } from "@/composables/useSupervisors.ts";
import i18n from "@/i18n";
import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import { unknownEnumValue } from "@/models/codecs.ts";
import {
    type BasicSettings,
    EXAM_TEMPLATE_EXAM_TYPES,
    type ExamTemplate,
    type IndicatorExisting,
} from "@/models/examTemplate.ts";
import { SCREEN_PROCTORING_COLLECTION_STRATEGY } from "@/models/seb-server/screenProctoring.ts";
import { useEditExamTemplateMutation } from "@/pages/(app)/exam-template/api/useEditExamTemplateMutation.ts";
import { useExamTemplateQuery } from "@/pages/(app)/exam-template/api/useExamTemplateQuery.ts";
import {
    isNotFoundError,
    toAppErrorOrUndefined,
} from "@/services/errors/toAppError.ts";
import { notify } from "@/services/notifications/notify.ts";

const idSchema = z.coerce.number().int().positive();

export const useExamTemplateDetailPage = () => {
    const route = useRoute("/(app)/exam-template/[id]/");
    const parseResult = idSchema.safeParse(route.params.id);
    const examTemplateId = parseResult.success ? parseResult.data : undefined;

    const {
        data: examTemplate,
        isLoading: examTemplateLoading,
        error: examTemplateQueryError,
    } = useExamTemplateQuery(
        computed(() =>
            examTemplateId !== undefined ? String(examTemplateId) : undefined,
        ),
    );
    const examTemplateError = computed(() =>
        toAppErrorOrUndefined(examTemplateQueryError.value),
    );

    const {
        data: availableSupervisors,
        isLoading: availableSupervisorsLoading,
        error: availableSupervisorsQueryError,
    } = useSupervisors();
    const availableSupervisorsError = computed(() =>
        toAppErrorOrUndefined(availableSupervisorsQueryError.value),
    );

    const loading = computed(
        () => examTemplateLoading.value || availableSupervisorsLoading.value,
    );

    const notFound = computed(() => isNotFoundError(examTemplateError.value));

    const errors = computed(() => {
        const messages = [];

        if (!parseResult.success) {
            messages.push(
                i18n.global.t("examTemplateDetail.errors.invalidId", {
                    id: route.params.id,
                }),
            );
        }

        if (examTemplateError.value && !notFound.value) {
            messages.push(examTemplateError.value);
        }

        if (availableSupervisorsError.value) {
            messages.push(availableSupervisorsError.value);
        }

        return messages;
    });

    const title = computed(() => {
        if (examTemplate.value) {
            return examTemplate.value.name;
        }

        if (loading.value) {
            return "";
        }

        return i18n.global.t("titles.examTemplateDetail");
    });

    const breadCrumb = computed<BreadCrumbItem[]>(() => [
        {
            label: i18n.global.t("titles.examTemplateList"),
            link: { name: "/(app)/exam-template/" },
        },
        ...(examTemplate.value ? [{ label: title.value }] : []),
    ]);

    const indicators = computed<IndicatorExisting[]>(
        () => examTemplate.value?.indicatorTemplates ?? [],
    );

    const selectedSupervisorIds = computed<string[]>(
        () => examTemplate.value?.supporter ?? [],
    );

    // the save sends the whole template back, which it can't with an exam type this GUI doesn't know
    const supervisorsEditDisabled = computed(
        () =>
            unknownEnumValue(
                EXAM_TEMPLATE_EXAM_TYPES,
                examTemplate.value?.examType,
            ) !== undefined,
    );

    const clientGroups = computed<ClientGroupExisting[]>(
        () => examTemplate.value?.CLIENT_GROUP_TEMPLATES ?? [],
    );

    const basicSettings = computed<BasicSettings>(() => ({
        name: examTemplate.value?.name ?? "",
        description: examTemplate.value?.description,
        examType: examTemplate.value?.examType,
        clientConfigurationId: examTemplate.value?.clientConfigurationId,
        configurationTemplateId: examTemplate.value?.configurationTemplateId,
        lmsIntegration: examTemplate.value?.lmsIntegration ?? false,
        institutionalDefault: examTemplate.value?.institutionalDefault ?? false,
        screenProctoringEnabled:
            examTemplate.value?.EXAM_ATTRIBUTES?.enableScreenProctoring ===
            "true",
    }));

    const screenProctoring = {
        enabled: computed(() => basicSettings.value.screenProctoringEnabled),
        // templates without a stored strategy render as APPLY_SEB_GROUPS (display only)
        collectionStrategy: computed(
            () =>
                SCREEN_PROCTORING_COLLECTION_STRATEGY.find(
                    (strategy) =>
                        strategy ===
                        examTemplate.value?.EXAM_ATTRIBUTES
                            ?.spsCollectingStrategy,
                ) ?? "APPLY_SEB_GROUPS",
        ),
        fallbackGroupName: computed(
            () => examTemplate.value?.EXAM_ATTRIBUTES?.spsCollectingGroupName,
        ),
    };

    const updateMutation = useEditExamTemplateMutation();

    const updateTemplate = async (
        patch: Partial<
            Omit<ExamTemplate, "indicatorTemplates" | "CLIENT_GROUP_TEMPLATES">
        >,
    ) => {
        if (!examTemplate.value) {
            return;
        }

        try {
            // indicatorTemplates and CLIENT_GROUP_TEMPLATES have their own endpoints. The API
            // ignores them on the examTemplate update endpoint, so we need to send empty arrays.
            await updateMutation.mutateAsync({
                ...examTemplate.value,
                ...patch,
                indicatorTemplates: [],
                CLIENT_GROUP_TEMPLATES: [],
            });
        } catch (error) {
            notify.serverError(error, {
                contextLabel: "examtemplate",
            });
        }
    };

    const handleBasicSettingsChange = ({
        screenProctoringEnabled,
        ...patch
    }: BasicSettings) => {
        if (!examTemplate.value) {
            return;
        }

        return updateTemplate({
            ...patch,
            EXAM_ATTRIBUTES: {
                ...examTemplate.value.EXAM_ATTRIBUTES,
                enableScreenProctoring: screenProctoringEnabled
                    ? "true"
                    : "false",
            },
        });
    };

    return {
        examTemplateId,
        loading,
        notFound,
        errors,
        title,
        breadCrumb,
        indicators,
        availableSupervisors,
        selectedSupervisorIds,
        supervisorsEditDisabled,
        clientGroups,
        screenProctoring,
        basicSettings,
        updateTemplate,
        handleBasicSettingsChange,
    };
};
