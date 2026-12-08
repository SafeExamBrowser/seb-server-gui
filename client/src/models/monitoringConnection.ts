import { z } from "zod";

import type { GetMonitoringExamListDataData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import {
    zClientConnection,
    zClientConnectionData,
    zClientInstruction,
    zClientMonitoringDataView,
    zClientStatesData,
    zClientStaticData,
    zIndicatorValue,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import {
    requiredInt,
    requiredString,
    requiredTolerantEnum,
    withUnknownValues,
} from "@/models/codecs.ts";
import type { SkippedRow } from "@/models/types.ts";

const connectionStatusWire = zClientMonitoringDataView.shape.st.unwrap();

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
const requiredConnectionStatus = requiredTolerantEnum(
    connectionStatusWire,
    "Monitoring connection is missing its status",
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

// The backend writes an indicator that has no value yet as NaN, which JSON can only hold as a string.
const indicatorValueCodec = z.codec(
    z.union([zIndicatorValue.shape.val.unwrap(), z.literal("NaN")]).optional(),
    z.number().optional(),
    {
        decode: (value) => (value === "NaN" ? undefined : value),
        encode: (value) => value,
    },
);

const singleConnectionWireSchema = zClientConnectionData
    .pick({ miss: true, cg: true })
    .extend({
        cdat: zClientConnection
            .pick({ examUserSessionId: true, seb_info: true })
            .extend({
                id: requiredInt(
                    zClientConnection.shape.id,
                    "Client connection is missing its id",
                ),
                status: requiredConnectionStatus,
            })
            .optional(),
        iVal: z
            .array(
                z.object({
                    id: requiredInt(
                        zIndicatorValue.shape.id,
                        "Indicator value is missing its indicator id",
                    ),
                    val: indicatorValueCodec,
                }),
            )
            .optional(),
    });

// a SEB client on its detail page: its connection, name, SEB, client groups and indicator values
export const singleConnectionSchema = z.codec(
    singleConnectionWireSchema,
    z.object({
        id: z.int(),
        sessionNameParts: z.array(z.string()),
        sebInfoParts: z.array(z.string()),
        status: withUnknownValues(connectionStatusWire),
        missingPing: z.boolean(),
        clientGroupIds: z.array(z.int()),
        indicatorValues: z.array(
            z.object({ indicatorId: z.int(), value: z.number().optional() }),
        ),
    }),
    {
        decode: ({ cdat, miss, cg, iVal }, ctx) => {
            if (cdat === undefined) {
                ctx.issues.push({
                    code: "custom",
                    message: "Single connection is missing its connection data",
                    input: cdat,
                });
                return z.NEVER;
            }
            return {
                id: cdat.id,
                sessionNameParts: (cdat.examUserSessionId ?? "")
                    .split("|")
                    .filter((part) => part.trim() !== ""),
                sebInfoParts: (cdat.seb_info ?? "")
                    .split(",")
                    .map((part) => part.trim())
                    .filter((part) => part !== ""),
                status: cdat.status,
                missingPing: miss ?? false,
                clientGroupIds: cg ?? [],
                indicatorValues: (iVal ?? []).map(({ id, val }) => ({
                    indicatorId: id,
                    value: val,
                })),
            };
        },
        encode: (connection, ctx) => {
            ctx.issues.push({
                code: "custom",
                message: "A single connection is read-only",
                input: connection,
            });
            return z.NEVER;
        },
    },
);
export type SingleConnection = z.infer<typeof singleConnectionSchema>;

// the state a client shows: MISSING while its ping is missing, its connection status otherwise
export type DisplayedClientState = ConnectionStatus | ClientState;
export const DISPLAYED_CLIENT_STATE_VALUES = [
    ...CONNECTION_STATUS_VALUES,
    CLIENT_STATE.MISSING,
];
export const clientStateOf = (
    client: Pick<MonitoringClient, "missingPing" | "status">,
) => (client.missingPing ? CLIENT_STATE.MISSING : client.status);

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
