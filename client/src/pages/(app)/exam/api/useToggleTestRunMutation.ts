import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getExamAdministrationsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { setExamDetail } from "@/composables/useExamDetailQuery.ts";
import { toggleTestRun } from "@/services/seb-server/examService.ts";

export const useToggleTestRunMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (examId: number) => toggleTestRun(examId),
        onSuccess: (read, examId) => {
            void queryClient.invalidateQueries({
                queryKey: getExamAdministrationsQueryKey({
                    client: heySebServerClient,
                }),
            });
            setExamDetail(queryClient, examId, read);
        },
    });
};
