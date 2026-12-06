import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { examQueryKey } from "@/composables/useExamQuery.ts";
import type { SebRestriction } from "@/models/sebRestriction.ts";
import { saveSebRestriction } from "@/services/seb-server/examService.ts";

import { sebRestrictionQueryKey } from "./useSebRestrictionQuery.ts";

export const useSaveSebRestrictionMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            examId,
            sebRestriction,
        }: {
            examId: number;
            sebRestriction: SebRestriction;
        }) => saveSebRestriction(examId, sebRestriction),
        // the backend saves the keys before it applies them to the assessment tool, so a failed save
        // may have changed them too
        onSettled: (_data, _error, { examId }) =>
            Promise.all([
                queryClient.invalidateQueries({
                    queryKey: sebRestrictionQueryKey(examId),
                }),
                queryClient.invalidateQueries({
                    queryKey: examQueryKey(examId),
                }),
            ]),
    });
};
