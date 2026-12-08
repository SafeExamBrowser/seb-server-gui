import { computed, Ref, ref } from "vue";

import {
    argumentsCellValue,
    booleanCellValue,
    getBooleanValue,
    getCellsToSave,
    getPermittedProcessArguments,
    getStringValue,
} from "@/components/widgets/sebSettings/helpers/settingsTable.ts";
import {
    PermittedProcess,
    SEBSettingsSingeValueModel,
    SEBSettingsTableModel,
    SettingsTable,
} from "@/components/widgets/sebSettings/types.ts";
import type { SEBSettingsTableRow } from "@/models/sebSettings.ts";
import { translate } from "@/utils/generalUtils.ts";

export const PermittedProcessTableHeaderRefs = ref<(HTMLElement | null)[]>([]);

export const usePermittedProcessTable = (
    tableModel: Ref<SEBSettingsTableModel | undefined>,
    singleValues: Ref<SEBSettingsSingeValueModel | undefined>,
) => {
    const dialog = ref<boolean>(false);
    const selectedRow = ref<PermittedProcess>();
    const table = ref<PermittedProcess[]>([]);
    const tableHeaders = ref([
        {
            title: translate(
                "sebSettings.applicationView.permittedProcess.active",
            ),
            key: "active",
            sortable: true,
            width: "10%",
        },
        {
            title: translate("sebSettings.applicationView.permittedProcess.os"),
            key: "os",
            sortable: true,
            width: "10%",
        },
        {
            title: translate(
                "sebSettings.applicationView.permittedProcess.executable",
            ),
            key: "executable",
            sortable: true,
            width: "30%",
        },
        {
            title: translate(
                "sebSettings.applicationView.permittedProcess.title",
            ),
            key: "title",
            sortable: true,
            width: "50%",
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

    const permittedProcessTable = computed(() => {
        if (!tableModel.value) {
            return undefined;
        }

        const permittedProcesses =
            tableModel.value.tableValues.get("permittedProcesses");
        if (!permittedProcesses) {
            return undefined;
        }

        updateTable(permittedProcesses);

        const settingsTable: SettingsTable<PermittedProcess> = {
            table: table,
            selectedRow: selectedRow,
            dialog: dialog,

            editRow: permittedProcessOpenEditDialog,
            newRow: newPermittedProcess,
            deleteRow: permittedProcessDelete,
            closeDialog: closeEditPermittedProcessDialog,
        };
        return settingsTable;
    });

    // ********* permitted processes functions *********************
    function updateTable(permittedProcesses: SEBSettingsTableRow[]) {
        table.value.splice(0);
        permittedProcesses.forEach(insertPermittedProcess);
    }

    function insertPermittedProcess(row: SEBSettingsTableRow) {
        if (!singleValues.value) {
            return;
        }
        const attributes = singleValues.value.attributes;
        table.value.splice(row.listIndex, 0, {
            index: row.listIndex,
            active: getBooleanValue(
                row,
                attributes,
                "permittedProcesses.active",
            ),
            os: getStringValue(row, attributes, "permittedProcesses.os"),
            executable: getStringValue(
                row,
                attributes,
                "permittedProcesses.executable",
            ),
            originalName: getStringValue(
                row,
                attributes,
                "permittedProcesses.originalName",
            ),
            title: getStringValue(row, attributes, "permittedProcesses.title"),
            description: getStringValue(
                row,
                attributes,
                "permittedProcesses.description",
            ),
            signature: getStringValue(
                row,
                attributes,
                "permittedProcesses.signature",
            ),
            path: getStringValue(row, attributes, "permittedProcesses.path"),
            iconInTaskbar: getBooleanValue(
                row,
                attributes,
                "permittedProcesses.iconInTaskbar",
            ),
            arguments: getPermittedProcessArguments(
                row,
                attributes,
                "permittedProcesses.arguments",
            ),

            autostart: getBooleanValue(
                row,
                attributes,
                "permittedProcesses.autostart",
            ),
            runInBackground: getBooleanValue(
                row,
                attributes,
                "permittedProcesses.runInBackground",
            ),
            allowManualStart: getBooleanValue(
                row,
                attributes,
                "permittedProcesses.allowManualStart",
            ),
            allowUserToChooseApp: getBooleanValue(
                row,
                attributes,
                "permittedProcesses.allowUserToChooseApp",
            ),
            allowNetworkAccess: getBooleanValue(
                row,
                attributes,
                "permittedProcesses.allowNetworkAccess",
            ),
            strongKill: getBooleanValue(
                row,
                attributes,
                "permittedProcesses.strongKill",
            ),
            allowAccessibility: getBooleanValue(
                row,
                attributes,
                "permittedProcesses.allowAccessibility",
            ),
            teamIdentifier: getStringValue(
                row,
                attributes,
                "permittedProcesses.teamIdentifier",
            ),
            cells: row.rowValues,
        });
    }

    function newPermittedProcess() {
        // create empty selectedPermittedProceses and open edit dialog
        selectedRow.value = {
            index: -1,
            active: true,
            os: "1",
            executable: "",
            originalName: "",
            title: "",
            description: "",
            signature: "",
            path: "",
            iconInTaskbar: true,
            arguments: [],
            autostart: false,
            runInBackground: false,
            allowManualStart: false,
            allowUserToChooseApp: false,
            allowNetworkAccess: true,
            strongKill: false,
            allowAccessibility: false,
            teamIdentifier: "",
            cells: new Map(),
        };
        dialog.value = true;
    }

    async function permittedProcessDelete(index: number) {
        if (!tableModel.value) {
            return;
        }

        await tableModel.value.deleteTableRow("permittedProcesses", index);
    }

    function permittedProcessOpenEditDialog(index: number) {
        selectedRow.value = Object.assign({}, table.value[index]);
        dialog.value = true;
    }

    async function closeEditPermittedProcessDialog(apply?: boolean) {
        dialog.value = false;

        const process = selectedRow.value;
        if (!tableModel.value || !apply || !process) {
            return;
        }
        if (process.index === -1) {
            const added =
                await tableModel.value.addTableRow("permittedProcesses");
            if (!added) {
                return;
            }
            process.index = added.listIndex;
            process.cells = added.rowValues;
        }

        await tableModel.value.saveTableRow(
            getCellsToSave(process.cells, {
                "permittedProcesses.active": booleanCellValue(process.active),
                "permittedProcesses.os": process.os,
                "permittedProcesses.executable": process.executable,
                "permittedProcesses.title": process.title,
                "permittedProcesses.description": process.description,
                "permittedProcesses.originalName": process.originalName,
                "permittedProcesses.signature": process.signature,
                "permittedProcesses.path": process.path,
                "permittedProcesses.iconInTaskbar": booleanCellValue(
                    process.iconInTaskbar,
                ),
                "permittedProcesses.arguments": argumentsCellValue(
                    process.arguments,
                ),
                "permittedProcesses.autostart": booleanCellValue(
                    process.autostart,
                ),
                "permittedProcesses.runInBackground": booleanCellValue(
                    process.runInBackground,
                ),
                "permittedProcesses.allowManualStart": booleanCellValue(
                    process.allowManualStart,
                ),
                "permittedProcesses.allowUserToChooseApp": booleanCellValue(
                    process.allowUserToChooseApp,
                ),
                "permittedProcesses.allowNetworkAccess": booleanCellValue(
                    process.allowNetworkAccess,
                ),
                "permittedProcesses.strongKill": booleanCellValue(
                    process.strongKill,
                ),
                "permittedProcesses.teamIdentifier": process.teamIdentifier,
            }),
        );
    }

    return {
        permittedProcessTable,
        tableHeaders,
    };
};
