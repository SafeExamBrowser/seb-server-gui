import type { QueryClient } from "@tanstack/vue-query";

import {
    getExamSebSettingsQueryKey,
    getTemplateSebSettingsQueryKey,
} from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    SEB_SETTINGS_VIEW_TYPE,
    type SEBSettingsContainer,
    type SEBSettingsTableRow,
    type SEBSettingsView,
    type SEBSettingsViewType,
    type SEBSettingValue,
} from "@/models/sebSettings.ts";

// Reading the GENERAL view of a configuration template can publish its pending changes and give
// its values new ids (the backend repairs legacy template data on that read). So the views are
// read only when the SEB settings panel mounts, never while it edits: a change writes its result
// into the views the panel shows and marks them stale, and the next mount reads them again.

const VIEW_TYPES = Object.values(SEB_SETTINGS_VIEW_TYPE);

export const sebSettingsViewQueryKey = (
    container: SEBSettingsContainer,
    viewType: SEBSettingsViewType,
) => {
    const options = {
        client: heySebServerClient,
        path: { modelId: container.containerId },
        query: { viewType },
    };
    return container.isExam
        ? getExamSebSettingsQueryKey(options)
        : getTemplateSebSettingsQueryKey(options);
};

export const invalidateSEBSettingsViews = (
    queryClient: QueryClient,
    container: SEBSettingsContainer,
) =>
    Promise.all(
        VIEW_TYPES.map((viewType) =>
            queryClient.invalidateQueries({
                queryKey: sebSettingsViewQueryKey(container, viewType),
                refetchType: "none",
            }),
        ),
    );

// An import replaces the settings, so no view read before it may show again. The exam template
// wizard shows the panel during an import and mounts it again afterwards.
export const removeSEBSettingsViews = (
    queryClient: QueryClient,
    container: SEBSettingsContainer,
) => {
    VIEW_TYPES.forEach((viewType) => {
        queryClient.removeQueries({
            queryKey: sebSettingsViewQueryKey(container, viewType),
        });
    });
};

// a setting can show in several views (e.g. the browser view mode in four)
const updateSEBSettingsViews = (
    queryClient: QueryClient,
    container: SEBSettingsContainer,
    update: (view: SEBSettingsView) => SEBSettingsView,
) => {
    VIEW_TYPES.forEach((viewType) => {
        queryClient.setQueryData<SEBSettingsView>(
            sebSettingsViewQueryKey(container, viewType),
            (view) => view && update(view),
        );
    });
};

const withSavedValue = (
    values: Map<string, SEBSettingValue>,
    saved: SEBSettingValue,
) => {
    const updated = new Map(values);
    values.forEach((value, name) => {
        if (value.id === saved.id) {
            updated.set(name, saved);
        }
    });
    return updated;
};

const withTableRows = (
    tables: Map<string, SEBSettingsTableRow[]>,
    name: string,
    update: (rows: SEBSettingsTableRow[]) => SEBSettingsTableRow[],
) => {
    const rows = tables.get(name);
    if (!rows) {
        return tables;
    }
    return new Map(tables).set(name, update(rows));
};

// a single value or a table cell
export const cacheSavedSEBSettingValue = (
    queryClient: QueryClient,
    container: SEBSettingsContainer,
    saved: SEBSettingValue,
) =>
    updateSEBSettingsViews(queryClient, container, (view) => {
        const tableValues = new Map(view.tableValues);
        view.tableValues.forEach((rows, name) => {
            tableValues.set(
                name,
                rows.map((row) => ({
                    ...row,
                    rowValues: withSavedValue(row.rowValues, saved),
                })),
            );
        });
        return {
            ...view,
            singleValues: withSavedValue(view.singleValues, saved),
            tableValues,
        };
    });

export const cacheAddedSEBSettingsTableRow = (
    queryClient: QueryClient,
    container: SEBSettingsContainer,
    name: string,
    added: SEBSettingsTableRow,
) =>
    updateSEBSettingsViews(queryClient, container, (view) => ({
        ...view,
        tableValues: withTableRows(view.tableValues, name, (rows) => [
            ...rows,
            added,
        ]),
    }));

export const cacheSEBSettingsTableRows = (
    queryClient: QueryClient,
    container: SEBSettingsContainer,
    name: string,
    rows: SEBSettingsTableRow[],
) =>
    updateSEBSettingsViews(queryClient, container, (view) => ({
        ...view,
        tableValues: withTableRows(view.tableValues, name, () => rows),
    }));
