import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getExamAdministrationsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import type { ExamCreate } from "@/models/exam.ts";
import { createExam } from "@/services/seb-server/examService.ts";

export const useCreateExamMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (exam: ExamCreate) => createExam(exam),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: getExamAdministrationsQueryKey({
                    client: heySebServerClient,
                }),
            });
        },
    });
};
