import { computed } from "vue";

import { SummarySectionData } from "@/components/widgets/wizardSummary/types.ts";
import { useAssessmentTools } from "@/composables/useAssessmentTools.ts";
import { useSupervisors } from "@/composables/useSupervisors.ts";
import { useStepAssessmentToolStore } from "@/pages/(app)/exam/create/components/stepAssessmentTool/composables/store/useStepAssessmentToolStore.ts";
import { useStepClientGroupsStore } from "@/pages/(app)/exam/create/components/stepClientGroups/composables/store/useStepClientGroupsStore.ts";
import { useStepExamTemplateStore } from "@/pages/(app)/exam/create/components/stepExamTemplate/composables/store/useStepExamTemplateStore.ts";
import { useStepQuitPasswordStore } from "@/pages/(app)/exam/create/components/stepQuitPassword/composables/store/useStepQuitPasswordStore.ts";
import { getSummaryAssessmentTool } from "@/pages/(app)/exam/create/components/stepSummary/helpers/getSummaryAssessmentTool.ts";
import { getSummaryClientGroups } from "@/pages/(app)/exam/create/components/stepSummary/helpers/getSummaryClientGroups.ts";
import { getSummaryExamTemplate } from "@/pages/(app)/exam/create/components/stepSummary/helpers/getSummaryExamTemplate.ts";
import { getSummaryExamWithURL } from "@/pages/(app)/exam/create/components/stepSummary/helpers/getSummaryExamWithURL.ts";
import { getSummaryQuitPassword } from "@/pages/(app)/exam/create/components/stepSummary/helpers/getSummaryQuitPassword.ts";
import { getSummarySupervisors } from "@/pages/(app)/exam/create/components/stepSummary/helpers/getSummarySupervisors.ts";
import { useStepSupervisorsStore } from "@/pages/(app)/exam/create/components/stepSupervisors/composables/store/useStepSupervisorsStore.ts";
import { useCreateExamStore } from "@/pages/(app)/exam/create/composables/store/useCreateExamStore";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { getScreenProctoringFallbackGroupForTemplate } from "@/utils/clientGroup.ts";

export const useSummary = () => {
    const examStore = useCreateExamStore();
    const assessmentToolStore = useStepAssessmentToolStore();
    const examTemplateStore = useStepExamTemplateStore();
    const clientGroupsStore = useStepClientGroupsStore();
    const supervisorsStore = useStepSupervisorsStore();
    const quitPasswordStore = useStepQuitPasswordStore();

    const {
        data: assessmentTools,
        isLoading: loadingAssessmentTools,
        error: assessmentToolsQueryError,
    } = useAssessmentTools();

    const {
        data: supervisors,
        isLoading: loadingSupervisors,
        error: supervisorsQueryError,
    } = useSupervisors();

    const loading = computed(
        () => loadingAssessmentTools.value || loadingSupervisors.value,
    );

    const errors = computed(() =>
        [
            toAppErrorOrUndefined(assessmentToolsQueryError.value),
            toAppErrorOrUndefined(supervisorsQueryError.value),
        ].filter((error) => error !== undefined),
    );

    const fallbackGroup = computed(() =>
        getScreenProctoringFallbackGroupForTemplate(
            examTemplateStore.selectedExamTemplate?.EXAM_ATTRIBUTES,
        ),
    );

    const summarySections = computed<SummarySectionData[]>(() => {
        if (loading.value || errors.value.length > 0) {
            return [];
        }

        if (examStore.createWithURL) {
            return [
                getSummaryExamWithURL(),
                getSummaryExamTemplate(examTemplateStore.selectedExamTemplate),
                getSummaryClientGroups(
                    clientGroupsStore.selectedClientGroups,
                    fallbackGroup.value,
                ),
                getSummarySupervisors(
                    supervisorsStore.selectedSupervisorIds,
                    supervisors.value ?? [],
                ),
                getSummaryQuitPassword(quitPasswordStore.quitPassword),
            ];
        }

        return [
            getSummaryAssessmentTool(
                assessmentToolStore.selectedAssessmentToolId,
                assessmentTools.value ?? [],
            ),
            getSummaryExamTemplate(examTemplateStore.selectedExamTemplate),
            getSummaryClientGroups(
                clientGroupsStore.selectedClientGroups,
                fallbackGroup.value,
            ),
            getSummarySupervisors(
                supervisorsStore.selectedSupervisorIds,
                supervisors.value ?? [],
            ),
            getSummaryQuitPassword(quitPasswordStore.quitPassword),
        ];
    });

    return { summarySections, loading, errors };
};
