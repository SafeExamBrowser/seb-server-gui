<template>
    <LoadingFallbackComponent :loading="pageLoading" :errors="pageErrors">
        <BasicPage
            v-if="indicators && clientGroupsPage"
            :title="exam?.quizName ?? ''"
            :bread-crumb="breadCrumb"
            :panel-left-collapsed="!filtersOpen"
            :data-test-id="dataTestId"
        >
            <template #PanelLeft>
                <MonitoringClientsFilterPanel
                    :exam-id="examId"
                    :overview="overview"
                    :displayed-clients="displayedClients"
                    @update-page-info="handleUpdatePageInfo"
                />
            </template>

            <template #ActionButton>
                <v-sheet
                    border
                    color="surface"
                    rounded="lg"
                    class="d-inline-flex align-center ga-2 px-4 py-2"
                >
                    <v-icon color="primary" size="18">
                        mdi-account-multiple-outline
                    </v-icon>
                    <span
                        class="text-title-medium font-weight-bold text-primary"
                    >
                        {{ displayedClients.length }}
                    </span>
                    <span class="text-body-medium font-weight-bold">
                        {{ $t("monitoringClients.main.displayed") }}
                    </span>
                    <template v-if="selectedCount > 0">
                        <span class="text-medium-emphasis">·</span>
                        <span class="text-title-medium font-weight-bold">
                            {{ selectedCount }}
                        </span>
                        <span class="text-body-medium font-weight-bold">
                            {{ $t("monitoringClients.main.selected") }}
                        </span>
                    </template>
                </v-sheet>
            </template>

            <template #PanelMain>
                <FilterControlsRow
                    :open="filtersOpen"
                    :pills="activePills"
                    :data-test-id="dataTestId"
                    @toggle="handleToggleFilters"
                    @remove="onRemovePill"
                    @clear-all="handleClearAll"
                />
                <SkippedRowsNotice
                    :skipped-rows="monitoringClients?.skipped ?? []"
                    :data-test-id="dataTestId"
                />
                <LoadingFallbackComponent
                    :loading="false"
                    :errors="monitoringClientsErrors"
                >
                    <MonitoringClientsTable
                        :exam-id="examId"
                        :displayed-clients="displayedClients"
                        :client-groups="clientGroupsPage.content ?? []"
                        :indicators="indicators"
                        :loading="monitoringClientsPending"
                    />
                </LoadingFallbackComponent>
            </template>
        </BasicPage>
    </LoadingFallbackComponent>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";
import { VIcon, VSheet } from "vuetify/components";

import BasicPage from "@/components/layout/pages/BasicPage.vue";
import type { BreadCrumbItem } from "@/components/widgets/breadCrumb/types.ts";
import SkippedRowsNotice from "@/components/widgets/entity-table/components/SkippedRowsNotice.vue";
import type { TableFilters } from "@/components/widgets/entity-table/types.ts";
import FilterControlsRow from "@/components/widgets/filters/FilterControlsRow.vue";
import { useListFilterPanel } from "@/components/widgets/filters/useListFilterPanel.ts";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import { useExamClientGroupsQuery } from "@/composables/useExamClientGroupsQuery.ts";
import { useExamQuery } from "@/composables/useExamQuery.ts";
import { useExamIndicatorsQuery } from "@/pages/(app)/monitoring/[examId]/api/useExamIndicatorsQuery.ts";
import { useMonitoringClientsQuery } from "@/pages/(app)/monitoring/[examId]/api/useMonitoringClientsQuery.ts";
import {
    CLIENTS_PAGE_OVERVIEW_REFRESH_INTERVAL,
    useMonitoringOverviewQuery,
} from "@/pages/(app)/monitoring/[examId]/api/useMonitoringOverviewQuery.ts";
import { typedTo } from "@/router/typedTo.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { useMonitoringStore } from "@/stores/seb-server/monitoringStore.ts";
import { translate } from "@/utils/generalUtils.ts";

import MonitoringClientsFilterPanel from "./components/MonitoringClientsFilterPanel.vue";
import MonitoringClientsTable from "./components/MonitoringClientsTable.vue";
import { useMonitoringClientsFilters } from "./composables/useMonitoringClientsFilters.ts";

