<template>
    <div class="px-2 pt-2">
        <div class="overflow-hidden">
            <v-data-table
                :style="tableSlideStyle"
                :headers="clientsTableHeaders"
                hide-default-footer
                :hover="true"
                item-value="id"
                :items="rows"
                :items-length="rows.length"
                :items-per-page="rows.length"
                :loading="loading"
                :loading-text="$t('general.loading')"
                :no-data-text="$t('general.noData')"
            >
                <template #loading>
                    <v-skeleton-loader type="table-row@8" />
                </template>

                <template
                    #headers="{ columns, isSorted, getSortIcon, toggleSort }"
                >
                    <TableHeaders
                        :all-selected="allEligibleSelected"
                        :columns="columns"
                        :get-sort-icon="getSortIcon"
                        :header-refs-prop="clientsTableHeadersRef"
                        :is-sorted="isSorted"
                        :select-all="toggleSelectAll"
                        :selection-active="isActionArmed"
                        :some-selected="someEligibleSelected"
                        table-key="monitoringClients"
                        :toggle-sort="toggleSort"
                        :has-indicators="
                            batteryIndicator !== undefined ||
                            wlanIndicator !== undefined
                        "
                        @add-indicator-headers="handleAddIndicatorHeaders"
                        @remove-indicator-headers="handleRemoveIndicatorHeaders"
                    >
                    </TableHeaders>
                </template>

                <template #item="{ item, index }">
                    <tr
                        :class="isRowSelected(item) ? 'bg-surface-tint' : ''"
                        :style="getRowStyle(item)"
                        @click="handleRowClick(item)"
                    >
                        <!------selection checkbox------->
                        <td :style="SELECTION_CELL_STYLE">
                            <div
                                :style="
                                    selectionCellInnerStyle(
                                        isActionArmed,
                                        index,
                                    )
                                "
                            >
                                <v-checkbox-btn
                                    v-if="isActionArmed && isRowEligible(item)"
                                    :model-value="isRowSelected(item)"
                                    @click.stop
                                    @update:model-value="
                                        toggleRowSelection(item)
                                    "
                                >
                                </v-checkbox-btn>
                            </div>
                        </td>

                        <!------notification icons------->
                        <td width="2%">
                            <div class="d-flex align-center ga-1">
                                <v-icon
                                    v-if="item.pendingLockScreen"
                                    :color="NOTIFICATION_META.LOCK_SCREEN.color"
                                    :icon="NOTIFICATION_META.LOCK_SCREEN.icon"
                                ></v-icon>
                                <v-icon
                                    v-if="item.pendingRaiseHand"
                                    :color="NOTIFICATION_META.RAISE_HAND.color"
                                    :icon="NOTIFICATION_META.RAISE_HAND.icon"
                                ></v-icon>
                            </div>
                        </td>

                        <!------client name------->
                        <td>
                            <span class="font-weight-bold">
                                {{ item.sessionName }}
                            </span>
                        </td>

                        <!------client groups------->
                        <td>
                            <template
                                v-for="(
                                    clientGroup, groupIndex
                                ) in item.clientGroups"
                                :key="clientGroup.id"
                            >
                                <div>
                                    <v-chip
                                        class="mb-2"
                                        :class="[groupIndex == 0 ? 'mt-2' : '']"
                                        color="primary"
                                        data-testid="monitoring-clients-group-chip"
                                        size="small"
                                        variant="tonal"
                                        @click.stop="
                                            openClientGroupDialog(clientGroup)
                                        "
                                    >
                                        {{ clientGroup.name }}
                                    </v-chip>
                                </div>
                            </template>
                        </td>

                        <!------connection info------->
                        <td>
                            <span class="text-medium-emphasis">
                                {{ item.sebInfo }}
                            </span>
                        </td>

                        <!------status------->
                        <td>
                            <EnumChip
                                :color="getConnectionStatusColor(item.state)"
                                :label="getConnectionStatusLabel(item.state)"
                            />
                        </td>

                        <!------battery indicator------->
                        <td v-if="showBatteryColumn">
                            <v-chip :color="item.battery?.color" size="small">
                                {{ item.battery?.value }}
                            </v-chip>
                        </td>

                        <!------wlan indicator------->
                        <td v-if="showWlanColumn">
                            <v-chip :color="item.wlan?.color" size="small">
                                {{ item.wlan?.value }}
                            </v-chip>
                        </td>

                        <!------navigation button------->
                        <td align="right">
                            <v-icon
                                icon="mdi-chevron-right"
                                style="font-size: 30px"
                                @click.stop="
                                    goToMonitoringDetails(
                                        examId,
                                        item.connectionToken,
                                        route.query,
                                    )
                                "
                            >
                            </v-icon>
                        </td>
                    </tr>
                </template>
            </v-data-table>
        </div>
    </div>
    <!-----------group dialog---------->
    <v-dialog
        v-model="clientGroupDialog"
        max-width="800"
        :aria-labelledby="clientGroupDialogTitleId"
    >
        <ClientGroupInfoDialog
            :title-id="clientGroupDialogTitleId"
            :client-group="clientGroupToView"
            @close-client-group-dialog="closeClientGroupDialog"
        >
        </ClientGroupInfoDialog>
    </v-dialog>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, toRef, useId, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import {
    VCheckboxBtn,
    VChip,
    VDataTable,
    VDialog,
    VIcon,
    VSkeletonLoader,
} from "vuetify/components";

