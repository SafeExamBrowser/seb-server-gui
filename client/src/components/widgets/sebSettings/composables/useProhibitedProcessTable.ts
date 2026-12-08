import { computed, Ref, ref } from "vue";

import {
    booleanCellValue,
    getBooleanValue,
    getCellsToSave,
    getStringValue,
} from "@/components/widgets/sebSettings/helpers/settingsTable.ts";
import {
    ProhibitedProcess,
    SEBSettingsSingeValueModel,
    SEBSettingsTableModel,
    SettingsTable,
} from "@/components/widgets/sebSettings/types.ts";
import type { SEBSettingsTableRow } from "@/models/sebSettings.ts";
import { translate } from "@/utils/generalUtils.ts";

export const ProhibitedProcessTableHeaderRefs = ref<(HTMLElement | null)[]>([]);

export const useProhibitedProcessTable = (
    tableModel: Ref<SEBSettingsTableModel | undefined>,
    singleValues: Ref<SEBSettingsSingeValueModel | undefined>,
) => {
    const dialog = ref<boolean>(false);
    const selectedRow = ref<ProhibitedProcess>();
    const table = ref<ProhibitedProcess[]>([]);
    const tableHeaders = ref([
        {
            title: translate(
                "sebSettings.applicationView.prohibitedProcess.active",
            ),
            key: "active",
            sortable: true,
            width: "10%",
        },
        {
            title: translate(
                "sebSettings.applicationView.prohibitedProcess.os",
            ),
            key: "os",
            sortable: true,
            width: "10%",
        },
        {
            title: translate(
                "sebSettings.applicationView.prohibitedProcess.executable",
            ),
            key: "executable",
            sortable: true,
            width: "30%",
        },
        {
            title: translate(
                "sebSettings.applicationView.prohibitedProcess.description",
            ),
            key: "description",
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

    const prohibitedProcessTable = computed(() => {
        if (!tableModel.value) {
            return undefined;
        }

        const prohibitedProcesses = tableModel.value.tableValues.get(
            "prohibitedProcesses",
        );
        if (!prohibitedProcesses) {
            return undefined;
        }

        updateTable(prohibitedProcesses);

        const settingsTable: SettingsTable<ProhibitedProcess> = {
            table: table,
            selectedRow: selectedRow,
            dialog: dialog,

            editRow: prohibitedProcessOpenEditDialog,
            newRow: newProhibitedProcess,
            deleteRow: prohibitedProcessDelete,
            closeDialog: closeEditProhibitedProcessDialog,
        };
        return settingsTable;
    });

    // ********* prohibited processes functions *********************
    function updateTable(prohibitedProcesses: SEBSettingsTableRow[]) {
        table.value.splice(0);
        prohibitedProcesses.forEach(insertProhibitedProcess);
    }

    function insertProhibitedProcess(row: SEBSettingsTableRow) {
        if (!singleValues.value) {
            return;
        }

        const attributes = singleValues.value.attributes;
        table.value.splice(row.listIndex, 0, {
            index: row.listIndex,
            active: getBooleanValue(
                row,
                attributes,
                "prohibitedProcesses.active",
            ),
            os: getStringValue(row, attributes, "prohibitedProcesses.os"),
            executable: getStringValue(
                row,
                attributes,
                "prohibitedProcesses.executable",
            ),
            description: getStringValue(
                row,
                attributes,
                "prohibitedProcesses.description",
            ),
            originalName: getStringValue(
                row,
                attributes,
                "prohibitedProcesses.originalName",
            ),
            identifier: getStringValue(
                row,
                attributes,
                "prohibitedProcesses.identifier",
            ),
            strongKill: getBooleanValue(
                row,
                attributes,
                "prohibitedProcesses.strongKill",
            ),
            ignoreInAAC: getBooleanValue(
                row,
                attributes,
                "prohibitedProcesses.ignoreInAAC",
            ),
            cells: row.rowValues,
        });
    }

    function newProhibitedProcess() {
        // create empty selectedProhibitedProceses and open edit dialog
        selectedRow.value = {
            index: -1,
            active: true,
            os: "1",
            executable: "",
            description: "",
            originalName: "",
            identifier: "",
            strongKill: false,
            ignoreInAAC: true,
            cells: new Map(),
        };
        dialog.value = true;
    }

    async function prohibitedProcessDelete(index: number) {
        if (!tableModel.value) {
            return;
        }

        await tableModel.value.deleteTableRow("prohibitedProcesses", index);
    }

    function prohibitedProcessOpenEditDialog(index: number) {
        selectedRow.value = Object.assign({}, table.value[index]);
        dialog.value = true;
    }

    async function closeEditProhibitedProcessDialog(apply?: boolean) {
        dialog.value = false;

        const process = selectedRow.value;
        if (!tableModel.value || !apply || !process) {
            return;
        }
        if (process.index === -1) {
            const added = await tableModel.value.addTableRow(
                "prohibitedProcesses",
            );
            if (!added) {
                return;
            }
            process.index = added.listIndex;
            process.cells = added.rowValues;
        }

        await tableModel.value.saveTableRow(
            getCellsToSave(process.cells, {
                "prohibitedProcesses.active": booleanCellValue(process.active),
                "prohibitedProcesses.os": process.os,
                "prohibitedProcesses.executable": process.executable,
                "prohibitedProcesses.description": process.description,
                "prohibitedProcesses.originalName": process.originalName,
                "prohibitedProcesses.identifier": process.identifier,
                "prohibitedProcesses.strongKill": booleanCellValue(
                    process.strongKill,
                ),
                "prohibitedProcesses.ignoreInAAC": booleanCellValue(
                    process.ignoreInAAC,
                ),
            }),
        );
    }

    return {
        prohibitedProcessTable,
        tableHeaders,
    };
};
