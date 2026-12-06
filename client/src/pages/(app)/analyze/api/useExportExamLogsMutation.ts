import { useMutation } from "@tanstack/vue-query";

import { exportExamLogs } from "@/services/seb-server/monitoringService.ts";

// A mutation, not a query: the export is a user action, and the file doesn't belong in the cache.
export const useExportExamLogsMutation = () =>
    useMutation({
        mutationFn: exportExamLogs,
    });
