import { computed, type Ref } from "vue";

import { isKnownEnumValue } from "@/models/codecs.ts";
import {
    CONNECTION_STATUS,
    CONNECTION_STATUS_VALUES,
    type MonitoringClient,
} from "@/models/monitoringConnection.ts";
import { MonitoringBulkActionEnum } from "@/pages/(app)/monitoring/[examId]/client/types.ts";
import { useMonitoringStore } from "@/pages/(app)/monitoring/[examId]/composables/store/useMonitoringStore.ts";
import { GUIAction, useAbilities } from "@/services/ability.ts";

export const BULK_ACTION_DISPLAY_ORDER = [
    MonitoringBulkActionEnum.LOCK,
    MonitoringBulkActionEnum.UNLOCK,
    MonitoringBulkActionEnum.QUIT,
    MonitoringBulkActionEnum.CANCEL,
] as const;

const QUIT_STATUSES = [
    CONNECTION_STATUS.ACTIVE,
    CONNECTION_STATUS.READY,
    CONNECTION_STATUS.CONNECTION_REQUESTED,
];

const LOCK_STATUSES = [CONNECTION_STATUS.ACTIVE, CONNECTION_STATUS.READY];

export function isBulkActionEligible(
    action: MonitoringBulkActionEnum,
    client: MonitoringClient,
): boolean {
    switch (action) {
        case MonitoringBulkActionEnum.LOCK:
            return (
                !client.missingPing &&
                isKnownEnumValue(LOCK_STATUSES, client.status) &&
                !client.pendingLockScreen
            );
        case MonitoringBulkActionEnum.UNLOCK:
            return client.pendingLockScreen;
        case MonitoringBulkActionEnum.QUIT:
            return (
                !client.missingPing &&
                isKnownEnumValue(QUIT_STATUSES, client.status)
            );
        case MonitoringBulkActionEnum.CANCEL:
            return (
                client.status === CONNECTION_STATUS.CLOSED ||
                (client.missingPing &&
                    isKnownEnumValue(CONNECTION_STATUS_VALUES, client.status))
            );
    }
}

export const SELECTION_EASE = "cubic-bezier(0.4, 0, 0.2, 1)";

// The selection column keeps a constant width; MonitoringClientsTable slides
// the whole table left by this amount while no action is armed. Animating a
// single margin is much cheaper than animating the column width, which would
// re-layout every row on every frame.
export const SELECTION_COLUMN_WIDTH = 52;

export const SELECTION_CELL_STYLE = {
    width: `${SELECTION_COLUMN_WIDTH}px`,
    padding: "0 0 0 12px",
    overflow: "hidden",
    whiteSpace: "nowrap",
};

// rowIndex staggers the checkboxes so they cascade in top to bottom; only
// transform and opacity animate, so the table layout is never touched.
export function selectionCellInnerStyle(active: boolean, rowIndex: number) {
    const delay = `${Math.min(rowIndex, 12) * 25}ms`;
    return {
        width: "40px",
        opacity: active ? 1 : 0,
        transform: active
            ? "translateX(0) scale(1)"
            : "translateX(-12px) scale(0.5)",
        transition: `transform 0.28s ${SELECTION_EASE} ${delay}, opacity 0.22s ease ${delay}`,
    };
}

// the selection for the bulk actions among the displayed clients
export function useMonitoringClientsActions(
    displayedClients: Readonly<Ref<MonitoringClient[]>>,
) {
    const monitoringStore = useMonitoringStore();
    const ability = useAbilities();

    const armedAction = computed(() => monitoringStore.armedBulkAction);

    const availableActions = computed(() =>
        BULK_ACTION_DISPLAY_ORDER.filter((action) => {
            if (
                action === MonitoringBulkActionEnum.QUIT &&
                !ability.canDo(GUIAction.QUIT_CLIENTS)
            ) {
                return false;
            }
            return displayedClients.value.some((row) =>
                isBulkActionEligible(action, row),
            );
        }),
    );

    const eligibleRows = computed(() => {
        const action = armedAction.value;
        if (action == null) {
            return [];
        }
        return displayedClients.value.filter((row) =>
            isBulkActionEligible(action, row),
        );
    });

    // Rows can lose eligibility while an action is armed (live refresh), so
    // the selection is always intersected with the currently eligible rows.
    const selectedEligibleRows = computed(() =>
        eligibleRows.value.filter((row) =>
            monitoringStore.selectedMonitoringIds.includes(row.id),
        ),
    );

    const allEligibleSelected = computed(
        () =>
            eligibleRows.value.length > 0 &&
            selectedEligibleRows.value.length === eligibleRows.value.length,
    );

    const someEligibleSelected = computed(
        () => selectedEligibleRows.value.length > 0,
    );

    function arm(action: MonitoringBulkActionEnum) {
        monitoringStore.selectedMonitoringIds = [];
        monitoringStore.armedBulkAction = action;
    }

    function disarm() {
        monitoringStore.armedBulkAction = undefined;
        monitoringStore.selectedMonitoringIds = [];
    }

    function isRowEligible(row: MonitoringClient): boolean {
        const action = armedAction.value;
        if (action == null) {
            return false;
        }
        return isBulkActionEligible(action, row);
    }

    function isRowSelected(row: MonitoringClient): boolean {
        return (
            isRowEligible(row) &&
            monitoringStore.selectedMonitoringIds.includes(row.id)
        );
    }

    function toggleRowSelection(row: MonitoringClient) {
        if (!isRowEligible(row)) {
            return;
        }
        const selected = monitoringStore.selectedMonitoringIds;
        monitoringStore.selectedMonitoringIds = selected.includes(row.id)
            ? selected.filter((id) => id !== row.id)
            : [...selected, row.id];
    }

    function toggleSelectAll(value: boolean) {
        monitoringStore.selectedMonitoringIds = value
            ? eligibleRows.value.map((row) => row.id)
            : [];
    }

    return {
        armedAction,
        availableActions,
        eligibleRows,
        selectedEligibleRows,
        allEligibleSelected,
        someEligibleSelected,
        arm,
        disarm,
        isRowEligible,
        isRowSelected,
        toggleRowSelection,
        toggleSelectAll,
    };
}
