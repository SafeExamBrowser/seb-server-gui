import { computed, Ref, ref } from "vue";

import {
    getCellsToSave,
    getStringValue,
} from "@/components/widgets/sebSettings/helpers/settingsTable.ts";
import {
    FileExtensionEntry,
    SEBSettingsSingeValueModel,
    SEBSettingsTableModel,
    SettingsTable,
} from "@/components/widgets/sebSettings/types.ts";
import type { SEBSettingsTableRow } from "@/models/sebSettings.ts";
import { translate } from "@/utils/generalUtils.ts";

export const HeaderRefs = ref<(HTMLElement | null)[]>([]);

export const useFileTypeTable = (
    tableModel: Ref<SEBSettingsTableModel | undefined>,
    singleValues: Ref<SEBSettingsSingeValueModel | undefined>,
) => {
    const dialog = ref<boolean>(false);
    const selectedRow = ref<FileExtensionEntry>();
    const table = ref<FileExtensionEntry[]>([]);
    const tableHeaders = ref([
        {
            title: translate(
                "sebSettings.updownloadView.filetypes.fileExtension",
            ),
            key: "fileExtension",
            sortable: true,
            width: "30%",
        },
        {
            title: translate("sebSettings.updownloadView.filetypes.os"),
            key: "os",
            sortable: true,
            width: "30%",
        },
        {
            title: translate("sebSettings.updownloadView.filetypes.identifier"),
            key: "identifier",
            sortable: true,
            width: "30%",
        },
        {
            title: translate("general.editButton"),
            key: "edit",
            sortable: false,
            width: "5%",
            center: true,
        },
        {
            title: translate("general.deleteButton"),
            key: "delete",
            sortable: false,
            width: "5%",
            center: true,
        },
    ]);

    const fileTypeTable = computed(() => {
        if (!tableModel.value) {
            return undefined;
        }

        const fileTypes = tableModel.value.tableValues.get("downloadFileTypes");
        if (!fileTypes) {
            return undefined;
        }

        updateFileTypesTable(fileTypes);

        const settingsTable: SettingsTable<FileExtensionEntry> = {
            table: table,
            selectedRow: selectedRow,
            dialog: dialog,

            editRow: editFileType,
            newRow: newFileType,
            deleteRow: deleteFileType,
            closeDialog: closeDialog,
        };
        return settingsTable;
    });

    // ********* File Type functions *********************
    function updateFileTypesTable(entries: SEBSettingsTableRow[]) {
        table.value.splice(0);
        entries.forEach(insertFileType);
    }

    function insertFileType(row: SEBSettingsTableRow) {
        if (!singleValues.value) {
            return;
        }

        const attributes = singleValues.value.attributes;
        table.value.splice(row.listIndex, 0, {
            index: row.listIndex,
            os: getStringValue(row, attributes, "downloadFileTypes.os"),
            fileExtension: getStringValue(
                row,
                attributes,
                "downloadFileTypes.extension",
            ),
            identifier: getStringValue(
                row,
                attributes,
                "downloadFileTypes.associatedAppId",
            ),
            cells: row.rowValues,
        });
    }

    function newFileType() {
        selectedRow.value = {
            index: -1,
            os: "0",
            fileExtension: "",
            identifier: "",
            cells: new Map(),
        };
        dialog.value = true;
    }

    async function deleteFileType(index: number) {
        if (!tableModel.value) {
            return;
        }

        await tableModel.value.deleteTableRow("downloadFileTypes", index);
    }

    function editFileType(index: number) {
        selectedRow.value = Object.assign({}, table.value[index]);
        dialog.value = true;
    }

    async function closeDialog(apply?: boolean) {
        dialog.value = false;

        const fileType = selectedRow.value;
        if (!tableModel.value || !apply || !fileType) {
            return;
        }
        if (fileType.index === -1) {
            const added =
                await tableModel.value.addTableRow("downloadFileTypes");
            if (!added) {
                return;
            }
            fileType.index = added.listIndex;
            fileType.cells = added.rowValues;
        }

        await tableModel.value.saveTableRow(
            getCellsToSave(fileType.cells, {
                "downloadFileTypes.os": fileType.os,
                "downloadFileTypes.extension": fileType.fileExtension,
                "downloadFileTypes.associatedAppId": fileType.identifier,
            }),
        );
    }

    return {
        fileTypeTable,
        tableHeaders,
    };
};
