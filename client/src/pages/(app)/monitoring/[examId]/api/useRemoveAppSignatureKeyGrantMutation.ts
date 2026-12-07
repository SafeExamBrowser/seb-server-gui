import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { removeAppSignatureKeyGrant } from "@/services/seb-server/examService.ts";

import { invalidateAfterAppSignatureKeyGrantWrite } from "./useAppSignatureKeyGrantsQuery.ts";

export const useRemoveAppSignatureKeyGrantMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            examId,
            grantId,
        }: {
            examId: number;
            grantId: number;
        }) => removeAppSignatureKeyGrant(examId, grantId),
        onSettled: (_data, _error, { examId }) =>
            invalidateAfterAppSignatureKeyGrantWrite(queryClient, examId),
    });
};
