import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getExamAdministrationsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { examQueryKey } from "@/composables/useExamQuery.ts";
import { archiveExam } from "@/services/seb-server/examService.ts";

export const useArchiveExamMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (examId: number) => archiveExam(examId),
        onSuccess: (exam) => {
            void queryClient.invalidateQueries({
                queryKey: getExamAdministrationsQueryKey({
                    client: heySebServerClient,
                }),
            });
            queryClient.setQueryData(examQueryKey(exam.id), exam);
        },
    });
};
