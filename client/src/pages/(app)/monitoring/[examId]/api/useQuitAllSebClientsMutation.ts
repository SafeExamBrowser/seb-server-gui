import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { quitAllSebClients } from "@/services/seb-server/monitoringService.ts";

import { monitoringOverviewQueryKey } from "./useMonitoringOverviewQuery.ts";

export const useQuitAllSebClientsMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (examId: number) => quitAllSebClients(examId),
        onSettled: (_data, _error, examId) =>
            queryClient.invalidateQueries({
                queryKey: monitoringOverviewQueryKey(examId),
            }),
    });
};
