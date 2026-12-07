import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { invalidateClientActionTargets } from "@/pages/(app)/monitoring/[examId]/api/useMonitoringClientsQuery.ts";
import { confirmNotification } from "@/services/seb-server/monitoringService.ts";

export const useConfirmNotificationMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: confirmNotification,
        onSettled: (_data, _error, { examId, connectionToken }) =>
            invalidateClientActionTargets(queryClient, {
                examId,
                connectionTokens: [connectionToken],
            }),
    });
};
