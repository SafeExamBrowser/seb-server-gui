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
        // The store outlives the create exam page, and so does this observer. It leaves out
        // the focus / reconnect refetches, so the list doesn't refetch all over the app.
        // Instead the page refetches on every navigation, which keeps the list fresh across
        // visits. A fetch that is still running (e.g. the first one) is joined, not restarted.
        const {
            data: assessmentTools,
            isLoading: loading,
            error: assessmentToolsQueryError,
            refetch,
        } = useAssessmentTools({
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
        });
        const error = computed(() =>
            toAppErrorOrUndefined(assessmentToolsQueryError.value),
        );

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
