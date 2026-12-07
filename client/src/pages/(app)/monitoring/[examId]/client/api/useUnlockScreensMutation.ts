import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { invalidateMonitoringClientsAndOverview } from "@/pages/(app)/monitoring/[examId]/api/useMonitoringClientsQuery.ts";
import { unlockScreens } from "@/services/seb-server/monitoringService.ts";

export const useUnlockScreensMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: unlockScreens,
        onSettled: (_data, _error, { examId }) =>
            invalidateMonitoringClientsAndOverview(queryClient, examId),
    });
};
