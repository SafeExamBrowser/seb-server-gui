import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getExamAdministrationsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { deleteExam } from "@/services/seb-server/examService.ts";

export const useDeleteExamMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (examId: number) => deleteExam(examId),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: getExamAdministrationsQueryKey({
                    client: heySebServerClient,
                }),
            });
        },
    });
};
