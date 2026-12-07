import { useMutation, useQueryClient } from "@tanstack/vue-query";

import type { SEBSettingsContainer } from "@/models/sebSettings.ts";
import { deleteSEBSettingsTableRow } from "@/services/seb-server/sebSettingsService.ts";

import {
    cacheSEBSettingsTableRows,
    invalidateSEBSettingsViews,
} from "./sebSettingsViewCache.ts";

export const useDeleteSEBSettingsTableRowMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            container,
            name,
            listIndex,
        }: {
            container: SEBSettingsContainer;
            name: string;
            listIndex: number;
        }) => deleteSEBSettingsTableRow(container, name, listIndex),
        onSuccess: (rowsLeft, { container, name }) =>
            cacheSEBSettingsTableRows(queryClient, container, name, rowsLeft),
        onSettled: (_result, _error, { container }) =>
            invalidateSEBSettingsViews(queryClient, container),
    });
};
