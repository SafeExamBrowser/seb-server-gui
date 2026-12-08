<template>
    <!-- while the exam is being fetched, neither the warning nor the page can
    be decided yet - the fallback covers that window instead of a false alert -->
    <LoadingFallbackComponent :loading="examLoading" :errors="examErrors">
        <BasicPage
            v-if="monitoredExam"
            floating
            :title="monitoredExam.quizName ?? ''"
            :bread-crumb="breadCrumb"
            data-test-id="monitoring-detail-page"
        >
            <template #PanelLeft>
                <MonitoringContextPanel
                    :exam="monitoredExam"
                    :refresh-seconds="
                        MONITORING_OVERVIEW_REFRESH_INTERVAL / 1000
                    "
                />
            </template>

            <template v-if="connectionsTotal !== undefined" #ActionButton>
                <v-sheet
                    border
                    color="surface"
                    rounded="lg"
                    class="d-inline-flex align-center ga-2 px-4 py-2"
                    data-testid="monitoring-detail-page-connections-total"
                >
                    <v-icon color="primary" size="18">
                        mdi-account-multiple-outline
                    </v-icon>
                    <span
                        class="text-title-medium font-weight-bold text-primary"
                    >
                        {{ connectionsTotal }}
                    </span>
                    <span class="text-body-medium font-weight-bold">
                        {{ $t("monitoringOverview.infos.connections") }}
                    </span>
                </v-sheet>
            </template>

            <template #PanelMain>
                <LoadingFallbackComponent
                    :loading="overviewLoading"
                    :errors="overviewErrors"
                >
                    <!-- only the groups section absorbs leftover viewport
                    height: its tile grid can use it, while the fixed content of
                    the boxes above would just be pulled apart. once the content
                    overflows, everything scrolls normally because flex-grow has
                    nothing left to distribute -->
                    <div
                        v-if="overview"
                        class="d-flex flex-column flex-grow-1 flex-shrink-0"
                    >
                        <!-- the boxes wrap on the width they actually get:
                        viewport breakpoints would ignore the context panel that
                        sits next to them -->
                        <div class="d-flex flex-wrap ga-6">
                            <div :style="overviewBoxStyle">
                                <MonitoringOverviewClients
                                    :exam-id="examId"
                                    :overview="overview"
                                />
                            </div>
                            <div
                                v-if="hasNotifications"
                                :style="overviewBoxStyle"
                            >
                                <MonitoringOverviewNotifications
                                    :exam-id="examId"
                                    :overview="overview"
                                />
                            </div>
                            <div v-if="hasIndicators" :style="overviewBoxStyle">
                                <MonitoringOverviewIndicators
                                    :exam-id="examId"
                                    :overview="overview"
                                />
                            </div>
                        </div>

                        <div v-if="hasGroups" class="flex-grow-1 mt-3">
                            <MonitoringOverviewGroups
                                :exam="monitoredExam"
                                :overview="overview"
                            />
                        </div>
                    </div>
                </LoadingFallbackComponent>
            </template>
        </BasicPage>

        <AlertMsg
            v-else
            :alert-props="{
                title: getMonitoringDisabledWarningText(exam),
                color: 'warning',
                type: 'alert',
                customText: '',
            }"
        >
        </AlertMsg>
    </LoadingFallbackComponent>
</template>

<script setup lang="ts">
import { computed, onBeforeMount } from "vue";
import { useRoute } from "vue-router";
import { VIcon, VSheet } from "vuetify/components";

import BasicPage from "@/components/layout/pages/BasicPage.vue";
import AlertMsg from "@/components/widgets/AlertMsg.vue";
import type { BreadCrumbItem } from "@/components/widgets/breadCrumb/types.ts";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import { useExamQuery } from "@/composables/useExamQuery.ts";
import { useMonitoringStore } from "@/pages/(app)/monitoring/[examId]/composables/store/useMonitoringStore.ts";
import { typedTo } from "@/router/typedTo.ts";
import {
    errorsOfQueriesWithoutData,
    isNotFoundError,
    toAppErrorOrUndefined,
} from "@/services/errors/toAppError.ts";
import { translate } from "@/utils/generalUtils.ts";
import {
    getMonitoringDisabledWarningText,
    isMonitoringDisabled,
} from "@/utils/monitoringUtils.ts";

import {
    MONITORING_OVERVIEW_REFRESH_INTERVAL,
    useMonitoringOverviewQuery,
} from "./api/useMonitoringOverviewQuery.ts";
import MonitoringContextPanel from "./components/MonitoringContextPanel.vue";
import MonitoringOverviewClients from "./components/MonitoringOverviewClients.vue";
import MonitoringOverviewGroups from "./components/MonitoringOverviewGroups.vue";
import MonitoringOverviewIndicators from "./components/MonitoringOverviewIndicators.vue";
import MonitoringOverviewNotifications from "./components/MonitoringOverviewNotifications.vue";

definePage({
    meta: {
        titleKey: "titles.monitoring",
        pageTestId: "monitoring-detail-page",
        requiredComponent: "MONITORING_DETAIL",
    },
});

// exam
const examId = useRoute().params.examId;

// stores
const monitoringStore = useMonitoringStore();

onBeforeMount(() => {
    monitoringStore.clearClientValues();
});

const {
    data: exam,
    isLoading: examLoading,
    error: examQueryError,
} = useExamQuery(computed(() => Number(examId)));

// an exam that doesn't exist gets the warning instead
const examErrors = computed(() => {
    const error = toAppErrorOrUndefined(examQueryError.value);
    return error && !isNotFoundError(error) && !exam.value ? [error] : [];
});

const monitoredExam = computed(() =>
    isMonitoringDisabled(exam.value) ? undefined : exam.value,
);

const {
    data: overview,
    isLoading: overviewLoading,
    error: overviewQueryError,
} = useMonitoringOverviewQuery(Number(examId), {
    enabled: computed(() => monitoredExam.value !== undefined),
});

const overviewErrors = computed(() =>
    errorsOfQueriesWithoutData({
        data: overview.value,
        error: overviewQueryError.value,
    }),
);

const breadCrumb = computed<BreadCrumbItem[]>(() => [
    {
        label: translate("titles.monitoring"),
        link: typedTo({ name: "/(app)/monitoring/" }),
    },
    { label: exam.value?.quizName ?? "" },
]);

const connectionsTotal = computed(() => overview.value?.clientStates?.total);

const hasNotifications = computed(
    () => overview.value?.notifications !== undefined,
);

const hasIndicators = computed(() => {
    const indicators = overview.value?.indicators;
    return (
        indicators?.BATTERY_STATUS !== undefined ||
        indicators?.WLAN_STATUS !== undefined
    );
});

const hasGroups = computed(
    () => (overview.value?.clientGroups?.length ?? 0) > 0,
);

// below the basis a box gets too narrow for its chart or list rows and wraps to
// its own line instead. only a box without any sibling is capped - on its own it
// would stretch across the page into a banner - while two or three of them fill
// the row like the groups section below
const overviewBoxStyle = computed(() => ({
    flex: "1 1 280px",
    maxWidth:
        hasNotifications.value || hasIndicators.value ? undefined : "560px",
}));
</script>
