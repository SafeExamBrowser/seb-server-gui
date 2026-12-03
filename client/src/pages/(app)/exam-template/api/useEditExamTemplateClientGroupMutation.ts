import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getExamTemplateByIdQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import { editExamTemplateClientGroup } from "@/services/seb-server/examTemplateClientGroupService.ts";

export const useEditExamTemplateClientGroupMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            examTemplateId,
            group,
        }: {
            examTemplateId: number;
            group: ClientGroupExisting;
        }) => editExamTemplateClientGroup(examTemplateId, group),
        // the groups are embedded in the exam template, and changing one also changes its
        // screen proctoring group selection
        onSuccess: (_group, { examTemplateId }) =>
            queryClient.invalidateQueries({
                queryKey: getExamTemplateByIdQueryKey({
                    client: heySebServerClient,
                    path: { modelId: String(examTemplateId) },
                }),
            }),
    });
};
