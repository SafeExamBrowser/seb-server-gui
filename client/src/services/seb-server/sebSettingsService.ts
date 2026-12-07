import {
    addExamSebSettingsTableRow,
    addTemplateSebSettingsTableRow,
    deleteExamSebSettingsTableRow,
    deleteTemplateSebSettingsTableRow,
    getExamSebSettings,
    getTemplateSebSettings,
    publishExamSebSettings,
    publishTemplateSebSettings,
    saveExamSebSettingsValue,
    saveTemplateSebSettingsValue,
    undoExamSebSettingsChanges,
    undoTemplateSebSettingsChanges,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type SEBSettingsContainer,
    type SEBSettingsTableRow,
    sebSettingsTableRowSchema,
    sebSettingsTableRowsSchema,
    type SEBSettingsView,
    sebSettingsViewSchema,
    type SEBSettingsViewType,
    type SEBSettingValue,
    sebSettingValueSaveSchema,
    sebSettingValueSchema,
} from "@/models/sebSettings.ts";
import { decodeWire, encodeWire } from "@/services/errors/wireCodec.ts";

// The exam and the template SEB settings controllers take the same requests and answer with the
// same schemas; each function calls the one of the container.

export const getSEBSettingsView = async (
    container: SEBSettingsContainer,
    viewType: SEBSettingsViewType,
): Promise<SEBSettingsView> => {
    const options = {
        client,
        path: { modelId: container.containerId },
        query: { viewType },
    };
    const { data, config } = container.isExam
        ? await getExamSebSettings(options)
        : await getTemplateSebSettings(options);
    return decodeWire(sebSettingsViewSchema, data, config);
};

export const saveSEBSettingValue = async (
    container: SEBSettingsContainer,
    value: SEBSettingValue,
): Promise<SEBSettingValue> => {
    const options = {
        client,
        path: { modelId: container.containerId },
        body: encodeWire(sebSettingValueSaveSchema, value),
    };
    const { data, config } = container.isExam
        ? await saveExamSebSettingsValue(options)
        : await saveTemplateSebSettingsValue(options);
    return decodeWire(sebSettingValueSchema, data, config);
};

// a new row of a table, with the attribute's default values
export const addSEBSettingsTableRow = async (
    container: SEBSettingsContainer,
    name: string,
): Promise<SEBSettingsTableRow> => {
    const options = {
        client,
        path: { modelId: container.containerId },
        body: { name },
    };
    const { data, config } = container.isExam
        ? await addExamSebSettingsTableRow(options)
        : await addTemplateSebSettingsTableRow(options);
    return decodeWire(sebSettingsTableRowSchema, data, config);
};

export const deleteSEBSettingsTableRow = async (
    container: SEBSettingsContainer,
    name: string,
    listIndex: number,
): Promise<SEBSettingsTableRow[]> => {
    const options = {
        client,
        path: { modelId: container.containerId },
        query: { name, listIndex },
    };
    const { data, config } = container.isExam
        ? await deleteExamSebSettingsTableRow(options)
        : await deleteTemplateSebSettingsTableRow(options);
    return decodeWire(sebSettingsTableRowsSchema, data, config);
};

// An exam's publish and undo answer with the exam, which the app doesn't use.

export const publishSEBSettings = async (
    container: SEBSettingsContainer,
): Promise<void> => {
    const options = { client, path: { modelId: container.containerId } };
    await (container.isExam
        ? publishExamSebSettings(options)
        : publishTemplateSebSettings(options));
};

export const undoSEBSettingsChanges = async (
    container: SEBSettingsContainer,
): Promise<void> => {
    const options = { client, path: { modelId: container.containerId } };
    await (container.isExam
        ? undoExamSebSettingsChanges(options)
        : undoTemplateSebSettingsChanges(options));
};
