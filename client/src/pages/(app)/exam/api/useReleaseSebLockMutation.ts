import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { examQueryKey } from "@/composables/useExamQuery.ts";
import { releaseSebLock } from "@/services/seb-server/examService.ts";

import { sebLockQueryKey } from "./useSebLockQuery.ts";

export const useReleaseSebLockMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (examId: number) => releaseSebLock(examId),
        // a failed release may have changed the lock too, so it reloads either way
        onSettled: (_data, _error, examId) =>
            Promise.all([
                queryClient.invalidateQueries({
                    queryKey: sebLockQueryKey(examId),
                }),
                queryClient.invalidateQueries({
                    queryKey: examQueryKey(examId),
                }),
            ]),
    });
};
