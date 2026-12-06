import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { invalidateAfterClientGroupWrite } from "@/composables/useExamClientGroupsQuery.ts";
import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import { editExamClientGroup } from "@/services/seb-server/examClientGroupService.ts";

export const useEditExamClientGroupMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            examId,
            group,
        }: {
            examId: number;
            group: ClientGroupExisting;
        }) => editExamClientGroup(examId, group),
        onSuccess: (_group, { examId }) =>
            invalidateAfterClientGroupWrite(queryClient, examId),
    });
};
