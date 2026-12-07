import { defineStore } from "pinia";
import { ref } from "vue";
import { LocationQueryRaw } from "vue-router";

import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import {
    ClientEvent,
    ClientNotification,
    MonitoringStaticClientData,
    SingleConnection,
} from "@/models/seb-server/monitoring";
import { MonitoringRow } from "@/models/seb-server/monitoringClients";
import { MonitoringBulkActionEnum } from "@/models/seb-server/monitoringEnums";
import { ServerTablePaging } from "@/models/types";

export const useMonitoringStore = defineStore("monitoring", () => {
    // monitoring clients
    const currentPagingOptions = ref<ServerTablePaging>();
    const searchName = ref<string | null>(null);
    const isNoFilterSelected = ref<boolean>(false);
    const armedBulkAction = ref<MonitoringBulkActionEnum>();
    const selectedMonitoringIds = ref<number[]>([]);
    const clientGroups = ref<ClientGroupExisting[]>([]);
    const monitoringData = ref<Map<number, MonitoringRow>>(new Map());
    const staticClientDataList = ref<MonitoringStaticClientData | null>(null);
    const currentMonitoringQuery = ref<LocationQueryRaw>();

    // monitoring detail
    const selectedSingleConn = ref<SingleConnection | null>(null);
    const clientGroupsSingle = ref<ClientGroupExisting[]>([]);
    const pendingNotifications = ref<ClientNotification[]>([]);
    const clientLogEvents = ref<ClientEvent[] | null>(null);
    const logSearchField = ref<string | null>(null);

    const currentMonitoringDetailPagingOptions = ref<ServerTablePaging>();

    function clearData() {
        selectedSingleConn.value = null;
        clearClientValues();
    }

    function clearClientValues() {
        armedBulkAction.value = undefined;
        selectedMonitoringIds.value = [];
        clientGroups.value = [];
        monitoringData.value = new Map();
        staticClientDataList.value = null;
        clientLogEvents.value = null;
    }

    return {
        currentPagingOptions,
        searchName,
        clientGroups,
        armedBulkAction,
        selectedMonitoringIds,
        isNoFilterSelected,
        monitoringData,
        staticClientDataList,
        selectedSingleConn,
        clientGroupsSingle,
        currentMonitoringQuery,
        pendingNotifications,
        clientLogEvents,
        currentMonitoringDetailPagingOptions,
        logSearchField,

        clearData,
        clearClientValues,
    };
});
