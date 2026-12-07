import type {
    ClientStatesData,
    ExamMonitoringOverviewData,
    MonitoringOverviewClientGroup,
    NotificationData,
} from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { ConnectionStatusEnum } from "@/models/seb-server/connectionStatusEnum.ts";
import type {
    ClientEvent,
    ClientNotification,
} from "@/models/seb-server/monitoring.ts";

import { notImplemented } from "../../utils/helpers.ts";

// bits of the `nf` field of a monitoring connection (see MonitoringClientsTable.vue)
export const NOTIFICATION_FLAGS = {
    MISSING: 1,
    LOCK_PENDING: 2,
    RAISE_HAND: 32,
} as const;

export type MockMonitoringConnection = {
    id: number;
    connectionToken: string;
    examUserSessionId: string;
    sebInfo: string;
    groupIds: number[];
    status: ConnectionStatusEnum;
    flags: number;
    // indicator id -> value
    indicatorValues: Record<number, number>;
};

export type MockIndicator = {
    id: number;
    examId: number;
    name: string;
    type: string;
    color?: string;
    thresholds: { value: number; color: string }[];
};

export const MONITORED_EXAM_ID = 9601;
export const MONITORED_EXAM_WITH_SPS_ID = 9602;
export const NOT_RUNNING_EXAM_ID = 9603;

export const MONITORED_EXAM = {
    id: MONITORED_EXAM_ID,
    institutionId: 11,
    externalId: "e2e-monitoring-quiz",
    lmsSetupId: 9101,
    quizName: "e2e-monitoring-exam",
    quizStartTime: "2026-01-12T08:00:00.000Z",
    quizEndTime: "2030-01-12T10:00:00.000Z",
    type: "BYOD",
    status: "RUNNING",
    supporter: [],
    additionalAttributes: { enableScreenProctoring: "false" },
};

export const MONITORED_EXAM_WITH_SPS = {
    ...MONITORED_EXAM,
    id: MONITORED_EXAM_WITH_SPS_ID,
    quizName: "e2e-monitoring-exam-sps",
    additionalAttributes: { enableScreenProctoring: "true" },
};

export const NOT_RUNNING_EXAM = {
    ...MONITORED_EXAM,
    id: NOT_RUNNING_EXAM_ID,
    quizName: "e2e-monitoring-exam-finished",
    status: "FINISHED",
};

export const BATTERY_INDICATOR_ID = 9801;
export const WLAN_INDICATOR_ID = 9802;

export const MONITORING_INDICATORS: MockIndicator[] = [
    {
        id: BATTERY_INDICATOR_ID,
        examId: MONITORED_EXAM_ID,
        name: "Battery",
        type: "BATTERY_STATUS",
        thresholds: [],
    },
    {
        id: WLAN_INDICATOR_ID,
        examId: MONITORED_EXAM_ID,
        name: "Wifi",
        type: "WLAN_STATUS",
        thresholds: [],
    },
];

export const ROOM_A_GROUP_ID = 9701;

// the overview the mock answers, with every field set the specs read
type MockOverviewClientGroup = Required<
    Omit<MonitoringOverviewClientGroup, "spsGroupUUID">
> &
    Pick<MonitoringOverviewClientGroup, "spsGroupUUID">;

type MockMonitoringOverview = ExamMonitoringOverviewData & {
    clientStates: Required<ClientStatesData>;
    clientGroups: MockOverviewClientGroup[];
    notifications: Required<NotificationData>;
};

// clientAmount and activeClients are counted from the connections in buildMonitoringOverview
export const MONITORING_CLIENT_GROUPS: Omit<
    MockOverviewClientGroup,
    "clientAmount" | "activeClients"
>[] = [
    {
        id: ROOM_A_GROUP_ID,
        name: "Room A",
        type: "IP_V4_RANGE",
        typeValue: "10.0.0.1 - 10.0.0.50",
    },
];

function connection(
    id: number,
    status: ConnectionStatusEnum,
    flags = 0,
    groupIds: number[] = [],
    indicatorValues: Record<number, number> = {},
): MockMonitoringConnection {
    return {
        id,
        connectionToken: `token-${id}`,
        examUserSessionId: `student-${id}`,
        // two SEB versions, so the clients can be sorted by their connection info
        sebInfo: id % 2 === 0 ? "SEB 3.5 (macOS)" : "SEB 3.9 (Windows)",
        groupIds,
        status,
        flags,
        indicatorValues,
    };
}

// one connection per state, plus a raised hand (8) and enough extra ones that every
// bulk action has at least three eligible clients: pending locks (7, 9, 10), closed (4, 11)
export const MONITORING_CONNECTIONS = [
    connection(1, ConnectionStatusEnum.CONNECTION_REQUESTED),
    connection(2, ConnectionStatusEnum.READY, 0, [ROOM_A_GROUP_ID]),
    connection(3, ConnectionStatusEnum.ACTIVE, 0, [ROOM_A_GROUP_ID], {
        [BATTERY_INDICATOR_ID]: 80,
        [WLAN_INDICATOR_ID]: 3,
    }),
    connection(4, ConnectionStatusEnum.CLOSED),
    connection(5, ConnectionStatusEnum.DISABLED),
    connection(6, ConnectionStatusEnum.MISSING, NOTIFICATION_FLAGS.MISSING),
    connection(
        7,
        ConnectionStatusEnum.ACTIVE,
        NOTIFICATION_FLAGS.LOCK_PENDING,
        [ROOM_A_GROUP_ID],
    ),
    connection(8, ConnectionStatusEnum.ACTIVE, NOTIFICATION_FLAGS.RAISE_HAND),
    connection(9, ConnectionStatusEnum.ACTIVE, NOTIFICATION_FLAGS.LOCK_PENDING),
    connection(10, ConnectionStatusEnum.READY, NOTIFICATION_FLAGS.LOCK_PENDING),
    connection(11, ConnectionStatusEnum.CLOSED),
];

