import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { invalidateClientActionTargets } from "@/pages/(app)/monitoring/[examId]/api/useMonitoringClientsQuery.ts";
import { disableConnections } from "@/services/seb-server/monitoringService.ts";

export const useDisableConnectionsMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: disableConnections,
        onSettled: (_data, _error, target) =>
            invalidateClientActionTargets(queryClient, target),
    });
};
