import { useMutation, useQueryClient } from "@tanstack/vue-query";

import type { SEBSettingsContainer } from "@/models/sebSettings.ts";
import { undoSEBSettingsChanges } from "@/services/seb-server/sebSettingsService.ts";

import { invalidateSEBSettingsViews } from "./sebSettingsViewCache.ts";

export const useUndoSEBSettingsChangesMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (container: SEBSettingsContainer) =>
            undoSEBSettingsChanges(container),
        onSettled: (_result, _error, container) =>
            invalidateSEBSettingsViews(queryClient, container),
    });
};
