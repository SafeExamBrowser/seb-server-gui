import { z } from "zod";

import {
    type PermittedProcessArgument,
    permittedProcessArgumentsCodec,
    type SEBSettingAttribute,
    sebSettingBooleanCodec,
    type SEBSettingsTableRow,
} from "@/models/sebSettings.ts";

import { readSettingValue } from "./readSettingValue.ts";

// The value of a table cell; a row without the cell shows the attribute's default value.
function getCellValue(
    row: SEBSettingsTableRow,
    attributes: Map<string, SEBSettingAttribute>,
    name: string,
) {
    const cell = row.rowValues.get(name);
    if (!cell) {
        return attributes.get(name)?.defaultValue;
    }
    return cell.value;
}

export function getStringValue(
    row: SEBSettingsTableRow,
    attributes: Map<string, SEBSettingAttribute>,
    name: string,
) {
    return getCellValue(row, attributes, name) ?? "";
}

export function getBooleanValue(
    row: SEBSettingsTableRow,
    attributes: Map<string, SEBSettingAttribute>,
    name: string,
) {
    return readSettingValue(
        sebSettingBooleanCodec,
        name,
        getCellValue(row, attributes, name),
    );
}

export function getPermittedProcessArguments(
    row: SEBSettingsTableRow,
    attributes: Map<string, SEBSettingAttribute>,
    name: string,
) {
    return readSettingValue(
        permittedProcessArgumentsCodec,
        name,
        getCellValue(row, attributes, name),
    );
}

export function booleanCellValue(value?: boolean) {
    return value === undefined
        ? undefined
        : z.encode(sebSettingBooleanCodec, value);
}

export function argumentsCellValue(args?: PermittedProcessArgument[]) {
    return args === undefined
        ? undefined
        : z.encode(permittedProcessArgumentsCodec, args);
}

// What a save of a row sends: each column's new value, by the id of the row's cell. A column
// without a value (its stored value couldn't be read) isn't sent and keeps its stored value.
export function getCellsToSave(
    cells: SEBSettingsTableRow["rowValues"],
    values: Record<string, string | undefined>,
) {
    return Object.entries(values).flatMap(([name, value]) => {
        const cell = cells.get(name);
        if (!cell || value === undefined) {
            return [];
        }
        return [{ id: cell.id, value }];
    });
}
