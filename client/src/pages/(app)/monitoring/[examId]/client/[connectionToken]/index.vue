<template>
    <LoadingFallbackComponent :loading="pageLoading" :errors="pageErrors">
        <BasicPage
            v-if="connection && notifications && indicators && clientGroupsPage"
            floating
            :title="clientName"
            :bread-crumb="breadCrumb"
            data-test-id="monitoring-client-detail-page"
        >
            <template #PanelLeft>
                <MonitoringDetailsContextPanel
                    :exam-id="examId"
                    :connection-token="connectionToken"
                    :connection="connection"
                    :notifications="notifications"
                    :client-groups="clientGroups"
                    :indicators="indicators"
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
                    :connection-id="connection.id"
                    :exam="exam"
                />
            </template>
        </BasicPage>
    </LoadingFallbackComponent>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { VBtn } from "vuetify/components";

import BasicPage from "@/components/layout/pages/BasicPage.vue";
import type { BreadCrumbItem } from "@/components/widgets/breadCrumb/types.ts";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import { useExamClientGroupsQuery } from "@/composables/useExamClientGroupsQuery.ts";
import { useExamQuery } from "@/composables/useExamQuery.ts";
import { isHandledClientGroup } from "@/models/clientGroup.ts";
import { useExamIndicatorsQuery } from "@/pages/(app)/monitoring/[examId]/api/useExamIndicatorsQuery.ts";
import { usePendingNotificationsQuery } from "@/pages/(app)/monitoring/[examId]/client/[connectionToken]/api/usePendingNotificationsQuery.ts";
import { useSingleConnectionQuery } from "@/pages/(app)/monitoring/[examId]/client/[connectionToken]/api/useSingleConnectionQuery.ts";
import { useMonitoringStore } from "@/pages/(app)/monitoring/[examId]/composables/store/useMonitoringStore.ts";
import { typedTo } from "@/router/typedTo.ts";
import { errorsOfQueriesWithoutData } from "@/services/errors/toAppError.ts";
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
const route = useRoute("/(app)/monitoring/[examId]/client/[connectionToken]/");
const examIdParam = route.params.examId;
const examId = Number(examIdParam);
const connectionToken = route.params.connectionToken;

// stores
const monitoringStore = useMonitoringStore();
const router = useRouter();

const { data: exam, error: examError } = useExamQuery(computed(() => examId));
const {
    data: indicators,
    isPending: indicatorsPending,
    error: indicatorsError,
} = useExamIndicatorsQuery(examId);
// a lookup: a group the GUI can't read has no chip (the read reports it)
const {
    data: clientGroupsPage,
    isPending: clientGroupsPending,
    error: clientGroupsError,
} = useExamClientGroupsQuery(examId);
const {
    data: connection,
    isPending: connectionPending,
    error: connectionError,
} = useSingleConnectionQuery(examId, connectionToken);
const {
    data: notifications,
    isPending: notificationsPending,
    error: notificationsError,
} = usePendingNotificationsQuery(examId, connectionToken);

const pageLoading = computed(
    () =>
        connectionPending.value ||
        notificationsPending.value ||
        indicatorsPending.value ||
        clientGroupsPending.value,
);
const pageErrors = computed(() =>
    errorsOfQueriesWithoutData(
        { data: connection.value, error: connectionError.value },
        { data: notifications.value, error: notificationsError.value },
        { data: indicators.value, error: indicatorsError.value },
        { data: clientGroupsPage.value, error: clientGroupsError.value },
        { data: exam.value, error: examError.value },
    ),
);

// a group the GUI can only show has no chip (the read reports it)
const clientGroups = computed(() =>
    findClientGroups(
        connection.value?.clientGroupIds ?? [],
        (clientGroupsPage.value?.content ?? []).filter(isHandledClientGroup),
    ),
);

//= ==============breadcrumb, title and navigation====================
const clientName = computed(() =>
    (connection.value?.sessionNameParts ?? []).join(" ").trim(),
);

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
            params: { examId: examIdParam },
        }),
    });

    return items;
});

function handleBackToClientList() {
    void router.push({
        name: "/(app)/monitoring/[examId]/client/",
        params: { examId: examIdParam },
        query: monitoringStore.currentMonitoringQuery,
    });
}
</script>
