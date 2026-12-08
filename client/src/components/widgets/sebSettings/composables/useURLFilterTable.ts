import { computed, Ref, ref } from "vue";

import {
    booleanCellValue,
    getBooleanValue,
    getCellsToSave,
    getStringValue,
} from "@/components/widgets/sebSettings/helpers/settingsTable.ts";
import {
    SEBSettingsSingeValueModel,
    SEBSettingsTableModel,
    SettingsTable,
    URLFilterRule,
} from "@/components/widgets/sebSettings/types.ts";
import type { SEBSettingsTableRow } from "@/models/sebSettings.ts";
import { translate } from "@/utils/generalUtils.ts";

export const HeaderRefs = ref<(HTMLElement | null)[]>([]);

export const useURLFilterRuleTable = (
    tableModel: Ref<SEBSettingsTableModel | undefined>,
    singleValues: Ref<SEBSettingsSingeValueModel | undefined>,
) => {
    const dialog = ref<boolean>(false);
    const selectedRow = ref<URLFilterRule>();
    const table = ref<URLFilterRule[]>([]);
    const tableHeaders = ref([
        {
            title: translate("sebSettings.networkView.URLFilterRules.active"),
            key: "active",
            sortable: true,
            width: "10%",
        },
        {
            title: translate("sebSettings.networkView.URLFilterRules.regex"),
            key: "regex",
            sortable: true,
            width: "10%",
        },
        {
            title: translate(
                "sebSettings.networkView.URLFilterRules.expression",
            ),
            key: "expression",
            sortable: true,
            width: "50%",
        },
        {
            title: translate("sebSettings.networkView.URLFilterRules.action"),
            key: "action",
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

    const urlFilterRuleTable = computed(() => {
        if (!tableModel.value) {
            return undefined;
        }

        const urlFilterRules =
            tableModel.value.tableValues.get("URLFilterRules");
        if (!urlFilterRules) {
            return undefined;
        }

        updateTable(urlFilterRules);

        const settingsTable: SettingsTable<URLFilterRule> = {
            table: table,
            selectedRow: selectedRow,
            dialog: dialog,

            editRow: urlFilterRuleOpenEditDialog,
            newRow: newURLFilterRule,
            deleteRow: urlFilterRuleDelete,
            closeDialog: closeEditURLFilterRuleDialog,
        };
        return settingsTable;
    });

    // ********* URL Filter Rule functions *********************
    function updateTable(urlFilterRules: SEBSettingsTableRow[]) {
        table.value.splice(0);
        urlFilterRules.forEach(insertURLFilter);
    }

    function insertURLFilter(row: SEBSettingsTableRow) {
        if (!singleValues.value) {
            return;
        }
        const attributes = singleValues.value.attributes;
        table.value.splice(row.listIndex, 0, {
            index: row.listIndex,
            active: getBooleanValue(row, attributes, "URLFilterRules.active"),
            regex: getBooleanValue(row, attributes, "URLFilterRules.regex"),
            expression: getStringValue(
                row,
                attributes,
                "URLFilterRules.expression",
            ),
            action: getStringValue(row, attributes, "URLFilterRules.action"),
            cells: row.rowValues,
        });
    }

    function newURLFilterRule() {
        selectedRow.value = {
            index: -1,
            active: true,
            regex: false,
            expression: "",
            action: "0",
            cells: new Map(),
        };
        dialog.value = true;
    }

    async function urlFilterRuleDelete(index: number) {
        if (!tableModel.value) {
            return;
        }

        await tableModel.value.deleteTableRow("URLFilterRules", index);
    }

    function urlFilterRuleOpenEditDialog(index: number) {
        selectedRow.value = Object.assign({}, table.value[index]);
        dialog.value = true;
    }

    async function closeEditURLFilterRuleDialog(apply?: boolean) {
        dialog.value = false;

        const rule = selectedRow.value;
        if (!tableModel.value || !apply || !rule) {
            return;
        }
        if (rule.index === -1) {
            const added = await tableModel.value.addTableRow("URLFilterRules");
            if (!added) {
                return;
            }
            rule.index = added.listIndex;
            rule.cells = added.rowValues;
        }

        await tableModel.value.saveTableRow(
            getCellsToSave(rule.cells, {
                "URLFilterRules.active": booleanCellValue(rule.active),
                "URLFilterRules.regex": booleanCellValue(rule.regex),
                "URLFilterRules.expression": rule.expression,
                "URLFilterRules.action": rule.action,
            }),
        );
    }

    return {
        urlFilterRuleTable,
        tableHeaders,
    };
};