// the app signature keys the clients of MONITORED_EXAM connected with, and their grants
export const ASK_KEY_NOT_GRANTED = "ask-key-not-granted";
export const ASK_KEY_GRANTED = "ask-key-granted";

export const ASK_KEYS = [
    { keyValue: ASK_KEY_NOT_GRANTED, connectionIds: [1, 2] },
    { keyValue: ASK_KEY_GRANTED, connectionIds: [3] },
];

export type MockAskGrant = { id: number; keyValue: string; tag: string };

export const ASK_GRANTS: MockAskGrant[] = [
    { id: 1, keyValue: ASK_KEY_GRANTED, tag: "Room A laptops" },
];

export const LOCK_MESSAGE = "Locked by the supervisor";
export const RAISE_HAND_TEXT = "I need help";

export function notification(
    connectionId: number,
    notificationType: "LOCK_SCREEN" | "RAISE_HAND",
    text: string,
): ClientNotification {
    return {
        // one notification per client and type, so the id can be derived
        id: connectionId * 10 + (notificationType === "LOCK_SCREEN" ? 1 : 2),
        clientConnectionId: connectionId,
        type: "NOTIFICATION",
        timestamp: 0,
        serverTime: 0,
        numericValue: 0,
        text,
        notificationType,
    };
}

// matches the flags: every pending lock and raised hand has its notification
export const MONITORING_NOTIFICATIONS = MONITORING_CONNECTIONS.flatMap((c) => [
    ...(c.flags & NOTIFICATION_FLAGS.LOCK_PENDING
        ? [notification(c.id, "LOCK_SCREEN", LOCK_MESSAGE)]
        : []),
    ...(c.flags & NOTIFICATION_FLAGS.RAISE_HAND
        ? [notification(c.id, "RAISE_HAND", RAISE_HAND_TEXT)]
        : []),
]);

const LOG_TYPES = ["INFO_LOG", "WARN_LOG", "ERROR_LOG"];

// log entries of the first connection, enough for a second page
// "log entry 1" is the oldest, every third entry is an error
export const CLIENT_EVENTS: ClientEvent[] = Array.from(
    { length: 12 },
    (_, index) => {
        const time = Date.UTC(2026, 0, 12, 8, index);
        return {
            id: 9901 + index,
            clientConnectionId: 1,
            institutionId: MONITORED_EXAM.institutionId,
            examId: MONITORED_EXAM_ID,
            examUserSessionId: "student-1",
            type: LOG_TYPES[index % 3],
            timestamp: time,
            serverTime: time,
            text: `log entry ${index + 1}`,
            value: "",
            numericValue: 0,
            notificationType: "",
        };
    },
);

export function connectionBySession(
    examUserSessionId: string,
): MockMonitoringConnection {
    return notImplemented(examUserSessionId);
}

export function connectionsInState(
    connections: MockMonitoringConnection[],
    status: ConnectionStatusEnum,
): MockMonitoringConnection[] {
    return connections.filter((c) => c.status === status);
}

export function buildMonitoringOverview(
    connections: MockMonitoringConnection[],
): MockMonitoringOverview {
    const count = (status: ConnectionStatusEnum) =>
        connectionsInState(connections, status).length;
    const flagged = (flag: number) =>
        connections.filter((c) => c.flags & flag).length;

    return {
        clientStates: {
            total: connections.length,
            CONNECTION_REQUESTED: count(
                ConnectionStatusEnum.CONNECTION_REQUESTED,
            ),
            READY: count(ConnectionStatusEnum.READY),
            ACTIVE: count(ConnectionStatusEnum.ACTIVE),
            DISABLED: count(ConnectionStatusEnum.DISABLED),
            MISSING: count(ConnectionStatusEnum.MISSING),
            CLOSED: count(ConnectionStatusEnum.CLOSED),
        },
        clientGroups: MONITORING_CLIENT_GROUPS.map((group) => {
            const members = connections.filter((c) =>
                c.groupIds.includes(group.id),
            );
            return {
                ...group,
                clientAmount: members.length,
                activeClients: connectionsInState(
                    members,
                    ConnectionStatusEnum.ACTIVE,
                ).length,
            };
        }),
        indicators: {},
        notifications: {
            total:
                flagged(NOTIFICATION_FLAGS.LOCK_PENDING) +
                flagged(NOTIFICATION_FLAGS.RAISE_HAND),
            LOCK_SCREEN: flagged(NOTIFICATION_FLAGS.LOCK_PENDING),
            RAISE_HAND: flagged(NOTIFICATION_FLAGS.RAISE_HAND),
        },
    };
}
