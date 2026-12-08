<template>
    <v-card border elevation="1" rounded="lg" class="h-100 d-flex flex-column">
        <div class="d-flex align-center px-5 py-4 bg-background">
            <h2 class="text-body-medium font-weight-bold">
                {{ $t("monitoringOverview.notifications.notifications") }}
            </h2>
        </div>
        <v-divider />

        <div class="flex-grow-1 pa-5">
            <template
                v-for="(entry, index) in notificationEntries"
                :key="entry.key"
            >
                <v-divider v-if="index > 0" />
                <v-hover v-slot="{ isHovering, props: hoverProps }">
                    <div
                        v-bind="hoverProps"
                        class="d-flex align-center ga-3 px-2 py-3 rounded-lg"
                        :class="isHovering ? 'bg-background' : ''"
                        :style="{ cursor: 'pointer' }"
                        @click="handleShowNotification(entry.key)"
                    >
                        <v-avatar
                            :color="
                                getNotificationIconBackground(
                                    entry.key,
                                    entry.value,
                                )
                            "
                            size="42"
                            rounded="lg"
                        >
                            <v-icon
                                :color="
                                    getNotificationIconColor(
                                        entry.key,
                                        entry.value,
                                    )
                                "
                                size="22"
                            >
                                {{ getNotificationIcon(entry.key) }}
                            </v-icon>
                        </v-avatar>

                        <div class="flex-grow-1">
                            <div class="text-body-medium font-weight-bold">
                                {{ translate(entry.key) }}
                            </div>
                            <div class="text-body-small text-medium-emphasis">
                                {{ getNotificationSub(entry.key) }}
                            </div>
                        </div>

                        <v-avatar
                            :color="
                                getNotificationAvatarColor(
                                    entry.key,
                                    entry.value,
                                )
                            "
                            size="36"
                        >
                            <span
                                class="text-body-medium font-weight-bold text-white"
                            >
                                {{ entry.value }}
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

import { NOTIFICATION_TYPE_VALUES } from "@/models/clientEvent.ts";
import { isKnownEnumValue } from "@/models/codecs.ts";
import type { MonitoringOverview } from "@/models/monitoringOverview.ts";
import { goToMonitoring } from "@/pages/(app)/monitoring/[examId]/composables/useMonitoringNavigation.ts";
import { MonitoringHeaderEnum } from "@/pages/(app)/monitoring/[examId]/types.ts";
import { translate } from "@/utils/generalUtils.ts";
import { NOTIFICATION_META } from "@/utils/monitoringUtils.ts";

const props = defineProps<{
    examId: string;
    overview: MonitoringOverview;
}>();

const examId = props.examId;

const notificationEntries = computed(() =>
    Object.entries(props.overview.notifications ?? {})
        .filter(([key]) => key !== "total")
        .map(([key, value]) => ({ key, value })),
);

const NEUTRAL_BG = "#f0f0f0";
const NEUTRAL_ICON = "#000000";
const NEUTRAL_AVATAR = "#BDBDBD";

function isActiveNotification(value: unknown): boolean {
    return typeof value === "number" && value > 0;
}

const notificationMetaOf = (key: string) =>
    isKnownEnumValue(NOTIFICATION_TYPE_VALUES, key)
        ? NOTIFICATION_META[key]
        : undefined;

function getNotificationIconColor(key: string, value: unknown): string {
    if (!isActiveNotification(value)) return NEUTRAL_ICON;
    return notificationMetaOf(key)?.color ?? NEUTRAL_ICON;
}

function getNotificationIconBackground(key: string, value: unknown): string {
    if (!isActiveNotification(value)) return NEUTRAL_BG;
    return notificationMetaOf(key)?.background ?? NEUTRAL_BG;
}

function getNotificationAvatarColor(key: string, value: unknown): string {
    return isActiveNotification(value)
        ? getNotificationIconColor(key, value)
        : NEUTRAL_AVATAR;
}

function getNotificationSub(key: string): string {
    return key === "RAISE_HAND"
        ? "Students requesting assistance"
        : "Temporarily restricted access";
}

function getNotificationIcon(key: string) {
    return notificationMetaOf(key)?.icon ?? "mdi-chevron-right";
}

function handleShowNotification(key: string) {
    goToMonitoring(MonitoringHeaderEnum.SHOW_NOTIFCATION, key, examId);
}
</script>
