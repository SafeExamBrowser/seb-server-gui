<template>
    <BasicPage
        :title="$t('titles.scheduled-deletion')"
        :bread-crumb="[{ label: $t('titles.scheduled-deletion') }]"
        :data-test-id="dataTestId"
        :panel-left-collapsed="!filtersOpen"
    >
        <template #ActionButton>
            <AddButton
                :route="{ name: '/(app)/scheduled-deletion/create/' }"
                :label="$t('scheduledDelete.actions.add')"
                icon="mdi-plus"
                :data-test-id="dataTestId"
                :disabled="hasPending()"
                :tooltip="
                    hasPending()
                        ? 'scheduledDelete.actions.disabled.tooltip'
                        : undefined
                "
            />
        </template>

        <template #PanelLeft>
            <SearchBar
                v-model="list.searchInputValue"
                search-text="scheduledDelete.info.nameSearchPlaceholder"
                :enable-text-search="false"
                :filter-sections="list.filterSections"
                :filter-values="list.selectedFilters"
                :data-test-id="dataTestId"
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
                    item-key="id"
                    @update:options="list.loadItems"
                >
                    <template #cell-sdName="{ item }">
                        <v-chip
                            size="small"
                            variant="tonal"
                            :color="
                                scheduledDeleteStatusColor[
                                    item.state as ScheduledDeleteStatusEnum
                                ]
                            "
                        >
                            {{ getName(item) }}
                        </v-chip>
                    </template>
                    <template #cell-state="{ value, formattedValue }">
                        <EnumChip
                            :label="formattedValue"
                            :color="
                                scheduledDeleteStatusColor[
                                    value as ScheduledDeleteStatusEnum
                                ]
                            "
                        />
                    </template>
                </EntityTable>
            </LoadingFallbackComponent>
        </template>
    </BasicPage>

    <DeleteConfirmDialog
        v-model="deleteFlow.dialogOpen"
        :title="$t('scheduledDelete.list.deleteDialog.title')"
        :text="$t('scheduledDelete.list.deleteDialog.text')"
        :confirm-label="$t('scheduledDelete.list.deleteDialog.action')"
        :detail-text="deleteFlow.detailText"
        @confirm="deleteFlow.confirm"
    />
</template>

<script setup lang="ts">
import { VChip } from "vuetify/components";

import BasicPage from "@/components/layout/pages/BasicPage.vue";
import AddButton from "@/components/widgets/AddButton.vue";
import DeleteConfirmDialog from "@/components/widgets/confirmDialog/DeleteConfirmDialog.vue";
import EntityTable from "@/components/widgets/entity-table/EntityTable.vue";
import { TableItem } from "@/components/widgets/entity-table/types.ts";
import EnumChip from "@/components/widgets/EnumChip.vue";
import FilterControlsRow from "@/components/widgets/filters/FilterControlsRow.vue";
import { useListFilterPanel } from "@/components/widgets/filters/useListFilterPanel.ts";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import SearchBar from "@/components/widgets/searches/SearchBar.vue";
import { isKnownEnumValue } from "@/models/codecs.ts";
import {
    SCHEDULED_DELETE_STATES,
    scheduledDeleteStatusColor,
    ScheduledDeleteStatusEnum,
} from "@/models/scheduledDeletion.ts";
import { formatTimestampToDate } from "@/utils/timeUtils.ts";

import { useScheduledDeletionOverview } from "./composables/useScheduledDeletionOverview.ts";

definePage({
    meta: {
        titleKey: "titles.scheduled-deletion",
        pageTestId: "scheduled-deletion-page",
        requiredComponent: "SCHEDULED_DELETIONS",
    },
});

const dataTestId = "scheduled-deletions";

const { list, deleteFlow } = useScheduledDeletionOverview();

const { filtersOpen, activePills, onRemovePill } = useListFilterPanel({
    filterSections: () => list.filterSections,
    selectedFilters: () => list.selectedFilters,
    setFilters: list.setFilters,
    date: { value: () => list.dateValue, clear: () => list.setDate(null) },
});

function getName(item: TableItem): string {
    if (item.state == ScheduledDeleteStatusEnum.PENDING) {
        return `Scheduled Deletion ${formatTimestampToDate(Number(String(item.scheduleTime)))}`;
    }

    return `Report ${formatTimestampToDate(Number(String(item.scheduleTime)))}`;
}

// a state this GUI doesn't know may be a pending one, so it blocks a new deletion too
function hasPending(): boolean {
    if (!list) {
        return false;
    }

    return list.items.some(
        (item) =>
            item.state == ScheduledDeleteStatusEnum.PENDING ||
            typeof item.state !== "string" ||
            !isKnownEnumValue(SCHEDULED_DELETE_STATES, item.state),
    );
}
</script>
