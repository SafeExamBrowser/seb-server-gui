import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getExamAdministrationsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { examQueryKey } from "@/composables/useExamQuery.ts";
import type { Exam } from "@/models/exam.ts";
import { editExam } from "@/services/seb-server/examService.ts";

export const useEditExamMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (exam: Exam) => editExam(exam),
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
