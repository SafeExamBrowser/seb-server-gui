<template>
    <BasicPage
        :title="$t('titles.connectionConfigurations')"
        :bread-crumb="[{ label: $t('titles.connectionConfigurations') }]"
        :data-test-id="dataTestId"
        :panel-left-collapsed="!filtersOpen"
    >
        <template #SubNav>
            <SettingsNavigation />
        </template>

        <template #ActionButton>
            <AddButton
                :route="{ name: '/(app)/connection-configuration/create/' }"
                :data-test-id="dataTestId"
            />
        </template>

        <template #PanelLeft>
            <SearchBar
                v-model="list.searchInputValue"
                :applied-search="list.searchField"
                search-text="connectionConfigurations.list.filters.searchField"
                :filter-sections="list.filterSections"
                :filter-values="list.selectedFilters"
                :data-test-id="dataTestId"
                @search="list.onSearch"
                @clear="list.onClearSearch"
                @update:filter-values="list.setFilters"
                @clear-filters="list.clearAll"
            />
        </template>

        <template #PanelMain>
            <FilterControlsRow
                :open="filtersOpen"
                :pills="activePills"
                :data-test-id="dataTestId"
                @toggle="filtersOpen = !filtersOpen"
                @remove="onRemovePill"
                @clear-all="list.clearAll"
            />
            <LoadingFallbackComponent :loading="false" :errors="list.errors">
                <EntityTable
                    class="px-2 pt-2"
                    :headers="list.headers"
                    :items="list.items"
                    :page-count="list.pageCount"
                    :skipped-rows="list.skippedRows"
                    :items-per-page="list.options.itemsPerPage"
                    :options="list.options"
                    :loading="list.loading"
                    :detail-route="list.detailRoute"
                    :cell-formatters="list.cellFormatters"
                    :actions="list.actions"
                    :data-test-id="dataTestId"
                    :item-key="connectionConfigurationListConfig.itemKey"
                    @update:options="list.loadItems"
                >
                    <template #cell-active="{ item, rowTestId }">
                        <ActiveStatusChip
                            :active="!!item.active"
                            :data-test-id="`${rowTestId}-status-chip`"
                            @click="statusFlow.openDialog(item)"
                        />
                    </template>
                </EntityTable>
            </LoadingFallbackComponent>
        </template>
    </BasicPage>

    <DeleteConfirmDialog
        v-model="deleteFlow.dialogOpen"
        :title="$t('connectionConfigurations.list.deleteDialog.title')"
        :text="$t('connectionConfigurations.list.deleteDialog.text')"
        :confirm-label="$t('connectionConfigurations.list.deleteDialog.action')"
        :detail-text="deleteFlow.detailText"
        :data-test-id="dataTestId"
        @confirm="deleteFlow.confirm"
    />

    <StatusConfirmDialog
        v-model="statusFlow.dialogOpen"
        :active="!!statusFlow.target?.active"
        :activate="{
            title: $t(
                'connectionConfigurations.list.statusDialog.activateTitle',
            ),
            text: $t('connectionConfigurations.list.statusDialog.activateText'),
            action: $t(
                'connectionConfigurations.list.statusDialog.activateAction',
            ),
        }"
        :deactivate="{
            title: $t(
                'connectionConfigurations.list.statusDialog.deactivateTitle',
            ),
            text: $t(
                'connectionConfigurations.list.statusDialog.deactivateText',
            ),
            action: $t(
                'connectionConfigurations.list.statusDialog.deactivateAction',
            ),
        }"
        :data-test-id="dataTestId"
        @confirm="statusFlow.confirm"
    />
</template>

<script setup lang="ts">
import BasicPage from "@/components/layout/pages/BasicPage.vue";
import ActiveStatusChip from "@/components/widgets/ActiveStatusChip.vue";
import AddButton from "@/components/widgets/AddButton.vue";
import DeleteConfirmDialog from "@/components/widgets/confirmDialog/DeleteConfirmDialog.vue";
import StatusConfirmDialog from "@/components/widgets/confirmDialog/StatusConfirmDialog.vue";
import EntityTable from "@/components/widgets/entity-table/EntityTable.vue";
import FilterControlsRow from "@/components/widgets/filters/FilterControlsRow.vue";
import { useListFilterPanel } from "@/components/widgets/filters/useListFilterPanel.ts";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import SettingsNavigation from "@/components/widgets/navigation/SettingsNavigation.vue";
import SearchBar from "@/components/widgets/searches/SearchBar.vue";

import { useConnectionConfigurationsOverview } from "./composables/useConnectionConfigurationsOverview.ts";
import { connectionConfigurationListConfig } from "./connectionConfigurationListConfig.ts";

definePage({
    meta: {
        titleKey: "titles.connectionConfigurations",
        pageTestId: "connection-configurations-page",
        isPageBlue: true,
        das: true,
        requiredComponent: "CONNECTION_CONFIGURATIONS",
    },
});

const dataTestId = connectionConfigurationListConfig.testIdBase;

const { list, deleteFlow, statusFlow } = useConnectionConfigurationsOverview();

const { filtersOpen, activePills, onRemovePill } = useListFilterPanel({
    search: { applied: () => list.searchField, clear: list.onClearSearch },
    filterSections: () => list.filterSections,
    selectedFilters: () => list.selectedFilters,
    setFilters: list.setFilters,
});
</script>