import EnumChip from "@/components/widgets/EnumChip.vue";
import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import { type ExamIndicator, INDICATOR_TYPE } from "@/models/indicator.ts";
import {
    clientStateOf,
    type MonitoringClient,
} from "@/models/monitoringConnection.ts";
import {
    SELECTION_CELL_STYLE,
    SELECTION_COLUMN_WIDTH,
    SELECTION_EASE,
    selectionCellInnerStyle,
    useMonitoringClientsActions,
} from "@/pages/(app)/monitoring/[examId]/client/composables/useMonitoringClientsActions.ts";
import { goToMonitoringDetails } from "@/pages/(app)/monitoring/[examId]/composables/useMonitoringNavigation.ts";
import { MonitoringHeaderEnum } from "@/pages/(app)/monitoring/[examId]/types.ts";
import { useTableStore } from "@/stores/store.ts";
import { translate } from "@/utils/generalUtils.ts";
import {
    findClientGroups,
    getConnectionStatusColor,
    getConnectionStatusLabel,
    NOTIFICATION_META,
} from "@/utils/monitoringUtils.ts";
import TableHeaders from "@/utils/table/TableHeaders.vue";

import ClientGroupInfoDialog from "./ClientGroupInfoDialog.vue";

const props = defineProps<{
    examId: string;
    displayedClients: MonitoringClient[];
    clientGroups: ClientGroupExisting[];
    indicators: ExamIndicator[];
    loading: boolean;
}>();

// exam
const examId = props.examId;

// router
const route = useRoute();

// i18n
const i18n = useI18n();

// stores
const tableStore = useTableStore();

// indicators
const indicatorOfType = (type: ExamIndicator["type"]) =>
    props.indicators.find((indicator) => indicator.type === type);
const batteryIndicator = computed(() =>
    indicatorOfType(INDICATOR_TYPE.BATTERY_STATUS),
);
const wlanIndicator = computed(() =>
    indicatorOfType(INDICATOR_TYPE.WLAN_STATUS),
);

const indicatorFilter = computed(() => {
    const indicators = route.query[MonitoringHeaderEnum.SHOW_INDICATORS];
    return typeof indicators === "string" ? indicators : "";
});
const isBatteryIndicator = computed(() =>
    indicatorFilter.value.includes(INDICATOR_TYPE.BATTERY_STATUS),
);
const isWlanIndicator = computed(() =>
    indicatorFilter.value.includes(INDICATOR_TYPE.WLAN_STATUS),
);

// at least 1 indicator filter is selected: the expand toggle is disabled
// and the filtered indicators are shown as fixed columns instead
watch(
    indicatorFilter,
    (filter) => {
        tableStore.isIndicatorExpandButtonDisabled = filter !== "";
        if (filter !== "") {
            tableStore.isIndicatorsExpanded = false;
        }
    },
    { immediate: true },
);

// the value of an indicator and the colour of the last threshold it is within
function indicatorCell(client: MonitoringClient, indicator?: ExamIndicator) {
    if (indicator === undefined) {
        return undefined;
    }
    const value = client.indicatorValues[String(indicator.id)];
    if (value === undefined) {
        return undefined;
    }

    let color: string | undefined;
    for (const threshold of indicator.thresholds ?? []) {
        if (typeof value === "number" && value <= threshold.value) {
            color = threshold.color;
        }
    }
    return { value, color };
}

