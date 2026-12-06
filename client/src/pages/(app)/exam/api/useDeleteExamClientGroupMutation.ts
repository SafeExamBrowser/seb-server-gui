import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { invalidateExamAndClientGroups } from "@/composables/useExamClientGroupsQuery.ts";
import { deleteExamClientGroup } from "@/services/seb-server/examClientGroupService.ts";

export const useDeleteExamClientGroupMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            clientGroupId,
        }: {
            examId: number;
            clientGroupId: number;
        }) => deleteExamClientGroup(clientGroupId),
        onSuccess: (_result, { examId }) =>
            invalidateExamAndClientGroups(queryClient, examId),
    });
};
