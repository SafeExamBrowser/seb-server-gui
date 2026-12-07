import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { quitAllSebClients } from "@/services/seb-server/monitoringService.ts";

import { invalidateMonitoringClientsAndOverview } from "./useMonitoringClientsQuery.ts";

export const useQuitAllSebClientsMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (examId: number) => quitAllSebClients(examId),
        onSettled: (_data, _error, examId) =>
            invalidateMonitoringClientsAndOverview(queryClient, examId),
    });
};
