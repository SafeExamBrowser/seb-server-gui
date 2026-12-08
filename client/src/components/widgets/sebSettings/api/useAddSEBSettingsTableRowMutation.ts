import { useMutation, useQueryClient } from "@tanstack/vue-query";

import type { SEBSettingsContainer } from "@/models/sebSettings.ts";
import { addSEBSettingsTableRow } from "@/services/seb-server/sebSettingsService.ts";

import {
    cacheAddedSEBSettingsTableRow,
    invalidateSEBSettingsViews,
} from "./sebSettingsViewCache.ts";

export const useAddSEBSettingsTableRowMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            container,
            name,
        }: {
            container: SEBSettingsContainer;
            name: string;
        }) => addSEBSettingsTableRow(container, name),
        onSuccess: (added, { container, name }) =>
            cacheAddedSEBSettingsTableRow(queryClient, container, name, added),
        onSettled: (_result, _error, { container }) =>
            invalidateSEBSettingsViews(queryClient, container),
    });
};
