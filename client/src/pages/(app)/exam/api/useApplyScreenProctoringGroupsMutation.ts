import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { invalidateAfterClientGroupWrite } from "@/composables/useExamClientGroupsQuery.ts";
import { applyScreenProctoringGroups } from "@/services/seb-server/examService.ts";

export const useApplyScreenProctoringGroupsMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            examId,
            clientGroupIds,
        }: {
            examId: number;
            clientGroupIds: number[];
        }) => applyScreenProctoringGroups(examId, clientGroupIds),
        // a failed apply may have changed the selection too, so it reloads either way
        onSettled: (_result, _error, { examId }) =>
            invalidateAfterClientGroupWrite(queryClient, examId),
    });
};
