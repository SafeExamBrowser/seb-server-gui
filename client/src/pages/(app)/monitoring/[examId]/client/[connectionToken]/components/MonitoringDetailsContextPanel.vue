<template>
    <div class="d-flex flex-column h-100">
        <div class="flex-grow-1 overflow-y-auto pa-5 d-flex flex-column ga-4">
            <!-- client name -->
            <div class="d-flex flex-column ga-1">
                <span
                    class="text-body-small font-weight-bold text-uppercase text-medium-emphasis"
                >
                    {{ $t("monitoringDetails.info.client") }}
                </span>
                <span
                    v-for="(part, index) in connection.sessionNameParts"
                    :key="index"
                    :class="
                        index === 0
                            ? 'text-primary'
                            : 'text-body-medium font-weight-medium text-medium-emphasis'
                    "
                    :style="index === 0 ? clientNameStyle : undefined"
                >
                    {{ part }}
                </span>
            </div>

            <!-- status -->
            <v-chip
                :color="getConnectionStatusColor(clientState)"
                class="w-100 flex-shrink-0 font-weight-bold"
                label
                size="large"
                variant="tonal"
                data-testid="monitoring-client-detail-status"
            >
                <v-icon :icon="statusIcon" size="18" start />
                {{ getConnectionStatusLabel(clientState) }}
            </v-chip>

            <!-- notifications (shown right under the status — they are important) -->
            <template v-if="hasNotifications">
                <div ref="notificationsRef" class="d-flex flex-column ga-2">
                    <h2
                        class="text-body-small font-weight-bold text-uppercase text-medium-emphasis"
                    >
                        {{ $t("monitoringDetails.main.notifications") }}
                    </h2>

                    <SkippedRowsNotice
                        :skipped-rows="skippedNotifications"
                        data-test-id="monitoring-client-detail-notifications"
                    />

                    <v-card
                        v-for="card in notificationCards"
                        :key="card.id"
                        class="pa-3"
                        color="primary"
                        rounded="lg"
                        variant="tonal"
                    >
                        <div class="d-flex align-center ga-2 mb-1">
                            <v-icon
                                color="primary"
                                :icon="card.icon"
                                size="20"
                            />
                            <span class="text-body-medium font-weight-bold">
                                {{ card.title }}
                            </span>
                        </div>
                        <div class="text-body-small mb-3">
                            {{ card.text }}
                        </div>
                        <v-btn
                            v-if="card.confirmLabel"
                            block
                            color="primary"
                            :loading="isConfirming(card.id)"
                            size="small"
                            variant="flat"
                            @click="handleConfirmNotification(card)"
                        >
                            {{ card.confirmLabel }}
                        </v-btn>
                    </v-card>
                </div>
                <v-divider />
            </template>

            <!-- groups -->
            <div v-if="clientGroups.length > 0" class="d-flex flex-column ga-2">
                <h2
                    class="text-body-small font-weight-bold text-uppercase text-medium-emphasis"
                >
                    {{ $t("monitoringDetails.info.groups") }}
                </h2>
                <div class="d-flex flex-wrap ga-2">
                    <v-chip
                        v-for="clientGroup in clientGroups"
                        :key="clientGroup.id"
                        size="small"
                        variant="tonal"
                    >
                        {{ clientGroup.name }}
                    </v-chip>
                </div>
            </div>

            <!-- SEB info -->
            <div
                v-if="connection.sebInfoParts.length > 0"
                class="d-flex flex-column ga-2"
            >
                <h2
                    class="text-body-small font-weight-bold text-uppercase text-medium-emphasis"
                >
                    {{ $t("monitoringDetails.info.sebInfo") }}
                </h2>
                <div class="d-flex flex-wrap ga-2">
                    <v-chip
                        v-for="(info, index) in connection.sebInfoParts"
                        :key="index"
                        color="surface-light"
                        size="small"
                        variant="flat"
                    >
                        {{ info }}
                    </v-chip>
                </div>
            </div>

            <!-- indicators -->
            <template v-if="showIndicators">
                <v-divider />
                <div class="d-flex flex-column ga-1">
                    <h2
                        class="text-body-small font-weight-bold text-uppercase text-medium-emphasis"
                    >
                        {{ $t("monitoringDetails.info.indicators") }}
                    </h2>
                    <div
                        v-for="indicator in filteredIndicators"
                        :key="indicator.id"
                        class="d-flex align-center ga-3 py-2"
                    >
                        <v-sheet
                            color="background"
                            rounded="lg"
                            class="d-flex align-center justify-center flex-shrink-0"
                            height="30"
                            width="30"
                        >
                            <v-icon
                                :color="indicator.color"
                                :icon="indicator.icon"
                            />
                        </v-sheet>
                        <span class="flex-grow-1 text-body-medium">
                            {{ indicator.name }}
                        </span>
                        <span class="text-body-medium font-weight-bold">
                            {{ indicator.displayValue }}
                        </span>
                    </div>
                </div>
            </template>
        </div>

        <!-- actions -->
        <div class="flex-shrink-0">
            <v-divider />
            <div class="px-5 py-4 d-flex flex-column ga-2">
                <v-btn
                    block
                    color="black"
                    :disabled="isLockDisabled"
                    height="44"
                    prepend-icon="mdi-monitor-lock"
                    variant="outlined"
                    @click="handleLockClient"
                >
                    {{ $t("monitoringDetails.info.lock") }}
                </v-btn>
                <v-btn
                    block
                    color="black"
                    :disabled="isQuitDisabled"
                    height="44"
                    prepend-icon="mdi-backspace-outline"
                    variant="outlined"
                    @click="handleQuitClient"
                >
                    {{ $t("monitoringDetails.info.quit") }}
                </v-btn>
                <v-btn
                    block
                    color="error"
                    :disabled="isCancelDisabled"
                    height="44"
                    prepend-icon="mdi-cancel"
                    variant="flat"
                    @click="handleCancelClient"
                >
                    {{ $t("monitoringDetails.info.mark-cancelled") }}
                </v-btn>
            </div>
        </div>

        <v-dialog
            v-model="instructionConfirmDialog"
            max-width="600"
            :aria-labelledby="instructionConfirmDialogTitleId"
        >
            <InstructionConfirmDialog
                v-if="selectedAction"
                :title-id="instructionConfirmDialogTitleId"
                :exam-id="examId"
                :connection-tokens="[connectionToken]"
                :action="selectedAction"
                @close-instruction-confirm-dialog="
                    handleCloseInstructionConfirmDialog
                "
            />
        </v-dialog>
    </div>
