import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getExamAdministrationsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import type { ExamWithURLCreate } from "@/models/exam.ts";
import { createExamWithURL } from "@/services/seb-server/examService.ts";

export const useCreateExamWithURLMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (exam: ExamWithURLCreate) => createExamWithURL(exam),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: getExamAdministrationsQueryKey({
                    client: heySebServerClient,
                }),
            });
        },
    });
};
