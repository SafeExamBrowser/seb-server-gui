import { useToggleTestRunMutation } from "@/pages/(app)/exam/api/useToggleTestRunMutation.ts";
import { notify } from "@/services/notifications/notify.ts";

export const useTestRunAction = (examId?: number) => {
    // Calling the test-run endpoint again while the test run is active, disables it
    const { mutateAsync: toggleTestRun } = useToggleTestRunMutation();

    const handleTestRunToggle = async () => {
        if (examId === undefined) {
            return;
        }

        try {
            await toggleTestRun(examId);
        } catch (error) {
            notify.serverError(error);
        }
    };

    return { handleTestRunToggle };
};
