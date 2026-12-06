import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { invalidateAfterClientGroupWrite } from "@/composables/useExamClientGroupsQuery.ts";
import { activateScreenProctoring } from "@/services/seb-server/examService.ts";

export const useActivateScreenProctoringMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ examId, enable }: { examId: number; enable: boolean }) =>
            activateScreenProctoring(examId, enable),
        // the activation also changes the exam's screen proctoring groups, and with them the
        // screen-proctored flags of its client groups, so reload the exam and its groups
        onSuccess: (_exam, { examId }) =>
            invalidateAfterClientGroupWrite(queryClient, examId),
    });
};
