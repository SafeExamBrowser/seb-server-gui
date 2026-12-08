import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { applySebLock } from "@/services/seb-server/examService.ts";

import { invalidateAfterSebRestrictionWrite } from "./useSebRestrictionQuery.ts";

export const useApplySebLockMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (examId: number) => applySebLock(examId),
        onSettled: (_data, _error, examId) =>
            invalidateAfterSebRestrictionWrite(queryClient, examId),
    });
};
