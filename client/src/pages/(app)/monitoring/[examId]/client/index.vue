<template>
    <BasicPage
        v-if="isDataLoaded && indicators"
        :title="exam?.quizName ?? ''"
        :bread-crumb="breadCrumb"
        :panel-left-collapsed="!filtersOpen"
        :data-test-id="dataTestId"
    >
        <template #PanelLeft>
            <MonitoringClientsFilterPanel
                :exam-id="examId"
                :overview="overview"
                @update-page-info="updateAll"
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
                <span class="text-title-medium font-weight-bold text-primary">
                    {{ tableRef?.displayedCount ?? 0 }}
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
            <MonitoringClientsTable
                ref="tableRef"
                :exam-id="examId"
                :indicators="indicators"
            />
        </template>
    </BasicPage>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, onBeforeUnmount, ref } from "vue";
import { useRoute } from "vue-router";
import { VIcon, VSheet } from "vuetify/components";

import BasicPage from "@/components/layout/pages/BasicPage.vue";
import type { BreadCrumbItem } from "@/components/widgets/breadCrumb/types.ts";
import type { TableFilters } from "@/components/widgets/entity-table/types.ts";
import FilterControlsRow from "@/components/widgets/filters/FilterControlsRow.vue";
import { useListFilterPanel } from "@/components/widgets/filters/useListFilterPanel.ts";
import { useExamQuery } from "@/composables/useExamQuery.ts";
import { useExamIndicatorsQuery } from "@/pages/(app)/monitoring/[examId]/api/useExamIndicatorsQuery.ts";
import {
    CLIENTS_PAGE_OVERVIEW_REFRESH_INTERVAL,
    useMonitoringOverviewQuery,
} from "@/pages/(app)/monitoring/[examId]/api/useMonitoringOverviewQuery.ts";
import { typedTo } from "@/router/typedTo.ts";
import { useMonitoringStore } from "@/stores/seb-server/monitoringStore.ts";
import { translate } from "@/utils/generalUtils.ts";

import MonitoringClientsFilterPanel from "./components/MonitoringClientsFilterPanel.vue";
import MonitoringClientsTable from "./components/MonitoringClientsTable.vue";
import { useMonitoringClientsFilters } from "./composables/useMonitoringClientsFilters.ts";
import * as useMonitoringData from "./composables/useMonitoringData.ts";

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

// data load
const isDataLoaded = ref<boolean>(false);

const tableRef = ref<InstanceType<typeof MonitoringClientsTable>>();

const { data: exam } = useExamQuery(computed(() => Number(examId)));
const { data: indicators } = useExamIndicatorsQuery(Number(examId));
const { data: overview, refetch: refetchOverview } = useMonitoringOverviewQuery(
    Number(examId),
    {
        refetchInterval: CLIENTS_PAGE_OVERVIEW_REFRESH_INTERVAL,
    },
);

onBeforeMount(async () => {
    await useMonitoringData.getClientGroups(examId);

    isDataLoaded.value = true;
});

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
const { filterSections, filterValues, applyFilterValues, clearAllFilters } =
    useMonitoringClientsFilters(overview);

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

function handleSetFilters(next: TableFilters) {
    applyFilterValues(next);
    updateAll();
}

function handleClearSearchPill() {
    monitoringStore.searchName = null;
    updateAll();
}

function handleClearAll() {
    monitoringStore.searchName = null;
    clearAllFilters();
    updateAll();
}

async function updateAll() {
    void refetchOverview();
    tableRef.value?.updatePage();
}
</script>
