import {
    exportEvents as exportEventsSdk,
    getExamMonitorings as getExamMonitoringsSdk,
    getFinishedExamsPage as getFinishedExamsPageSdk,
    getOverviewData as getOverviewDataSdk,
    quitAllActiveSebClients as quitAllActiveSebClientsSdk,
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
    type MonitoringOverview,
    monitoringOverviewSchema,
} from "@/models/monitoringOverview.ts";
import { ClientInstruction } from "@/models/seb-server/clientInstruction";
import {
    ClientEventResponse,
    ClientNotification,
    MonitoringConnections,
    MonitoringStaticClientData,
    SingleConnection,
} from "@/models/seb-server/monitoring";
import { MonitoringConnectionHeaders } from "@/models/seb-server/monitoring";
import { MonitoringHeaderEnum } from "@/models/seb-server/monitoringEnums";
import { OptionalParGetMonitoringClientLogs } from "@/models/seb-server/optionalParamters";
import * as apiService from "@/services/apiService";
import { decodePage, decodeWire } from "@/services/errors/wireCodec.ts";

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

export const getConnections = async (
    examId: string,
    additionalHeaders: MonitoringConnectionHeaders,
): Promise<MonitoringConnections> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/connections/${examId}`,
            options: {
                _authType: "seb",
                headers: {
                    "show-all":
                        additionalHeaders[MonitoringHeaderEnum.SHOW_ALL],
                    "show-client-groups":
                        additionalHeaders[
                            MonitoringHeaderEnum.SHOW_CLIENT_GROUPS
                        ],
                    "show-states":
                        additionalHeaders[MonitoringHeaderEnum.SHOW_STATES],
                    "show-notifications":
                        additionalHeaders[
                            MonitoringHeaderEnum.SHOW_NOTIFCATION
                        ],
                    "show-indicators":
                        additionalHeaders[MonitoringHeaderEnum.SHOW_INDICATORS],
                },
            },
        })
    ).data;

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

export const getStaticClientData = async (
    examId: string,
    modelIds: string,
): Promise<MonitoringStaticClientData> =>
    (
        await apiService.postRequest({
            url: `${baseUrl}/${examId}/static-client-data`,
            data: { modelIds },
            options: {
                _authType: "seb",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            },
        })
    ).data;

export const registerInstruction = async (
    examId: string,
    clientInstruction: ClientInstruction,
): Promise<number> =>
    (
        await apiService.postRequest({
            url: `${baseUrl}/${examId}/instruction`,
            data: clientInstruction,
            options: {
                _authType: "seb",
                headers: {
                    "Content-Type": "application/json",
                },
            },
        })
    ).status;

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

export const unlockScreens = async (
    examId: string,
    connectionToken: string,
): Promise<unknown> =>
    (
        await apiService.postRequest({
            url: `${baseUrl}/${examId}/notification/unlock-screens`,
            data: { connectionToken },
            options: { _authType: "seb" },
        })
    ).status;

export const disableConnections = async (
    examId: string,
    connectionToken: string,
): Promise<unknown> =>
    (
        await apiService.postRequest({
            url: `${baseUrl}/${examId}/disable-connection`,
            data: { connectionToken },
            options: { _authType: "seb" },
        })
    ).status;
