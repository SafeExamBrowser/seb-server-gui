import { useMutation, useQueryClient } from "@tanstack/vue-query";

import type { SEBSettingsContainer } from "@/models/sebSettings.ts";
import { publishSEBSettings } from "@/services/seb-server/sebSettingsService.ts";

import { invalidateSEBSettingsViews } from "./sebSettingsViewCache.ts";

export const usePublishSEBSettingsMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (container: SEBSettingsContainer) =>
            publishSEBSettings(container),
        onSettled: (_result, _error, container) =>
            invalidateSEBSettingsViews(queryClient, container),
    });
};
