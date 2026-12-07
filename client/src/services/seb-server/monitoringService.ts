import {
    disableConnection as disableConnectionSdk,
    exportEvents as exportEventsSdk,
    getExamMonitorings as getExamMonitoringsSdk,
    getFinishedExamsPage as getFinishedExamsPageSdk,
    getMonitoringExamListData as getMonitoringExamListDataSdk,
    getMonitoringStaticClientData as getMonitoringStaticClientDataSdk,
    getOverviewData as getOverviewDataSdk,
    quitAllActiveSebClients as quitAllActiveSebClientsSdk,
    registerInstruction as registerInstructionSdk,
    unlockScreens as unlockScreensSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import type {
    GetExamMonitoringsData,
    GetFinishedExamsPageData,
} from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type ExamPage,
    examPageSchema,
    type FinishedExamPage,
    finishedExamPageSchema,
} from "@/models/exam.ts";
import {
    type ClientActionTarget,
    type ClientInstruction,
    clientInstructionSchema,
    type MonitoringClient,
    type MonitoringClients,
    type MonitoringClientsFilter,
    monitoringConnectionSchema,
    staticClientDataSchema,
    toClientStaticInfo,
    toMonitoringClient,
} from "@/models/monitoringConnection.ts";
import {
    type MonitoringOverview,
    monitoringOverviewSchema,
} from "@/models/monitoringOverview.ts";
import {
    ClientEventResponse,
    ClientNotification,
    SingleConnection,
} from "@/models/seb-server/monitoring";
import { OptionalParGetMonitoringClientLogs } from "@/models/seb-server/optionalParamters";
import * as apiService from "@/services/apiService";
import {
    decodePage,
    decodeRows,
    decodeWire,
    encodeWire,
} from "@/services/errors/wireCodec.ts";

const baseUrl: string = "/monitoring";
const clientEventUrl: string = "/seb-client-event";

export const getRunningExams = (
    query?: GetExamMonitoringsData["query"],
): Promise<ExamPage> =>
    getExamMonitoringsSdk({ client, query }).then(({ data, config }) =>
        decodePage(examPageSchema, data, config),
    );

export const getFinishedExams = (
    query?: GetFinishedExamsPageData["query"],
): Promise<FinishedExamPage> =>
    getFinishedExamsPageSdk({ client, query }).then(({ data, config }) =>
        decodePage(finishedExamPageSchema, data, config),
    );

export const getMonitoringOverview = (
    examId: number,
): Promise<MonitoringOverview> =>
    getOverviewDataSdk({ client, path: { modelId: examId } }).then(
        ({ data, config }) =>
            decodeWire(monitoringOverviewSchema, data, config),
    );

const getMonitoringConnections = (
    examId: number,
    filter: MonitoringClientsFilter,
) =>
    getMonitoringExamListDataSdk({
        client,
        path: { modelId: examId },
        headers: filter,
    }).then(({ data, config }) =>
        decodeRows(
            monitoringConnectionSchema,
            data.monitoringConnectionData?.cons,
            config,
        ),
    );

const getStaticClientData = (examId: number, connectionIds: number[]) =>
    getMonitoringStaticClientDataSdk({
        client,
        path: { parentModelId: examId },
        body: { modelIds: connectionIds.join(",") },
    }).then(({ data, config }) =>
        decodeRows(
            staticClientDataSchema,
            data.staticClientConnectionData,
            config,
        ),
    );

// A client's static data (name, SEB, groups) changes only with its status, e.g. when it finishes
// the handshake. So a poll asks for it only for the clients that are new or changed their status
// since the clients it already knows, and keeps the static data of the others.
export const getMonitoringClients = async (
    examId: number,
    filter: MonitoringClientsFilter,
    knownClients: readonly MonitoringClient[] = [],
): Promise<MonitoringClients> => {
    const connections = await getMonitoringConnections(examId, filter);
    const knownById = new Map(
        knownClients.map((knownClient) => [knownClient.id, knownClient]),
    );
    const outdatedIds = new Set(
        connections.rows
            .filter(
                (connection) =>
                    knownById.get(connection.id)?.status !== connection.st,
            )
            .map((connection) => connection.id),
    );
    const freshStaticData =
        outdatedIds.size > 0
            ? await getStaticClientData(examId, [...outdatedIds])
            : { rows: [], skipped: [] };
    const freshById = new Map(
        freshStaticData.rows.map((staticData) => [
            staticData.id,
            toClientStaticInfo(staticData),
        ]),
    );

    const clients = connections.rows.flatMap((connection) => {
        const staticInfo = outdatedIds.has(connection.id)
            ? freshById.get(connection.id)
            : knownById.get(connection.id);
        return staticInfo ? [toMonitoringClient(connection, staticInfo)] : [];
    });
    return {
        clients,
        skipped: [...connections.skipped, ...freshStaticData.skipped],
    };
};

export const getSingleConnection = async (
    examId: string,
    connectionToken: string,
): Promise<SingleConnection> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/${examId}/${connectionToken}`,
            options: { _authType: "seb" },
        })
    ).data;

export const getSingleConnectionEvents = async (
    clientConnectionId: string,
    optionalParameters?: OptionalParGetMonitoringClientLogs,
): Promise<ClientEventResponse> =>
    (
        await apiService.getRequest({
            url: `${clientEventUrl}/search`,
            options: {
                _authType: "seb",
                params: {
                    ...optionalParameters,
                    clientConnectionId,
                },
            },
        })
    ).data;

export const exportExamLogs = (examId: number): Promise<Blob> =>
    exportEventsSdk({
        client,
        query: {
            examId,
            exportType: "CSV",
            includeExamDetails: true,
            includeConnectionDetails: true,
        },
    }).then(({ data }) => data);

// the backend takes the tokens of the clients to act on comma-separated
const joinConnectionTokens = (connectionTokens: readonly string[]) =>
    connectionTokens.join(",");

export const registerInstruction = ({
    connectionTokens,
    ...instruction
}: Omit<ClientInstruction, "connectionToken"> &
    ClientActionTarget): Promise<void> =>
    registerInstructionSdk({
        client,
        path: { parentModelId: instruction.examId },
        body: encodeWire(clientInstructionSchema, {
            ...instruction,
            connectionToken: joinConnectionTokens(connectionTokens),
        }),
    }).then(() => undefined);

export const quitAllSebClients = (examId: number): Promise<void> =>
    quitAllActiveSebClientsSdk({
        client,
        path: { parentModelId: examId },
    }).then(() => undefined);

export const getPendingNotifications = async (
    examId: string,
    connectionToken: string,
): Promise<ClientNotification[]> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/${examId}/notification/${connectionToken}`,
            options: { _authType: "seb" },
        })
    ).data;

export const confirmNotification = async (
    examId: string,
    notificationId: string,
    connectionToken: string,
): Promise<unknown> =>
    (
        await apiService.postRequest({
            url: `${baseUrl}/${examId}/notification/${notificationId}/${connectionToken}`,
            data: {},
            options: {
                _authType: "seb",
            },
        })
    ).status;

export const unlockScreens = ({
    examId,
    connectionTokens,
}: ClientActionTarget): Promise<void> =>
    unlockScreensSdk({
        client,
        path: { parentModelId: examId },
        body: { connectionToken: joinConnectionTokens(connectionTokens) },
    }).then(() => undefined);

export const disableConnections = ({
    examId,
    connectionTokens,
}: ClientActionTarget): Promise<void> =>
    disableConnectionSdk({
        client,
        path: { parentModelId: examId },
        body: { connectionToken: joinConnectionTokens(connectionTokens) },
    }).then(() => undefined);
