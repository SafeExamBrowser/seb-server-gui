import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { releaseSebLock } from "@/services/seb-server/examService.ts";

import { invalidateAfterSebRestrictionWrite } from "./useSebRestrictionQuery.ts";

export const useReleaseSebLockMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (examId: number) => releaseSebLock(examId),
        onSettled: (_data, _error, examId) =>
            invalidateAfterSebRestrictionWrite(queryClient, examId),
    });
};
