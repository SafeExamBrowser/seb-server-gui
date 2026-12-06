import { useQueryClient } from "@tanstack/vue-query";
import { computed } from "vue";
import { useRoute } from "vue-router";
import { z } from "zod";

import type { BreadCrumbItem } from "@/components/widgets/breadCrumb/types.ts";
import { useExamQuery } from "@/composables/useExamQuery.ts";
import i18n from "@/i18n";
import { useExamConfigMappingQuery } from "@/pages/(app)/exam/api/useExamConfigMappingQuery.ts";
import { sebRestrictionQueryKey } from "@/pages/(app)/exam/api/useSebRestrictionQuery.ts";
import {
    isNotFoundError,
    toAppErrorOrUndefined,
} from "@/services/errors/toAppError.ts";
import { notify } from "@/services/notifications/notify.ts";

import { useDeleteExamAction } from "./actions/useDeleteExamAction.ts";
import { useSebLockAction } from "./actions/useSebLockAction.ts";
import { useTestRunAction } from "./actions/useTestRunAction.ts";
import { useBasicSettings } from "./useBasicSettings.ts";
import { useSebSettings } from "./useSebSettings.ts";
import { useSupervisorsBox } from "./useSupervisorsBox.ts";

const idSchema = z.coerce.number().int().positive();

export const useExamDetailPage = () => {
    const route = useRoute("/(app)/exam/[id]/");
    const parseResult = idSchema.safeParse(route.params.id);
    const examId = parseResult.success ? parseResult.data : undefined;
    const examIdRef = computed(() => examId);

    const {
        data: exam,
        isLoading: examLoading,
        error: examQueryError,
        refetch,
    } = useExamQuery(examIdRef);
    const examError = computed(() =>
        toAppErrorOrUndefined(examQueryError.value),
    );

    // silent refresh: the page keeps showing the exam while it reloads
    const refetchExam = async () => {
        const { error } = await refetch();

        if (error) {
            notify.serverError(error);
        }
    };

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

    const basicSettings = useBasicSettings(exam, examWithURL, configMapping);
    const sebSettings = useSebSettings(exam, configMapping);
    const supervisors = useSupervisorsBox(exam);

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

        // a failed refresh keeps the exam on the page; refetchExam notifies about it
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
            return exam.value.quizName ?? "";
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
        refetchExam,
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