definePage({
    meta: {
        titleKey: "titles.monitoring",
        pageTestId: "monitoring-detail-clients-page",
        requiredComponent: "MONITORING_CLIENTS",
    },
});

const dataTestId = "monitoring-clients";

// exam
const examId = useRoute().params.examId;

// stores
const monitoringStore = useMonitoringStore();

const { data: exam, error: examError } = useExamQuery(
    computed(() => Number(examId)),
);
const {
    data: indicators,
    isPending: indicatorsPending,
    error: indicatorsError,
} = useExamIndicatorsQuery(Number(examId));
// a lookup: a group the GUI can't read has no chip (the read reports it)
const {
    data: clientGroupsPage,
    isPending: clientGroupsPending,
    error: clientGroupsError,
} = useExamClientGroupsQuery(Number(examId));
const {
    data: overview,
    error: overviewError,
    refetch: refetchOverview,
} = useMonitoringOverviewQuery(Number(examId), {
    refetchInterval: CLIENTS_PAGE_OVERVIEW_REFRESH_INTERVAL,
});

const pageLoading = computed(
    () => indicatorsPending.value || clientGroupsPending.value,
);
// a failed refresh keeps what the page shows
const pageErrors = computed(() =>
    [
        indicators.value ? undefined : indicatorsError.value,
        clientGroupsPage.value ? undefined : clientGroupsError.value,
        exam.value ? undefined : examError.value,
        overview.value ? undefined : overviewError.value,
    ]
        .map(toAppErrorOrUndefined)
        .filter((error) => error !== undefined),
);

onBeforeUnmount(() => {
    monitoringStore.clearClientValues();
});

const breadCrumb = computed<BreadCrumbItem[]>(() => {
    const items: BreadCrumbItem[] = [
        {
            label: translate("titles.monitoring"),
            link: typedTo({ name: "/(app)/monitoring/" }),
        },
    ];

    if (exam.value !== undefined) {
        items.push({
            label: exam.value.quizName ?? "",
            link: typedTo({
                name: "/(app)/monitoring/[examId]/",
                params: {
                    examId: exam.value.id.toString(),
                },
            }),
        });
    }

    items.push({ label: translate("titles.clientList") });
    return items;
});

const selectedCount = computed(
    () => monitoringStore.selectedMonitoringIds.length,
);

// filters
const {
    clientsFilter,
    filterSections,
    filterValues,
    applyFilterValues,
    clearAllFilters,
} = useMonitoringClientsFilters(overview);

// clients
const {
    data: monitoringClients,
    isPending: monitoringClientsPending,
    error: monitoringClientsError,
} = useMonitoringClientsQuery(Number(examId), clientsFilter);

const monitoringClientsErrors = computed(() =>
    [monitoringClients.value ? undefined : monitoringClientsError.value]
        .map(toAppErrorOrUndefined)
        .filter((error) => error !== undefined),
);

const displayedClients = computed(() => {
    const clients = monitoringClients.value?.clients ?? [];
    const searchName = monitoringStore.searchName?.toLowerCase();
    if (searchName === undefined) {
        return clients;
    }
    return clients.filter((client) =>
        (client.sessionName ?? "").toLowerCase().includes(searchName),
    );
});

const { filtersOpen, activePills, onRemovePill } = useListFilterPanel({
    search: {
        applied: () => monitoringStore.searchName ?? undefined,
        clear: handleClearSearchPill,
    },
    filterSections: () => filterSections.value,
    selectedFilters: () => filterValues.value,
    setFilters: handleSetFilters,
});

function handleToggleFilters() {
    filtersOpen.value = !filtersOpen.value;
}

// A filter or search change refreshes the overview. The list follows the filters in the url by
// itself.
function handleSetFilters(next: TableFilters) {
    applyFilterValues(next);
    void refetchOverview();
}

function handleClearSearchPill() {
    monitoringStore.searchName = null;
    void refetchOverview();
}

function handleClearAll() {
    monitoringStore.searchName = null;
    clearAllFilters();
    void refetchOverview();
}

function handleUpdatePageInfo() {
    void refetchOverview();
}
</script>
