import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { examQueryKey } from "@/composables/useExamQuery.ts";
import { activateScreenProctoring } from "@/services/seb-server/examService.ts";

export const useActivateScreenProctoringMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ examId, enable }: { examId: number; enable: boolean }) =>
            activateScreenProctoring(examId, enable),
        // the activation also changes the exam's screen proctoring groups, so reload the exam
        onSuccess: (_exam, { examId }) =>
            queryClient.invalidateQueries({ queryKey: examQueryKey(examId) }),
    });
};
