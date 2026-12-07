import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import { type Exam, EXAM_STATUS } from "@/models/exam.ts";
import { ConnectionStatusEnum } from "@/models/seb-server/connectionStatusEnum.ts";
import { NotificationEnum } from "@/models/seb-server/monitoringEnums.ts";
import { useMonitoringStore } from "@/stores/seb-server/monitoringStore.ts";
import * as generalUtils from "@/utils/generalUtils.ts";

const connectionStatusColors: Record<ConnectionStatusEnum, string> = {
    [ConnectionStatusEnum.UNDEFINED]: "#9e9e9e",
    [ConnectionStatusEnum.CONNECTION_REQUESTED]: "#9fd8a3",
    [ConnectionStatusEnum.READY]: "#5fce67",
    [ConnectionStatusEnum.ACTIVE]: "#2a8f5d",
    [ConnectionStatusEnum.CLOSED]: "#7fc6db",
    [ConnectionStatusEnum.DISABLED]: "#9e9e9e",
    [ConnectionStatusEnum.MISSING]: "#ef5350",
};

export const NOTIFICATION_META: Record<
    NotificationEnum,
    { icon: string; color: string; background: string }
> = {
    [NotificationEnum.RAISE_HAND]: {
        icon: "mdi-hand-back-right",
        color: "#1565C0",
        background: "#E3F2FD",
    },
    [NotificationEnum.LOCK_SCREEN]: {
        icon: "mdi-monitor-lock",
        color: "#F9A825",
        background: "#FFF8E1",
    },
};

export const CONNECTION_STATUS_DISPLAY_ORDER = [
    ConnectionStatusEnum.CONNECTION_REQUESTED,
    ConnectionStatusEnum.READY,
    ConnectionStatusEnum.ACTIVE,
    ConnectionStatusEnum.CLOSED,
    ConnectionStatusEnum.DISABLED,
    ConnectionStatusEnum.MISSING,
] as const;

const CONNECTION_STATUS_LABEL_I18N_KEYS: Record<ConnectionStatusEnum, string> =
    {
        [ConnectionStatusEnum.UNDEFINED]: "UNDEFINED",
        [ConnectionStatusEnum.CONNECTION_REQUESTED]: "CONNECTION_REQUESTED",
        [ConnectionStatusEnum.READY]: "READY",
        [ConnectionStatusEnum.ACTIVE]: "ACTIVE",
        [ConnectionStatusEnum.DISABLED]: "DISABLED",
        [ConnectionStatusEnum.MISSING]: "MISSING",
        [ConnectionStatusEnum.CLOSED]: "CLOSED",
    };

export function getConnectionStatusLabel(status: string): string {
    const connectionStatus =
        generalUtils.findEnumValue(ConnectionStatusEnum, status) ??
        ConnectionStatusEnum.UNDEFINED;

    return generalUtils.translate(
        CONNECTION_STATUS_LABEL_I18N_KEYS[connectionStatus],
    );
}

export function getConnectionStatusColor(status: string): string {
    const connectionStatus = generalUtils.findEnumValue(
        ConnectionStatusEnum,
        status,
    );

    if (connectionStatus == null) {
        return connectionStatusColors[ConnectionStatusEnum.UNDEFINED];
    }

    return connectionStatusColors[connectionStatus];
}

export function isMonitoringDisabled(exam?: Exam): boolean {
    return (
        exam?.status !== EXAM_STATUS.RUNNING &&
        exam?.status !== EXAM_STATUS.TEST_RUN
    );
}

export function getMonitoringDisabledWarningText(exam?: Exam): string {
    if (exam === undefined) {
        return generalUtils.translate("monitoringOverview.warning.notExist");
    }

    if (exam.status !== EXAM_STATUS.RUNNING) {
        return generalUtils.translate("monitoringOverview.warning.notRunning");
    }

    return "";
}

export function extractClientGroupNames(
    clientGroupIds: number[],
): ClientGroupExisting[] {
    const clientGroups: ClientGroupExisting[] = [];
    for (let i = 0; i < clientGroupIds.length; i++) {
        const clientGroup = useMonitoringStore().clientGroups.find(
            (clientGroup) => clientGroup.id === clientGroupIds[i],
        );

        if (clientGroup != null) {
            clientGroups.push(clientGroup);
        }
    }

    return clientGroups;
}
