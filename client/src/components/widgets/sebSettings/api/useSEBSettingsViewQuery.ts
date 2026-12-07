import { useQuery } from "@tanstack/vue-query";

import type {
    SEBSettingsContainer,
    SEBSettingsViewType,
} from "@/models/sebSettings.ts";
import { getSEBSettingsView } from "@/services/seb-server/sebSettingsService.ts";

import { sebSettingsViewQueryKey } from "./sebSettingsViewCache.ts";

export const useSEBSettingsViewQuery = (
    container: SEBSettingsContainer,
    viewType: SEBSettingsViewType,
) =>
    useQuery({
        queryKey: sebSettingsViewQueryKey(container, viewType),
        queryFn: () => getSEBSettingsView(container, viewType),
        // read when the panel mounts and never while it edits (see sebSettingsViewCache.ts); the
        // inputs take their value once, when they mount, so every mount reads the view again and
        // a closed panel keeps no view a later change could write into
        refetchOnMount: "always",
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        gcTime: 0,
    });
