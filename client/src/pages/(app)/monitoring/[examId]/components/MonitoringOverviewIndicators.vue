<template>
    <v-card border elevation="1" rounded="lg" class="h-100 d-flex flex-column">
        <div class="d-flex align-center px-5 py-4 bg-background">
            <h2 class="text-body-medium font-weight-bold">
                {{ $t("monitoringOverview.indicators.indicators") }}
            </h2>
        </div>
        <v-divider />

        <div class="flex-grow-1 pa-5">
            <template
                v-for="(indicator, index) in indicators"
                :key="indicator.type"
            >
                <v-divider v-if="index > 0" />
                <v-hover v-slot="{ isHovering, props: hoverProps }">
                    <div
                        v-bind="hoverProps"
                        class="d-flex align-center ga-3 px-2 py-3 rounded-lg"
                        :class="isHovering ? 'bg-background' : ''"
                        :style="{ cursor: 'pointer' }"
                        @click="
                            goToMonitoring(
                                MonitoringHeaderEnum.SHOW_INDICATORS,
                                indicator.type,
                                examId,
                            )
                        "
                    >
                        <v-avatar color="#f0f0f0" size="42" rounded="lg">
                            <v-icon color="#000000" size="22">
                                {{ indicator.icon }}
                            </v-icon>
                        </v-avatar>

                        <div class="flex-grow-1">
                            <div class="text-body-medium font-weight-bold">
                                {{ translate(indicator.type) }}
                            </div>
                            <div class="text-body-small text-medium-emphasis">
                                {{ translate(indicator.info) }}
                            </div>
                        </div>

                        <v-avatar :color="indicator.color" size="36">
                            <span class="text-body-medium font-weight-bold">
                                {{ indicator.count }}
                            </span>
                        </v-avatar>
                    </div>
                </v-hover>
            </template>
        </div>
    </v-card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { VAvatar, VCard, VDivider, VHover, VIcon } from "vuetify/components";

import { INDICATOR_TYPE, type IndicatorType } from "@/models/indicator.ts";
import type { MonitoringOverview } from "@/models/monitoringOverview.ts";
import { useExamIndicatorsQuery } from "@/pages/(app)/monitoring/[examId]/api/useExamIndicatorsQuery.ts";
import { goToMonitoring } from "@/pages/(app)/monitoring/[examId]/composables/useMonitoringNavigation.ts";
import { MonitoringHeaderEnum } from "@/pages/(app)/monitoring/[examId]/types.ts";
import { translate } from "@/utils/generalUtils.ts";

const props = defineProps<{
    examId: string;
    overview: MonitoringOverview;
}>();

const examId = props.examId;

const { data: examIndicators } = useExamIndicatorsQuery(Number(examId));

const indicators = computed(() => {
    const data = props.overview.indicators;
    if (data == null) {
        return [];
    }

    const result: {
        type: IndicatorType;
        icon: string;
        info: string;
        count: number;
        color: string;
    }[] = [];

    if (data.BATTERY_STATUS != null) {
        result.push({
            type: INDICATOR_TYPE.BATTERY_STATUS,
            icon: "mdi-battery-alert-variant-outline",
            info: "monitoringOverview.indicators.batteryStatusInfo",
            count: getIndicatorNumber(
                data.BATTERY_STATUS.incident,
                data.BATTERY_STATUS.warning,
            ),
            color: getIndicatorColor(
                getDefaultColor(INDICATOR_TYPE.BATTERY_STATUS),
                data.BATTERY_STATUS.color,
            ),
        });
    }

    if (data.WLAN_STATUS != null) {
        result.push({
            type: INDICATOR_TYPE.WLAN_STATUS,
            icon: "mdi-wifi-alert",
            info: "monitoringOverview.indicators.wlanStatusInfo",
            count: getIndicatorNumber(
                data.WLAN_STATUS.incident,
                data.WLAN_STATUS.warning,
            ),
            color: getIndicatorColor(
                getDefaultColor(INDICATOR_TYPE.WLAN_STATUS),
                data.WLAN_STATUS.color,
            ),
        });
    }

    return result;
});

function getDefaultColor(type: IndicatorType) {
    return (
        examIndicators.value?.find((indicator) => indicator.type === type)
            ?.color ?? "#f0f0f0"
    );
}

function getIndicatorColor(defaultColor: string, color?: string) {
    if (!color) {
        return defaultColor;
    }

    return "#" + color;
}

function getIndicatorNumber(
    incident: number | undefined,
    warning: number | undefined,
): number {
    let num = 0;
    if (incident != null && incident > 0) {
        num = incident;
    }

    if (warning != null && warning > 0) {
        num += warning;
    }

    return num;
}
</script>