</template>

<script setup lang="ts">
import { computed, type CSSProperties, nextTick, ref, useId, watch } from "vue";
import {
    VBtn,
    VCard,
    VChip,
    VDialog,
    VDivider,
    VIcon,
    VSheet,
} from "vuetify/components";

import SkippedRowsNotice from "@/components/widgets/entity-table/components/SkippedRowsNotice.vue";
import i18n from "@/i18n";
import {
    type ClientNotification,
    NOTIFICATION_TYPE,
    NOTIFICATION_TYPE_VALUES,
    type NotificationType,
} from "@/models/clientEvent.ts";
import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import { isKnownEnumValue } from "@/models/codecs.ts";
import {
    type ExamIndicator,
    INDICATOR_TYPE,
    INDICATOR_TYPE_VALUES,
    type IndicatorType,
} from "@/models/indicator.ts";
import {
    CLIENT_STATE,
    clientStateOf,
    CONNECTION_STATUS,
    DISPLAYED_CLIENT_STATE_VALUES,
    type DisplayedClientState,
    type SingleConnection,
} from "@/models/monitoringConnection.ts";
import type { SkippedRow } from "@/models/types.ts";
import { useConfirmNotificationMutation } from "@/pages/(app)/monitoring/[examId]/client/[connectionToken]/api/useConfirmNotificationMutation.ts";
import InstructionConfirmDialog from "@/pages/(app)/monitoring/[examId]/client/components/InstructionConfirmDialog.vue";
import { MonitoringBulkActionEnum } from "@/pages/(app)/monitoring/[examId]/client/types.ts";
import { notify } from "@/services/notifications/notify.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import * as generalUtils from "@/utils/generalUtils.ts";
import {
    getConnectionStatusColor,
    getConnectionStatusLabel,
    NOTIFICATION_META,
} from "@/utils/monitoringUtils.ts";

const props = defineProps<{
    examId: number;
    connectionToken: string;
    connection: SingleConnection;
    notifications: ClientNotification[];
    // pending notifications the GUI couldn't read
    skippedNotifications: SkippedRow[];
    clientGroups: ClientGroupExisting[];
    indicators: ExamIndicator[];
}>();

// slightly larger, heavier client name than the M3 title-medium token
const clientNameStyle: CSSProperties = {
    fontSize: "1.125rem",
    fontWeight: 800,
};

//= ==============connection state behavior====================
type ConnectionStateBehavior = {
    wlan: boolean;
    battery: boolean;
    quit: boolean;
    lock: boolean;
    cancel: boolean;
};

