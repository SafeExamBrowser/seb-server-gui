<template>
    <div>
        <!-- Filters & Search Row -->
        <div class="d-flex flex-wrap align-center ga-4 mb-4">
            <v-tabs
                v-model="logType"
                color="primary"
                density="comfortable"
                class="flex-grow-1"
            >
                <v-tab value="all">
                    {{
                        $t(
                            "monitoringDetails.logContainer.sortingAndFilter.all",
                        )
                    }}
                </v-tab>
                <v-tab :value="CLIENT_LOG_TYPE.INFO_LOG">
                    {{
                        $t(
                            "monitoringDetails.logContainer.sortingAndFilter.info",
                        )
                    }}
                </v-tab>
                <v-tab :value="CLIENT_LOG_TYPE.WARN_LOG">
                    {{
                        $t(
                            "monitoringDetails.logContainer.sortingAndFilter.warning",
                        )
                    }}
                </v-tab>
                <v-tab :value="CLIENT_LOG_TYPE.ERROR_LOG">
                    {{
                        $t(
                            "monitoringDetails.logContainer.sortingAndFilter.error",
                        )
                    }}
                </v-tab>
            </v-tabs>

            <div class="d-flex align-center ga-2">
                <v-text-field
                    v-model="searchInput"
                    append-inner-icon="mdi-magnify"
                    density="compact"
                    hide-details
                    :placeholder="
                        $t(
                            'monitoringDetails.logContainer.sortingAndFilter.searchForLogs',
                        )
                    "
                    single-line
                    style="min-width: 220px"
                    type="text"
                    variant="outlined"
                    @keydown.enter="handleSearch"
                    @keydown.esc="handleClearSearch"
                />
                <v-btn
                    color="black"
                    rounded="sm"
                    variant="outlined"
                    @click="handleClearSearch"
                >
                    {{ $t("general.cancelButton") }}
                </v-btn>
                <v-btn
                    color="primary"
                    rounded="sm"
                    variant="flat"
                    @click="handleSearch"
                >
                    {{ $t("general.searchButton") }}
                </v-btn>
            </div>
        </div>

        <!-- Data Table of Log Entries -->
        <LoadingFallbackComponent :loading="false" :errors="logsErrors">
            <EntityTable
                class="px-2 pt-2"
                :headers="clientLogsTableHeaders"
                :items="clientLogs?.content ?? []"
                :page-count="clientLogs?.number_of_pages ?? 0"
                :items-per-page="options.itemsPerPage"
                :options="options"
                :loading="isFetching"
                :skipped-rows="clientLogs?.skipped ?? []"
                :cell-formatters="cellFormatters"
                data-test-id="monitoring-client-logs"
                item-key="id"
                @update:options="handleUpdateOptions"
            >
                <!-- Custom cell for Event Type (icon + text) -->
                <template #cell-type="{ value, formattedValue }">
                    <div class="d-flex align-center">
                        <v-icon
                            class="mr-2"
                            :color="logTypeIconOf(value).color"
                            :icon="logTypeIconOf(value).icon"
                        />
                        {{ formattedValue }}
                    </div>
                </template>
            </EntityTable>
        </LoadingFallbackComponent>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { VBtn, VIcon, VTab, VTabs, VTextField } from "vuetify/components";

