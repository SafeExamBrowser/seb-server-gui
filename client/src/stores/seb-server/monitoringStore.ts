import { defineStore } from "pinia";
import { ref } from "vue";
import { LocationQueryRaw } from "vue-router";

import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import {
    ClientEvent,
    ClientNotification,
    SingleConnection,
} from "@/models/seb-server/monitoring";
import { MonitoringBulkActionEnum } from "@/models/seb-server/monitoringEnums";
import { ServerTablePaging } from "@/models/types";

export const useMonitoringStore = defineStore("monitoring", () => {
    // monitoring clients
    const currentPagingOptions = ref<ServerTablePaging>();
    const searchName = ref<string | null>(null);
    const armedBulkAction = ref<MonitoringBulkActionEnum>();
    const selectedMonitoringIds = ref<number[]>([]);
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
        clientLogEvents.value = null;
    }

    return {
        currentPagingOptions,
        searchName,
        armedBulkAction,
        selectedMonitoringIds,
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
