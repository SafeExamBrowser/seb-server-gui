import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { invalidateAfterClientGroupWrite } from "@/composables/useExamClientGroupsQuery.ts";
import type { ClientGroup } from "@/models/clientGroup.ts";
import { createExamClientGroup } from "@/services/seb-server/examClientGroupService.ts";

export const useCreateExamClientGroupMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            examId,
            group,
        }: {
            examId: number;
            group: ClientGroup;
        }) => createExamClientGroup(examId, group),
        onSuccess: (_group, { examId }) =>
            invalidateAfterClientGroupWrite(queryClient, examId),
    });
};
