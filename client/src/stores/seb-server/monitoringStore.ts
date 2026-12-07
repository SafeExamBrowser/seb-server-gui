import { defineStore } from "pinia";
import { ref } from "vue";
import { LocationQueryRaw } from "vue-router";

import { MonitoringBulkActionEnum } from "@/models/seb-server/monitoringEnums";

export const useMonitoringStore = defineStore("monitoring", () => {
    // monitoring clients
    const searchName = ref<string | null>(null);
    const armedBulkAction = ref<MonitoringBulkActionEnum>();
    const selectedMonitoringIds = ref<number[]>([]);
    const currentMonitoringQuery = ref<LocationQueryRaw>();

    function clearClientValues() {
        armedBulkAction.value = undefined;
        selectedMonitoringIds.value = [];
    }

    return {
        searchName,
        armedBulkAction,
        selectedMonitoringIds,
        currentMonitoringQuery,

        clearClientValues,
    };
});