import type { GetExtendedPageData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import EntityTable from "@/components/widgets/entity-table/EntityTable.vue";
import type {
    CellFormatter,
    TableHeader,
} from "@/components/widgets/entity-table/types.ts";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import {
    CLIENT_EVENT_TYPE_VALUES,
    CLIENT_LOG_TYPE,
    CLIENT_LOG_TYPE_VALUES,
    type ClientLogType,
} from "@/models/clientEvent.ts";
import { isKnownEnumValue } from "@/models/codecs.ts";
import type { ServerTablePaging } from "@/models/types.ts";
import { useClientLogsQuery } from "@/pages/(app)/monitoring/[examId]/client/[connectionToken]/api/useClientLogsQuery.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import { translate } from "@/utils/generalUtils.ts";
import { toServerPageQuery } from "@/utils/table/tableUtils.ts";

const props = defineProps<{
    connectionId: number;
}>();

// Default sort configuration: newest first
const options = ref<ServerTablePaging>({
    page: 1,
    itemsPerPage: 10,
    sortBy: [{ key: "serverTime", order: "desc" }],
});

const searchInput = ref("");
const appliedSearch = ref("");
const logType = ref<ClientLogType | "all">("all");

const clientLogsQuery = computed<GetExtendedPageData["query"]>(() => ({
    ...toServerPageQuery(options.value),
    clientConnectionId: props.connectionId,
    type: logType.value === "all" ? undefined : logType.value,
    text: appliedSearch.value || undefined,
}));

const {
    data: clientLogs,
    isFetching,
    error: clientLogsError,
} = useClientLogsQuery(clientLogsQuery);

// a failed refresh keeps the logs the table shows
const logsErrors = computed(() => {
    const error = clientLogs.value
        ? undefined
        : toAppErrorOrUndefined(clientLogsError.value);
    return error ? [error] : [];
});

// Severity mapping for icons and colors
const LOG_TYPE_ICONS: Record<ClientLogType, { icon: string; color: string }> = {
    [CLIENT_LOG_TYPE.INFO_LOG]: { icon: "mdi-information", color: "blue" },
    [CLIENT_LOG_TYPE.WARN_LOG]: { icon: "mdi-alert", color: "orange" },
    [CLIENT_LOG_TYPE.ERROR_LOG]: { icon: "mdi-alert-circle", color: "red" },
};

function logTypeIconOf(type: unknown) {
    if (
        typeof type === "string" &&
        isKnownEnumValue(CLIENT_LOG_TYPE_VALUES, type)
    ) {
        return LOG_TYPE_ICONS[type];
    }
    return { icon: "mdi-help-circle", color: "grey" };
}

// Table headers
const clientLogsTableHeaders: TableHeader[] = [
    {
        title: translate(
            "monitoringDetails.logContainer.tableHeaders.eventType",
        ),
        key: "type",
        sortable: false,
    },
    {
        title: translate(
            "monitoringDetails.logContainer.tableHeaders.sebClientTime",
        ),
        key: "timestamp",
        sortable: true,
    },
    {
        title: translate(
            "monitoringDetails.logContainer.tableHeaders.sebServerTime",
        ),
        key: "serverTime",
        sortable: true,
    },
    {
        title: translate("monitoringDetails.logContainer.tableHeaders.value"),
        key: "numericValue",
        sortable: false,
    },
    {
        title: translate("monitoringDetails.logContainer.tableHeaders.message"),
        key: "text",
        sortable: false,
    },
];

const formatTime = (value: unknown) =>
    value instanceof Date ? value.toLocaleString() : "";

const cellFormatters: Record<string, CellFormatter> = {
    type: (value) =>
        typeof value === "string"
            ? enumValueLabel(CLIENT_EVENT_TYPE_VALUES, value, (known) => known)
            : "",
    timestamp: formatTime,
    serverTime: formatTime,
    // show '-' for an entry without a value
    numericValue: (value) => (typeof value === "number" ? String(value) : "-"),
};

watch(logType, () => {
    options.value = { ...options.value, page: 1 };
});

function handleUpdateOptions(newOptions: ServerTablePaging) {
    options.value = newOptions;
}

// Handles search button click — applies search query and refreshes data
function handleSearch() {
    appliedSearch.value = searchInput.value;
    options.value = { ...options.value, page: 1 };
}

// Handles clear button click — resets search, filters, and reloads data
function handleClearSearch() {
    searchInput.value = "";
    appliedSearch.value = "";
    logType.value = "all";
    options.value = { ...options.value, page: 1 };
}
</script>
