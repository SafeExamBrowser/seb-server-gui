import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getExamTemplateByIdQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { deleteExamTemplateClientGroup } from "@/services/seb-server/examTemplateClientGroupService.ts";

export const useDeleteExamTemplateClientGroupMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            examTemplateId,
            clientGroupId,
        }: {
            examTemplateId: number;
            clientGroupId: number;
        }) => deleteExamTemplateClientGroup(examTemplateId, clientGroupId),
        // the groups are embedded in the exam template, and deleting one also changes its
        // screen proctoring group selection
        onSuccess: (_result, { examTemplateId }) =>
            queryClient.invalidateQueries({
                queryKey: getExamTemplateByIdQueryKey({
                    client: heySebServerClient,
                    path: { modelId: String(examTemplateId) },
                }),
            }),
    });
};
