import { useMutation } from "@tanstack/vue-query";

import { exportSEBSettings } from "@/services/seb-server/configurationNodeService.ts";

// A mutation, not a query: the export is a user action the backend logs, and the file isn't kept.
export const useExportSEBSettingsMutation = () =>
    useMutation({
        mutationFn: (configurationNodeId: number) =>
            exportSEBSettings(configurationNodeId),
    });
