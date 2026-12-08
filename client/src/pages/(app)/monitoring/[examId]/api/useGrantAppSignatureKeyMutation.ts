import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { grantAppSignatureKey } from "@/services/seb-server/examService.ts";

import { invalidateAfterAppSignatureKeyGrantWrite } from "./useAppSignatureKeyGrantsQuery.ts";

export const useGrantAppSignatureKeyMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            examId,
            connectionId,
            tag,
        }: {
            examId: number;
            connectionId: number;
            tag: string;
        }) => grantAppSignatureKey(examId, connectionId, tag),
        onSettled: (_data, _error, { examId }) =>
            invalidateAfterAppSignatureKeyGrantWrite(queryClient, examId),
    });
};
