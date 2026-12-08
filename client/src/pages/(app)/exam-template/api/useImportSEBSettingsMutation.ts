import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { removeSEBSettingsViews } from "@/components/widgets/sebSettings/api/sebSettingsViewCache.ts";
import type { SEBSettingsImportRequest } from "@/models/configurationNode.ts";
import { importSEBSettings } from "@/services/seb-server/configurationNodeService.ts";

export const useImportSEBSettingsMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (request: SEBSettingsImportRequest) =>
            importSEBSettings(request),
        // the import replaces the SEB settings of the configuration template
        onSettled: (_result, _error, { configurationNodeId }) =>
            removeSEBSettingsViews(queryClient, {
                isExam: false,
                containerId: configurationNodeId,
            }),
    });
};
