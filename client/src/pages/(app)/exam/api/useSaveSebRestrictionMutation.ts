import { useMutation, useQueryClient } from "@tanstack/vue-query";

import type { SebRestriction } from "@/models/sebRestriction.ts";
import { saveSebRestriction } from "@/services/seb-server/examService.ts";

import { invalidateAfterSebRestrictionWrite } from "./useSebRestrictionQuery.ts";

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
        onSettled: (_data, _error, { examId }) =>
            invalidateAfterSebRestrictionWrite(queryClient, examId),
    });
};