const NO_BEHAVIOR: ConnectionStateBehavior = {
    wlan: false,
    battery: false,
    quit: false,
    lock: false,
    cancel: false,
};

const CONNECTED_BEHAVIOR: ConnectionStateBehavior = {
    wlan: true,
    battery: true,
    quit: true,
    lock: true,
    cancel: false,
};

const CLIENT_STATE_BEHAVIOR: Record<
    DisplayedClientState,
    ConnectionStateBehavior
> = {
    [CONNECTION_STATUS.UNDEFINED]: NO_BEHAVIOR,
    [CONNECTION_STATUS.CONNECTION_REQUESTED]: CONNECTED_BEHAVIOR,
    [CONNECTION_STATUS.READY]: CONNECTED_BEHAVIOR,
    [CONNECTION_STATUS.ACTIVE]: CONNECTED_BEHAVIOR,
    [CONNECTION_STATUS.CLOSED]: {
        wlan: false,
        battery: false,
        quit: false,
        lock: false,
        cancel: true,
    },
    [CLIENT_STATE.MISSING]: {
        wlan: true,
        battery: true,
        quit: false,
        lock: false,
        cancel: true,
    },
    [CONNECTION_STATUS.DISABLED]: NO_BEHAVIOR,
};

const CLIENT_STATE_ICONS: Record<DisplayedClientState, string> = {
    [CONNECTION_STATUS.UNDEFINED]: "mdi-chevron-right",
    [CONNECTION_STATUS.CONNECTION_REQUESTED]: "mdi-signal-distance-variant",
    [CONNECTION_STATUS.READY]: "mdi-check",
    [CONNECTION_STATUS.ACTIVE]: "mdi-check-underline",
    [CONNECTION_STATUS.CLOSED]: "mdi-close",
    [CONNECTION_STATUS.DISABLED]: "mdi-send-lock",
    [CLIENT_STATE.MISSING]: "mdi-signal-off",
};

//= ==============client info====================
const clientState = computed(() => clientStateOf(props.connection));

// a state this GUI doesn't know allows no action
const knownClientState = computed(() =>
    isKnownEnumValue(DISPLAYED_CLIENT_STATE_VALUES, clientState.value)
        ? clientState.value
        : undefined,
);

const currentBehavior = computed(() =>
    knownClientState.value === undefined
        ? NO_BEHAVIOR
        : CLIENT_STATE_BEHAVIOR[knownClientState.value],
);

const statusIcon = computed(() =>
    knownClientState.value === undefined
        ? "mdi-chevron-right"
        : CLIENT_STATE_ICONS[knownClientState.value],
);

//= ==============indicators====================
type IndicatorDisplay = { icon?: string; unit?: string; color?: string };

const INDICATOR_DISPLAY: Record<IndicatorType, IndicatorDisplay> = {
    [INDICATOR_TYPE.UNKNOWN]: {},
    [INDICATOR_TYPE.BATTERY_STATUS]: { icon: "mdi-battery", unit: "%" },
    [INDICATOR_TYPE.LAST_PING]: { icon: "mdi-pulse" },
    [INDICATOR_TYPE.ERROR_COUNT]: { icon: "mdi-alert-circle", color: "red" },
    [INDICATOR_TYPE.WARN_COUNT]: { icon: "mdi-alert", color: "orange" },
    [INDICATOR_TYPE.INFO_COUNT]: { icon: "mdi-information", color: "blue" },
    [INDICATOR_TYPE.WLAN_STATUS]: { icon: "mdi-wifi", color: "green" },
};

function indicatorDisplayOf(type: ExamIndicator["type"]): IndicatorDisplay {
    return isKnownEnumValue(INDICATOR_TYPE_VALUES, type)
        ? INDICATOR_DISPLAY[type]
        : {};
}

function formatIndicatorValue(
    type: ExamIndicator["type"],
    display: IndicatorDisplay,
    value?: number,
) {
    if (value === undefined) {
        return "";
    }
    if (type === INDICATOR_TYPE.LAST_PING) {
        return generalUtils.formatPing(value);
    }
    return `${value}${display.unit ?? ""}`;
}

const filteredIndicators = computed(() => {
    const behavior = currentBehavior.value;

    return props.indicators
        .filter((indicator) => {
            if (
                indicator.type === INDICATOR_TYPE.BATTERY_STATUS &&
                !behavior.battery
            ) {
                return false;
            }
            if (
                indicator.type === INDICATOR_TYPE.WLAN_STATUS &&
                !behavior.wlan
            ) {
                return false;
            }
            return true;
        })
        .map((indicator) => {
            const display = indicatorDisplayOf(indicator.type);
            const value = props.connection.indicatorValues.find(
                (indicatorValue) => indicatorValue.indicatorId === indicator.id,
            )?.value;

            return {
                id: indicator.id,
                name: indicator.name,
                icon: display.icon,
                color: display.color ?? indicator.color,
                displayValue: formatIndicatorValue(
                    indicator.type,
                    display,
                    value,
                ),
            };
        });
});

