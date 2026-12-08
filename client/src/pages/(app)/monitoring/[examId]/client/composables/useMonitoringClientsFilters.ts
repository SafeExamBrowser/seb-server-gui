import { computed, type Ref } from "vue";
import { useRoute } from "vue-router";

import type { TableFilters } from "@/components/widgets/entity-table/types.ts";
import type {
    FilterOption,
    FilterSectionDef,
} from "@/components/widgets/filters/filterTypes.ts";
import { parseFilterValues } from "@/components/widgets/filters/filterValues.ts";
import type { MonitoringOverview } from "@/models/monitoringOverview.ts";
import * as useMonitoringNavigation from "@/pages/(app)/monitoring/[examId]/composables/useMonitoringNavigation.ts";
import { MonitoringHeaderEnum } from "@/pages/(app)/monitoring/[examId]/types.ts";
import { translate } from "@/utils/generalUtils.ts";
import {
    CLIENT_STATE_DISPLAY_ORDER,
    getConnectionStatusColor,
    getConnectionStatusLabel,
} from "@/utils/monitoringUtils.ts";

const FILTER_KEYS = [
    MonitoringHeaderEnum.SHOW_CLIENT_GROUPS,
    MonitoringHeaderEnum.SHOW_STATES,
    MonitoringHeaderEnum.SHOW_NOTIFCATION,
    MonitoringHeaderEnum.SHOW_INDICATORS,
];

export function useMonitoringClientsFilters(
    overview: Readonly<Ref<MonitoringOverview | undefined>>,
) {
    const route = useRoute();

    const filterValues = computed<TableFilters>(() => {
        const values: TableFilters = {};
        for (const filterKey of FILTER_KEYS) {
            const queryValue = route.query[filterKey];
            values[filterKey] =
                typeof queryValue === "string" ? queryValue : undefined;
        }
        return values;
    });

    // the list's request headers: every client without a filter in the url
    const clientsFilter = computed(() => {
        if (
            Object.keys(route.query).length === 0 ||
            route.query[MonitoringHeaderEnum.SHOW_ALL]
        ) {
            return { "show-all": true };
        }
        return {
            "show-client-groups":
                filterValues.value[MonitoringHeaderEnum.SHOW_CLIENT_GROUPS],
            "show-states": filterValues.value[MonitoringHeaderEnum.SHOW_STATES],
            "show-notifications":
                filterValues.value[MonitoringHeaderEnum.SHOW_NOTIFCATION],
            "show-indicators":
                filterValues.value[MonitoringHeaderEnum.SHOW_INDICATORS],
        };
    });

    const filterSections = computed<FilterSectionDef[]>(() => [
        {
            key: MonitoringHeaderEnum.SHOW_CLIENT_GROUPS,
            title: translate("monitoringClients.info.groups"),
            options: buildClientGroupOptions(),
            multiple: true,
            testIdSuffix: "groups",
        },
        {
            key: MonitoringHeaderEnum.SHOW_STATES,
            title: translate("monitoringClients.info.clientStates"),
            options: buildClientStateOptions(),
            multiple: true,
            testIdSuffix: "states",
        },
        {
            key: MonitoringHeaderEnum.SHOW_NOTIFCATION,
            title: translate("monitoringClients.info.notifications"),
            options: buildNotificationOptions(),
            multiple: true,
            testIdSuffix: "notifications",
        },
        {
            key: MonitoringHeaderEnum.SHOW_INDICATORS,
            title: translate("monitoringClients.info.indicators"),
            options: buildIndicatorOptions(),
            multiple: true,
            testIdSuffix: "indicators",
        },
    ]);

    function buildClientGroupOptions(): FilterOption[] {
        const clientGroups = overview.value?.clientGroups ?? [];

        return clientGroups.map((clientGroup) => ({
            value: clientGroup.id.toString(),
            label: clientGroup.name ?? "",
        }));
    }

    function buildClientStateOptions(): FilterOption[] {
        const clientStates = overview.value?.clientStates;

        return CLIENT_STATE_DISPLAY_ORDER.map((state) => ({
            value: state,
            label: getConnectionStatusLabel(state),
            color: getConnectionStatusColor(state),
            count: clientStates?.[state] ?? 0,
        }));
    }

    function buildNotificationOptions(): FilterOption[] {
        const notifications = overview.value?.notifications ?? {};

        return Object.keys(notifications)
            .filter((notification) => notification !== "total")
            .map((notification) => ({
                value: notification,
                label: translate(notification),
            }));
    }

    function buildIndicatorOptions(): FilterOption[] {
        const indicators = overview.value?.indicators ?? {};

        return Object.keys(indicators).map((indicator) => ({
            value: indicator,
            label: translate(indicator),
        }));
    }

    // FiltersBar and the pill row both change exactly one option per update,
    // so the single toggled value can be derived by diffing and delegated to
    // the existing query param toggle in useMonitoringNavigation
    function applyFilterValues(next: TableFilters) {
        for (const filterKey of FILTER_KEYS) {
            const currentValues = parseFilterValues(
                filterValues.value[filterKey],
            );
            const nextValues = parseFilterValues(next[filterKey]);

            const toggledValue =
                nextValues.find((value) => !currentValues.includes(value)) ??
                currentValues.find((value) => !nextValues.includes(value));

            if (toggledValue !== undefined) {
                useMonitoringNavigation.applyFilter(
                    route.query,
                    filterKey,
                    toggledValue,
                );
                return;
            }
        }
    }

    function clearAllFilters() {
        useMonitoringNavigation.applyShowAllFilter();
    }

    return {
        clientsFilter,
        filterValues,
        filterSections,
        applyFilterValues,
        clearAllFilters,
    };
}
