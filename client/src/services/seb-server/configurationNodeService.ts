import {
    downloadPlainXmlConfig as downloadPlainXmlConfigSdk,
    getConfigurationNodeById as getConfigurationNodeByIdSdk,
    importExamConfigOnExistingConfig as importExamConfigOnExistingConfigSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type ConfigurationNode,
    configurationNodeSchema,
    type SEBSettingsImportRequest,
} from "@/models/configurationNode.ts";
import { decodeWire } from "@/services/errors/wireCodec.ts";

export const getConfigurationNode = (
    configurationNodeId: number,
): Promise<ConfigurationNode> =>
    getConfigurationNodeByIdSdk({
        client,
        path: { modelId: String(configurationNodeId) },
    }).then(({ data }) => decodeWire(configurationNodeSchema, data));

// The SEB settings of the configuration node as a plain XML SEB settings file.
export const exportSEBSettings = (configurationNodeId: number): Promise<Blob> =>
    downloadPlainXmlConfigSdk({
        client,
        path: { modelId: configurationNodeId },
    }).then(({ data }) => data);

// The backend answers with the configuration it imported the file into, which the app doesn't use.
export const importSEBSettings = (
    request: SEBSettingsImportRequest,
): Promise<void> =>
    importExamConfigOnExistingConfigSdk({
        client,
        path: { modelId: request.configurationNodeId },
        body: request.file,
        headers: {
            importFile: request.file.name,
            importFilePassword: request.password,
            quitPassword: request.quitPassword,
        },
    }).then(() => undefined);