const rows = computed(() =>
    props.displayedClients.map((client) => ({
        ...client,
        clientGroups: findClientGroups(
            client.clientGroupIds,
            props.clientGroups,
        ),
        state: clientStateOf(client),
        battery: indicatorCell(client, batteryIndicator.value),
        wlan: indicatorCell(client, wlanIndicator.value),
    })),
);

// dialogs
const clientGroupDialog = ref<boolean>(false);
const clientGroupDialogTitleId = useId();
const clientGroupToView = ref<ClientGroupExisting>();

// table
const clientsTableHeadersRef = ref<(HTMLElement | null)[] | null>(null);

const showBatteryColumn = computed(
    () =>
        (tableStore.isIndicatorsExpanded || isBatteryIndicator.value) &&
        batteryIndicator.value !== undefined,
);

const showWlanColumn = computed(
    () =>
        (tableStore.isIndicatorsExpanded || isWlanIndicator.value) &&
        wlanIndicator.value !== undefined,
);

// The headers are derived from the same conditions as the body cells, so the
// indicator columns always end up between "Status" and the navigation column.
const clientsTableHeaders = computed(() => [
    { title: "", key: "select", width: "52px", sortable: false },
    { title: "", key: "icons", width: "2%", sortable: false },
    {
        title: translate("monitoringClients.main.tableHeaderNameSession"),
        key: "sessionName",
        width: "53%",
        sortable: true,
    },
    {
        title: translate("monitoringClients.main.tableHeaderClientGroups"),
        key: "clientGroups",
        width: "10%",
        sortable: true,
    },
    {
        title: translate("monitoringClients.main.tableHeaderConnectionInfo"),
        key: "sebInfo",
        width: "20%",
        sortable: true,
    },
    {
        title: translate("monitoringClients.main.tableHeaderStatus"),
        key: "status",
        width: "10%",
        sortable: true,
    },
    ...(showBatteryColumn.value
        ? [
              {
                  title: translate(
                      "monitoringClients.main.tableHeaderBattery",
                      i18n,
                  ),
                  key: "battery",
                  width: "8%",
                  sortable: false,
              },
          ]
        : []),
    ...(showWlanColumn.value
        ? [
              {
                  title: translate(
                      "monitoringClients.main.tableHeaderWlan",
                      i18n,
                  ),
                  key: "wlan",
                  width: "8%",
                  sortable: false,
              },
          ]
        : []),
    { title: "", key: "link", width: "5%", sortable: false },
]);

// selection & bulk actions
const {
    armedAction,
    allEligibleSelected,
    someEligibleSelected,
    isRowEligible,
    isRowSelected,
    toggleRowSelection,
    toggleSelectAll,
} = useMonitoringClientsActions(toRef(props, "displayedClients"));

const isActionArmed = computed(() => armedAction.value != null);

// While no action is armed the table is widened by the selection column and
// shifted left, hiding that column behind the overflow-hidden wrapper while
// the remaining columns stay flush with the right edge.
const tableSlideStyle = computed(() => ({
    width: isActionArmed.value
        ? "100%"
        : `calc(100% + ${SELECTION_COLUMN_WIDTH}px)`,
    maxWidth: "none",
    marginLeft: isActionArmed.value ? "0px" : `-${SELECTION_COLUMN_WIDTH}px`,
    transition: `margin-left 0.3s ${SELECTION_EASE}, width 0.3s ${SELECTION_EASE}`,
}));

function getRowStyle(row: MonitoringClient) {
    const eligible = isActionArmed.value && isRowEligible(row);
    return {
        opacity: isActionArmed.value && !eligible ? 0.4 : 1,
        cursor: eligible ? "pointer" : "auto",
    };
}

function handleRowClick(row: MonitoringClient) {
    if (!isActionArmed.value || !isRowEligible(row)) {
        return;
    }
    toggleRowSelection(row);
}

onUnmounted(() => {
    tableStore.isIndicatorsExpanded = false;
});

function handleAddIndicatorHeaders() {
    tableStore.isIndicatorsExpanded = true;
}

function handleRemoveIndicatorHeaders() {
    tableStore.isIndicatorsExpanded = false;
}

//= =======client group dialog========
function openClientGroupDialog(clientGroup: ClientGroupExisting) {
    clientGroupToView.value = clientGroup;
    clientGroupDialog.value = true;
}

function closeClientGroupDialog() {
    clientGroupDialog.value = false;
}
</script>
