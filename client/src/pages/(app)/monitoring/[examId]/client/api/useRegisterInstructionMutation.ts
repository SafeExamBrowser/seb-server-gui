import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { invalidateMonitoringClientsAndOverview } from "@/pages/(app)/monitoring/[examId]/api/useMonitoringClientsQuery.ts";
import { registerInstruction } from "@/services/seb-server/monitoringService.ts";

export const useRegisterInstructionMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: registerInstruction,
        onSettled: (_data, _error, { examId }) =>
            invalidateMonitoringClientsAndOverview(queryClient, examId),
    });
};
