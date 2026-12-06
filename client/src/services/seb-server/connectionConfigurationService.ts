import {
    activateSebClientConfig as activateSebClientConfigSdk,
    createSebClientConfig as createSebClientConfigSdk,
    deactivateSebClientConfig as deactivateSebClientConfigSdk,
    deleteSebClientConfig as deleteSebClientConfigSdk,
    downloadSebConfig as downloadSebConfigSdk,
    editSebClientConfig as editSebClientConfigSdk,
    getActiveSebClientConfigs as getActiveSebClientConfigsSdk,
    getSebClientConfigById as getSebClientConfigByIdSdk,
    getSebClientConfigNames as getSebClientConfigNamesSdk,
    getSebClientConfigs as getSebClientConfigsSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import type {
    GetActiveSebClientConfigsData,
    GetSebClientConfigNamesData,
    GetSebClientConfigsData,
} from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type ConnectionConfiguration,
    type ConnectionConfigurationCreateRequest,
    connectionConfigurationCreateSchema,
    type ConnectionConfigurationEditRequest,
    connectionConfigurationEditSchema,
    type ConnectionConfigurationName,
    connectionConfigurationNameSchema,
    type ConnectionConfigurationPage,
    connectionConfigurationPageSchema,
    connectionConfigurationSchema,
} from "@/models/connectionConfiguration.ts";
import { throwOnEntityProcessingErrors } from "@/services/errors/entityProcessingReport.ts";
import {
    decodePage,
    decodeRows,
    decodeWire,
    encodeWire,
} from "@/services/errors/wireCodec.ts";

export const getConnectionConfigurations = (
    query?: GetSebClientConfigsData["query"],
): Promise<ConnectionConfigurationPage> =>
    getSebClientConfigsSdk({ client, query }).then(({ data, config }) =>
        decodePage(connectionConfigurationPageSchema, data, config),
    );

export const getActiveConnectionConfigurations = (
    query?: GetActiveSebClientConfigsData["query"],
): Promise<ConnectionConfiguration[]> =>
    getActiveSebClientConfigsSdk({ client, query }).then(
        ({ data, config }) =>
            decodePage(connectionConfigurationPageSchema, data, config)
                .content ?? [],
    );

export const getConnectionConfigurationById = (
    modelId: string,
): Promise<ConnectionConfiguration> =>
    getSebClientConfigByIdSdk({
        client,
        path: { modelId },
    }).then(({ data, config }) =>
        decodeWire(connectionConfigurationSchema, data, config),
    );

export const getConnectionConfigurationNames = (
    query?: GetSebClientConfigNamesData["query"],
): Promise<ConnectionConfigurationName[]> =>
    getSebClientConfigNamesSdk({ client, query }).then(
        ({ data, config }) =>
            decodeRows(connectionConfigurationNameSchema, data, config).rows,
    );

export const createConnectionConfiguration = (
    body: ConnectionConfigurationCreateRequest,
): Promise<ConnectionConfiguration> =>
    createSebClientConfigSdk({
        client,
        body: encodeWire(connectionConfigurationCreateSchema, body),
    }).then(({ data, config }) =>
        decodeWire(connectionConfigurationSchema, data, config),
    );

export const editConnectionConfiguration = (
    body: ConnectionConfigurationEditRequest,
): Promise<ConnectionConfiguration> =>
    editSebClientConfigSdk({
        client,
        body: encodeWire(connectionConfigurationEditSchema, body),
    }).then(({ data, config }) =>
        decodeWire(connectionConfigurationSchema, data, config),
    );

export const deleteConnectionConfiguration = (modelId: string): Promise<void> =>
    deleteSebClientConfigSdk({ client, path: { modelId } }).then(
        ({ data, config }) => throwOnEntityProcessingErrors(data, config),
    );

export const activateConnectionConfiguration = (
    modelId: string,
): Promise<void> =>
    activateSebClientConfigSdk({ client, path: { modelId } }).then(
        ({ data, config }) => throwOnEntityProcessingErrors(data, config),
    );

export const deactivateConnectionConfiguration = (
    modelId: string,
): Promise<void> =>
    deactivateSebClientConfigSdk({ client, path: { modelId } }).then(
        ({ data, config }) => throwOnEntityProcessingErrors(data, config),
    );

export const downloadConnectionConfiguration = ({
    connectionConfigurationId,
    examId,
}: {
    connectionConfigurationId: number;
    examId: number;
}): Promise<Blob> =>
    downloadSebConfigSdk({
        client,
        path: { modelId: String(connectionConfigurationId) },
        query: { id: examId },
    }).then(({ data }) => data);
