import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getLmsSetupsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import type { AssessmentToolPage } from "@/models/assessmentTool.ts";
import { deleteAssessmentTool } from "@/services/seb-server/assessmentToolService.ts";

const listKey = () => getLmsSetupsQueryKey({ client: heySebServerClient });

export const useDeleteAssessmentToolMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (modelId: string) => deleteAssessmentTool(modelId),
        onSuccess: (_data, modelId) => {
            queryClient.setQueriesData<AssessmentToolPage>(
                { queryKey: listKey() },
                (page) =>
                    page
                        ? {
                              ...page,
                              content: page.content?.filter(
                                  (tool) => String(tool.id) !== modelId,
                              ),
                          }
                        : page,
            );
            void queryClient.invalidateQueries({ queryKey: listKey() });
        },
    });
};
