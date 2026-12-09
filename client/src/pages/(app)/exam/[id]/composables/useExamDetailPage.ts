import { useQueryClient } from "@tanstack/vue-query";
import { computed } from "vue";
import { useRoute } from "vue-router";
import { z } from "zod";

import type { BreadCrumbItem } from "@/components/widgets/breadCrumb/types.ts";
import { useExamDetailQuery } from "@/composables/useExamDetailQuery.ts";
import { useInvalidValuesToast } from "@/composables/useInvalidValuesToast.ts";
import i18n from "@/i18n";
import { validValue } from "@/models/invalidValue.ts";
import {
    examFieldLabelI18nKeys,
    examInvalidValuesArea,
} from "@/pages/(app)/exam/[id]/invalidValuesArea.ts";
import { useExamConfigMappingQuery } from "@/pages/(app)/exam/api/useExamConfigMappingQuery.ts";
import { sebRestrictionQueryKey } from "@/pages/(app)/exam/api/useSebRestrictionQuery.ts";
import { GUIAction } from "@/services/ability.ts";
import {
    isNotFoundError,
    toAppErrorOrUndefined,
} from "@/services/errors/toAppError.ts";
import { readableText } from "@/utils/invalidValues.ts";

import { useDeleteExamAction } from "./actions/useDeleteExamAction.ts";
import { useSebLockAction } from "./actions/useSebLockAction.ts";
import { useTestRunAction } from "./actions/useTestRunAction.ts";
import { useBasicSettings } from "./useBasicSettings.ts";
import { useExamActionAccess } from "./useExamActionAccess.ts";
import { useSebSettings } from "./useSebSettings.ts";
import { useSupervisorsBox } from "./useSupervisorsBox.ts";

const idSchema = z.coerce.number().int().positive();

export const useExamDetailPage = () => {
    const route = useRoute("/(app)/exam/[id]/");
    const parseResult = idSchema.safeParse(route.params.id);
    const examId = parseResult.success ? parseResult.data : undefined;
    const examIdRef = computed(() => examId);

    const {
        data: examRead,
        isLoading: examLoading,
        error: examQueryError,
    } = useExamDetailQuery(examIdRef);
    const exam = computed(() => examRead.value?.entity);
    const examError = computed(() =>
        toAppErrorOrUndefined(examQueryError.value),
    );

    const {
        data: configMapping,
        isLoading: configMappingLoading,
        error: configMappingQueryError,
    } = useExamConfigMappingQuery(examIdRef);
    const configMappingError = computed(() =>
        toAppErrorOrUndefined(configMappingQueryError.value),
    );

    // Exams created "with URL" have no assessment tool attached and allow editing quiz data
    const examWithURL = computed(() => exam.value?.lmsSetupId === undefined);

    const basicSettingsAccess = useExamActionAccess(
        exam,
        GUIAction.EDIT_BASIC_SETTINGS,
    );
    const supervisorsAccess = useExamActionAccess(
        exam,
        GUIAction.EDIT_SUPERVISORS,
    );
    const opens = (access: typeof basicSettingsAccess) =>
        !access.hidden.value && !access.disabled.value;
    const invalidValuesArea = computed(() =>
        examInvalidValuesArea(examWithURL.value, {
            basicSettings: opens(basicSettingsAccess),
            supervisors: opens(supervisorsAccess),
        }),
    );
    useInvalidValuesToast({
        read: examRead,
        labels: () => examFieldLabelI18nKeys(examWithURL.value),
        entity: "exam",
        entityLabel: i18n.global.t("invalidValues.entities.exam"),
        nameOf: (read) =>
            validValue(read.entity.quizName) || (read.entityId ?? ""),
    });

    const basicSettings = useBasicSettings(
        examRead,
        examWithURL,
        invalidValuesArea,
        configMapping,
    );
    const sebSettings = useSebSettings(exam, configMapping);
    const supervisors = useSupervisorsBox(examRead, invalidValuesArea);

    // the config key of the SEB keys box derives from the SEB settings
    const queryClient = useQueryClient();
    const reloadSebKeys = async () => {
        if (examId === undefined) {
            return;
        }

        await queryClient.invalidateQueries({
            queryKey: sebRestrictionQueryKey(examId),
        });
    };

    const loading = computed(
        () =>
            examLoading.value ||
            configMappingLoading.value ||
            supervisors.loading.value,
    );

    const notFound = computed(() => isNotFoundError(examError.value));

    const errors = computed(() => {
        const messages = [];

        if (!parseResult.success) {
            messages.push(
                i18n.global.t("examDetail.errors.invalidId", {
                    id: route.params.id,
                }),
            );
        }

        // a failed refresh keeps the exam on the page
        if (examError.value && !notFound.value && !exam.value) {
            messages.push(examError.value);
        }

        if (configMappingError.value) {
            messages.push(configMappingError.value);
        }

        if (sebSettings.error.value) {
            messages.push(sebSettings.error.value);
        }

        if (supervisors.error.value) {
            messages.push(supervisors.error.value);
        }

        return messages;
    });

    const title = computed(() => {
        if (exam.value) {
            return readableText(exam.value.quizName);
        }

        if (loading.value) {
            return "";
        }

        return i18n.global.t("titles.examDetails");
    });

    const breadCrumb = computed<BreadCrumbItem[]>(() => [
        {
            label: i18n.global.t("titles.exams"),
            link: {
                name: "/(app)/exam/",
                query: { status: "UP_COMING,TEST_RUN,RUNNING" },
            },
        },
        ...(exam.value ? [{ label: title.value }] : []),
    ]);

    const { handleTestRunToggle } = useTestRunAction(examId);
    const { sebLockActive, handleSebLockToggle } = useSebLockAction(examId);
    const { handleDeleteExam } = useDeleteExamAction(examId);

    return {
        examId,
        exam,
        loading,
        notFound,
        errors,
        title,
        breadCrumb,
        sebLockActive,
        examWithURL,
        basicSettings,
        sebSettings,
        reloadSebKeys,
        supervisors,
        actions: {
            handleTestRunToggle,
            handleSebLockToggle,
            handleDeleteExam,
        },
    };
};
