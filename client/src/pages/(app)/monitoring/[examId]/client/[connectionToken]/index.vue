<template>
    <BasicPage
        v-if="isDataLoaded"
        floating
        :title="clientName"
        :bread-crumb="breadCrumb"
        data-test-id="monitoring-client-detail-page"
    >
        <template #PanelLeft>
            <MonitoringDetailsContextPanel
                :exam-id="examId"
                :connection-token="connectionToken"
                :indicators="indicators"
                @update-page-info="handleUpdatePage"
            />
        </template>

        <template #ActionButton>
            <v-btn
                color="black"
                prepend-icon="mdi-arrow-left"
                variant="outlined"
                @click="handleBackToClientList"
            >
                {{ $t("monitoringDetails.info.backToClientList") }}
            </v-btn>
        </template>

        <template #PanelMain>
            <MonitoringDetailsMain
                :connection-token="connectionToken"
                :exam="exam"
            />
        </template>
    </BasicPage>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, onBeforeUnmount, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { VBtn } from "vuetify/components";

import BasicPage from "@/components/layout/pages/BasicPage.vue";
import type { BreadCrumbItem } from "@/components/widgets/breadCrumb/types.ts";
import { useExamQuery } from "@/composables/useExamQuery.ts";
import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import {
    ClientNotification,
    SingleConnection,
} from "@/models/seb-server/monitoring.ts";
import { useExamIndicatorsQuery } from "@/pages/(app)/monitoring/[examId]/api/useExamIndicatorsQuery.ts";
import * as useMonitoringData from "@/pages/(app)/monitoring/[examId]/client/composables/useMonitoringData.ts";
import { typedTo } from "@/router/typedTo.ts";
import * as monitoringService from "@/services/seb-server/monitoringService.ts";
import { useMonitoringStore } from "@/stores/seb-server/monitoringStore.ts";
import { translate } from "@/utils/generalUtils.ts";
import { findClientGroups } from "@/utils/monitoringUtils.ts";

import MonitoringDetailsContextPanel from "./components/MonitoringDetailsContextPanel.vue";
import MonitoringDetailsMain from "./components/MonitoringDetailsMain.vue";

definePage({
    meta: {
        requiredComponent: "MONITORING_CLIENT_DETAIL",
    },
});

// route params
const examId = useRoute().params.examId;
const connectionToken = useRoute().params.connectionToken;

// stores
const monitoringStore = useMonitoringStore();
const router = useRouter();

// data load
const isDataLoaded = ref(false);

// interval
let intervalRefresh: ReturnType<typeof setInterval> | null = null;
let dataFetching = false;
const REFRESH_INTERVAL: number = 5000;

const { data: exam } = useExamQuery(computed(() => Number(examId)));
const { data: indicators } = useExamIndicatorsQuery(Number(examId));

onBeforeMount(async () => {
    await getSingleConnection();
    const clientGroups = await useMonitoringData.getClientGroups(examId);
    await getPendingNotifications();
    storeClientGroups(clientGroups);

    startIntervalRefresh();

    isDataLoaded.value = true;
});

onBeforeUnmount(() => {
    stopIntervalRefresh();
});

//= ==============breadcrumb, title and navigation====================
const nameParts = computed(() => {
    const rawName =
        monitoringStore.selectedSingleConn?.cdat.examUserSessionId ?? "";
    return rawName.split("|").filter((part) => part.trim() !== "");
});

const clientName = computed(() => nameParts.value.join(" ").trim());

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
                params: { examId: exam.value.id.toString() },
            }),
        });
    }

    items.push({
        label: translate("titles.clientList"),
        link: typedTo({
            name: "/(app)/monitoring/[examId]/client/",
            params: { examId },
        }),
    });

    return items;
});

function handleBackToClientList() {
    void router.push({
        name: "/(app)/monitoring/[examId]/client/",
        params: { examId },
        query: monitoringStore.currentMonitoringQuery,
    });
}

//= =============data fetching================
// NOTE: This is the backend data fetch that gets called in an update interval.
//       To prevent subsequent calls when the backend is not responding, what would lead to
//       sending more calls and allocate unnecessary resources on the backend, we use the
//       dataFetching here to track the fetching and only fetch data if there was a response
//       from the former call.
async function fetchData() {
    if (dataFetching) {
        return;
    }

    dataFetching = true;

    getSingleConnection();
    getPendingNotifications();
    dataFetching = false;
}

async function getSingleConnection() {
    const singleConnectionResponse: SingleConnection | null =
        await monitoringService.getSingleConnection(examId, connectionToken);
    if (singleConnectionResponse == null) {
        return;
    }

    monitoringStore.selectedSingleConn = singleConnectionResponse;
}

async function getPendingNotifications() {
    const notificationsResponse: ClientNotification[] | null =
        await monitoringService.getPendingNotifications(
            examId,
            connectionToken,
        );
    if (notificationsResponse == null) {
        return;
    }

    monitoringStore.pendingNotifications = notificationsResponse;
}

//= ================data preparing===================
async function storeClientGroups(clientGroups: ClientGroupExisting[]) {
    if (monitoringStore.selectedSingleConn == null) {
        return;
    }

    monitoringStore.clientGroupsSingle = findClientGroups(
        monitoringStore.selectedSingleConn.cg,
        clientGroups,
    );
}

//= ================interval===================
async function startIntervalRefresh() {
    intervalRefresh = setInterval(async () => {
        fetchData();
    }, REFRESH_INTERVAL);
}

function stopIntervalRefresh() {
    if (intervalRefresh) {
        clearInterval(intervalRefresh);
    }
}

async function handleUpdatePage() {
    getSingleConnection();
    getPendingNotifications();
}
</script>
