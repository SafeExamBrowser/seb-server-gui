import { defineStore } from "pinia";
import { computed, ref, watchEffect } from "vue";

import { useAssessmentTools } from "@/composables/useAssessmentTools.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";

const getInitialState = () => ({
    selectedAssessmentToolId: undefined,
});

export const useStepAssessmentToolStore = defineStore(
    "createExam_stepAssessmentTool",
    () => {
        const {
            data: assessmentTools,
            isLoading: loading,
            error: assessmentToolsQueryError,
            refetch,
        } = useAssessmentTools();
        const error = computed(() =>
            toAppErrorOrUndefined(assessmentToolsQueryError.value),
        );

        // the create exam page refetches on every navigation, so the list stays fresh across
        // visits; a fetch that is still running (e.g. the first one) is joined, not restarted
        const fetchAssessmentTools = () => refetch({ cancelRefetch: false });

        const selectedAssessmentToolId = ref<number | undefined>(
            getInitialState().selectedAssessmentToolId,
        );

        watchEffect(() => {
            const tools = assessmentTools.value;
            if (!tools) {
                return;
            }

            // a refetch can drop the selected tool from the list (e.g. it was
            // deactivated in the meantime) - clear the selection in that case
            if (
                selectedAssessmentToolId.value !== undefined &&
                !tools.some(
                    (tool) => tool.id === selectedAssessmentToolId.value,
                )
            ) {
                selectedAssessmentToolId.value = undefined;
            }

            if (
                selectedAssessmentToolId.value === undefined &&
                tools.length === 1
            ) {
                selectedAssessmentToolId.value = tools[0].id;
            }
        });

        const isReady = computed<boolean>(
            () => selectedAssessmentToolId.value !== undefined,
        );

        const $reset = () => {
            selectedAssessmentToolId.value =
                getInitialState().selectedAssessmentToolId;
        };

        return {
            assessmentTools,
            loading,
            error,
            isReady,
            selectedAssessmentToolId,
            fetchAssessmentTools,
            $reset,
        };
    },
);
