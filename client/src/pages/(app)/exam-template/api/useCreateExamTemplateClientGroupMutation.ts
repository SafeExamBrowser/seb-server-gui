import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getExamTemplateByIdQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import type { ClientGroup } from "@/models/clientGroup.ts";
import { createExamTemplateClientGroup } from "@/services/seb-server/examTemplateClientGroupService.ts";

export const useCreateExamTemplateClientGroupMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            examTemplateId,
            group,
        }: {
            examTemplateId: number;
            group: ClientGroup;
        }) => createExamTemplateClientGroup(examTemplateId, group),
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
