import { z } from "zod";

import type { GetMonitoringExamListDataData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import {
    zClientInstruction,
    zClientMonitoringDataView,
    zClientStatesData,
    zClientStaticData,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import {
    isKnownEnumValue,
    requiredInt,
    requiredString,
    tolerantEnum,
} from "@/models/codecs.ts";
import type { SkippedRow } from "@/models/types.ts";

const connectionStatusWire = zClientMonitoringDataView.shape.st.unwrap();
const connectionStatusSchema = tolerantEnum(connectionStatusWire);

export const CONNECTION_STATUS = connectionStatusWire.enum;
export const CONNECTION_STATUS_VALUES = connectionStatusWire.options;
export type ConnectionStatus = (typeof CONNECTION_STATUS_VALUES)[number];

// What the monitoring filters (show-states) and counts (the overview's client states) clients by: a
// connection status, or MISSING for a client whose ping is missing, which the backend keeps as a
// flag next to the status.
const clientStateWire = zClientStatesData.keyof().exclude(["total"]);
export const CLIENT_STATE = clientStateWire.enum;
export const CLIENT_STATE_VALUES = clientStateWire.options;
export type ClientState = (typeof CLIENT_STATE_VALUES)[number];

// the bits of a monitoring row's notification flags (nf) the GUI shows
const NOTIFICATION_FLAG = {
    MISSING_PING: 1,
    PENDING_LOCK_SCREEN: 2,
    PENDING_RAISE_HAND: 32,
} as const;

// The backend writes the status of every connection, the wire marks it optional.
const requiredConnectionStatus = z.codec(
    connectionStatusSchema.optional(),
    connectionStatusSchema.out,
    {
        decode: (status, ctx) => {
            if (status === undefined) {
                ctx.issues.push({
                    code: "custom",
                    message: "Monitoring connection is missing its status",
                    input: status,
                });
                return z.NEVER;
            }
            return status;
        },
        encode: (status, ctx) => {
            if (isKnownEnumValue(CONNECTION_STATUS_VALUES, status)) {
                return status;
            }
            ctx.issues.push({
                code: "custom",
                message: `Can't write the connection status "${status}", which this version of the GUI doesn't know`,
                input: status,
            });
            return z.NEVER;
        },
    },
);

// a row of the polled monitoring list: what changes while a client is connected
export const monitoringConnectionSchema = zClientMonitoringDataView
    .pick({ nf: true, iv: true })
    .extend({
        id: requiredInt(
            zClientMonitoringDataView.shape.id,
            "Monitoring connection is missing its id",
        ),
        st: requiredConnectionStatus,
    });
export type MonitoringConnection = z.infer<typeof monitoringConnectionSchema>;

// what a client sent when it connected: its name (user session), SEB and client groups
export const staticClientDataSchema = zClientStaticData
    .pick({ examUserSessionId: true, seb_info: true, cg: true })
    .extend({
        id: requiredInt(
            zClientStaticData.shape.id,
            "Static client data is missing its connection id",
        ),
        connectionToken: requiredString(
            zClientStaticData.shape.connectionToken,
            "Static client data is missing its connection token",
        ),
    });
export type StaticClientData = z.infer<typeof staticClientDataSchema>;

// the parts of a client's static data the clients table shows
export const toClientStaticInfo = (staticData: StaticClientData) => ({
    connectionToken: staticData.connectionToken,
    sessionName: staticData.examUserSessionId,
    sebInfo: staticData.seb_info,
    clientGroupIds: staticData.cg ?? [],
});
type ClientStaticInfo = ReturnType<typeof toClientStaticInfo>;

// an indicator's value: a number, or the text the backend formatted when it isn't one
const toIndicatorValue = (formattedValue: string) => {
    const value = Number(formattedValue);
    return Number.isNaN(value) ? formattedValue : value;
};

// a SEB client in the monitoring clients table: its connection's live data and its static data
export const toMonitoringClient = (
    connection: MonitoringConnection,
    staticInfo: ClientStaticInfo,
) => {
    const flags = connection.nf ?? 0;
    return {
        id: connection.id,
        connectionToken: staticInfo.connectionToken,
        sessionName: staticInfo.sessionName,
        sebInfo: staticInfo.sebInfo,
        clientGroupIds: staticInfo.clientGroupIds,
        status: connection.st,
        missingPing: (flags & NOTIFICATION_FLAG.MISSING_PING) > 0,
        pendingLockScreen: (flags & NOTIFICATION_FLAG.PENDING_LOCK_SCREEN) > 0,
        pendingRaiseHand: (flags & NOTIFICATION_FLAG.PENDING_RAISE_HAND) > 0,
        // indicator id -> its value
        indicatorValues: Object.fromEntries(
            Object.entries(connection.iv ?? {}).map(
                ([indicatorId, formattedValue]) => [
                    indicatorId,
                    toIndicatorValue(formattedValue),
                ],
            ),
        ),
    };
};
export type MonitoringClient = ReturnType<typeof toMonitoringClient>;

export type MonitoringClients = {
    clients: MonitoringClient[];
    skipped: SkippedRow[];
};

// the show-* request headers of the monitoring clients list
export type MonitoringClientsFilter = NonNullable<
    GetMonitoringExamListDataData["headers"]
>;

// the state a client shows: MISSING while its ping is missing, its connection status otherwise
export type DisplayedClientState = ConnectionStatus | ClientState;
export const DISPLAYED_CLIENT_STATE_VALUES = [
    ...CONNECTION_STATUS_VALUES,
    CLIENT_STATE.MISSING,
];
export const clientStateOf = (client: MonitoringClient) =>
    client.missingPing ? CLIENT_STATE.MISSING : client.status;

// the instructions the GUI registers for SEB clients
const clientInstructionTypeWire = zClientInstruction.shape.type.extract([
    "SEB_QUIT",
    "SEB_FORCE_LOCK_SCREEN",
]);
export const CLIENT_INSTRUCTION_TYPE = clientInstructionTypeWire.enum;

export const clientInstructionSchema = zClientInstruction
    .pick({ examId: true, connectionToken: true, attributes: true })
    .extend({ type: clientInstructionTypeWire });
export type ClientInstruction = z.infer<typeof clientInstructionSchema>;

// the clients an action (an instruction, unlocking screens, disabling connections) applies to
export type ClientActionTarget = {
    examId: number;
    connectionTokens: readonly string[];
};
