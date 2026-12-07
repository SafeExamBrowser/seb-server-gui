import { useMutation, useQueryClient } from "@tanstack/vue-query";

import type {
    SEBSettingsContainer,
    SEBSettingValue,
} from "@/models/sebSettings.ts";
import { saveSEBSettingValue } from "@/services/seb-server/sebSettingsService.ts";

import {
    cacheSavedSEBSettingValue,
    invalidateSEBSettingsViews,
} from "./sebSettingsViewCache.ts";

export const useSaveSEBSettingValueMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            container,
            value,
        }: {
            container: SEBSettingsContainer;
            value: SEBSettingValue;
        }) => saveSEBSettingValue(container, value),
        onSuccess: (saved, { container }) =>
            cacheSavedSEBSettingValue(queryClient, container, saved),
        onSettled: (_result, _error, { container }) =>
            invalidateSEBSettingsViews(queryClient, container),
    });
};