const showIndicators = computed(
    () =>
        filteredIndicators.value.length > 0 &&
        clientState.value !== CONNECTION_STATUS.CLOSED &&
        clientState.value !== CONNECTION_STATUS.DISABLED,
);

//= ==============instruction confirm dialog====================
const instructionConfirmDialog = ref(false);
const instructionConfirmDialogTitleId = useId();
const selectedAction = ref<MonitoringBulkActionEnum>();

const hasPendingLockScreen = computed(() =>
    props.notifications.some(
        (notification) =>
            notification.notificationType === NOTIFICATION_TYPE.LOCK_SCREEN,
    ),
);

const isLockDisabled = computed(
    () => hasPendingLockScreen.value || !currentBehavior.value.lock,
);
const isQuitDisabled = computed(() => !currentBehavior.value.quit);
const isCancelDisabled = computed(() => !currentBehavior.value.cancel);

function openInstructionConfirmDialog(action: MonitoringBulkActionEnum) {
    selectedAction.value = action;
    instructionConfirmDialog.value = true;
}

function handleLockClient() {
    openInstructionConfirmDialog(MonitoringBulkActionEnum.LOCK);
}

function handleQuitClient() {
    openInstructionConfirmDialog(MonitoringBulkActionEnum.QUIT);
}

function handleCancelClient() {
    openInstructionConfirmDialog(MonitoringBulkActionEnum.CANCEL);
}

function handleCloseInstructionConfirmDialog() {
    instructionConfirmDialog.value = false;
}

//= ==============pending notifications====================
const NOTIFICATION_TITLE_I18N_KEYS: Record<NotificationType, string> = {
    [NOTIFICATION_TYPE.RAISE_HAND]: "monitoringDetails.main.raiseHand",
    [NOTIFICATION_TYPE.LOCK_SCREEN]: "monitoringDetails.main.lockScreen",
};

const NOTIFICATION_CONFIRM_I18N_KEYS: Record<NotificationType, string> = {
    [NOTIFICATION_TYPE.RAISE_HAND]: "monitoringDetails.main.resolveRaiseHand",
    [NOTIFICATION_TYPE.LOCK_SCREEN]: "monitoringDetails.main.unlockScreen",
};

type NotificationCard = {
    id: number;
    icon: string;
    title: string;
    text?: string;
    // only a notification this GUI knows can be confirmed
    confirmLabel?: string;
};

const notificationsRef = ref<HTMLElement>();

const notificationCards = computed(() =>
    props.notifications.map(
        ({ id, notificationType, text }): NotificationCard => {
            const title = enumValueLabel(
                NOTIFICATION_TYPE_VALUES,
                notificationType,
                (known) => i18n.global.t(NOTIFICATION_TITLE_I18N_KEYS[known]),
            );
            if (!isKnownEnumValue(NOTIFICATION_TYPE_VALUES, notificationType)) {
                return { id, icon: "mdi-bell-alert", title, text };
            }
            return {
                id,
                icon: NOTIFICATION_META[notificationType].icon,
                title,
                text,
                confirmLabel: i18n.global.t(
                    NOTIFICATION_CONFIRM_I18N_KEYS[notificationType],
                ),
            };
        },
    ),
);

const hasNotifications = computed(
    () =>
        props.notifications.length > 0 || props.skippedNotifications.length > 0,
);

// scroll a freshly arrived notification into view within the panel
watch(
    () => props.notifications.length,
    (count, previousCount) => {
        if (count > previousCount) {
            nextTick(() => {
                notificationsRef.value?.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                });
            });
        }
    },
);

const {
    mutate: confirmNotification,
    isPending: isConfirmPending,
    variables: confirmingNotification,
} = useConfirmNotificationMutation();

function isConfirming(notificationId: number) {
    return (
        isConfirmPending.value &&
        confirmingNotification.value?.notificationId === notificationId
    );
}

function handleConfirmNotification(card: NotificationCard) {
    confirmNotification(
        {
            examId: props.examId,
            connectionToken: props.connectionToken,
            notificationId: card.id,
        },
        {
            onError: (error) =>
                notify.serverError(error, {
                    contextLabel: "monitoring.confirmNotification",
                }),
        },
    );
}
</script>
