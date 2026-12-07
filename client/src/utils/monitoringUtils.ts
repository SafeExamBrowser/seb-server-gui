import {
    NOTIFICATION_TYPE,
    type NotificationType,
} from "@/models/clientEvent.ts";
import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import { isKnownEnumValue } from "@/models/codecs.ts";
import { type Exam, EXAM_STATUS } from "@/models/exam.ts";
import {
    CLIENT_STATE,
    CONNECTION_STATUS,
    DISPLAYED_CLIENT_STATE_VALUES,
    type DisplayedClientState,
} from "@/models/monitoringConnection.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import * as generalUtils from "@/utils/generalUtils.ts";

const clientStateColors: Record<DisplayedClientState, string> = {
    [CONNECTION_STATUS.UNDEFINED]: "#9e9e9e",
    [CONNECTION_STATUS.CONNECTION_REQUESTED]: "#9fd8a3",
    [CONNECTION_STATUS.READY]: "#5fce67",
    [CONNECTION_STATUS.ACTIVE]: "#2a8f5d",
    [CONNECTION_STATUS.CLOSED]: "#7fc6db",
    [CONNECTION_STATUS.DISABLED]: "#9e9e9e",
    [CLIENT_STATE.MISSING]: "#ef5350",
};

export const NOTIFICATION_META: Record<
    NotificationType,
    { icon: string; color: string; background: string }
> = {
    [NOTIFICATION_TYPE.RAISE_HAND]: {
        icon: "mdi-hand-back-right",
        color: "#1565C0",
        background: "#E3F2FD",
    },
    [NOTIFICATION_TYPE.LOCK_SCREEN]: {
        icon: "mdi-monitor-lock",
        color: "#F9A825",
        background: "#FFF8E1",
    },
};

export const CLIENT_STATE_DISPLAY_ORDER = [
    CLIENT_STATE.CONNECTION_REQUESTED,
    CLIENT_STATE.READY,
    CLIENT_STATE.ACTIVE,
    CLIENT_STATE.CLOSED,
    CLIENT_STATE.DISABLED,
    CLIENT_STATE.MISSING,
] as const;

const CLIENT_STATE_LABEL_I18N_KEYS: Record<DisplayedClientState, string> = {
    [CONNECTION_STATUS.UNDEFINED]: "UNDEFINED",
    [CONNECTION_STATUS.CONNECTION_REQUESTED]: "CONNECTION_REQUESTED",
    [CONNECTION_STATUS.READY]: "READY",
    [CONNECTION_STATUS.ACTIVE]: "ACTIVE",
    [CONNECTION_STATUS.DISABLED]: "DISABLED",
    [CLIENT_STATE.MISSING]: "MISSING",
    [CONNECTION_STATUS.CLOSED]: "CLOSED",
};

export function getConnectionStatusLabel(status: string): string {
    return enumValueLabel(DISPLAYED_CLIENT_STATE_VALUES, status, (known) =>
        generalUtils.translate(CLIENT_STATE_LABEL_I18N_KEYS[known]),
    );
}

export function getConnectionStatusColor(status: string): string {
    if (!isKnownEnumValue(DISPLAYED_CLIENT_STATE_VALUES, status)) {
        return clientStateColors[CONNECTION_STATUS.UNDEFINED];
    }

    return clientStateColors[status];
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

export function findClientGroups(
    clientGroupIds: number[],
    examClientGroups: ClientGroupExisting[],
) {
    return clientGroupIds.flatMap(
        (clientGroupId) =>
            examClientGroups.find(
                (clientGroup) => clientGroup.id === clientGroupId,
            ) ?? [],
    );
}
