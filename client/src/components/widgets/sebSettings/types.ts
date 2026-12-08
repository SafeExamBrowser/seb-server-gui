import { Ref } from "vue";

import type {
    PermittedProcessArgument,
    SEBSettingAttribute,
    SEBSettingsContainer,
    SEBSettingsTableRow,
    SEBSettingValue,
} from "@/models/sebSettings.ts";

export type SEBValueAttributes = {
    title: string;
    value: string;
};

// Context used for SEB Settings panel component: the SEB Settings of an Exam or an ExamTemplate
// (its configuration template)
export type SEBSettingsContext = SEBSettingsContainer & {
    readonly: boolean; // readonly flag
};

// Singe SEB Setting values model encapsulates single SEB Setting values with its current ids
// mapped by SEB Setting names and additional attributes also mapped to SEB Setting names.
// Also provides value accessors, which read and write a value the way its input shows it, and
// persistent functions to save the value to backend
export type SEBSettingsSingeValueModel = {
    singleValues: Map<string, SEBSettingValue>;
    attributes: Map<string, SEBSettingAttribute>;

    getStringValue(name: string): string;
    getBooleanValue(name: string): boolean;
    getNumberValue(name: string): number | undefined;
    getListValue(name: string): string[];
    saveSingleValue(name: string, value: string): void;
    saveBooleanValue(name: string, value: boolean): void;
    saveNumberValue(name: string, value?: number): void;
    saveListValue(name: string, value: string[]): void;
    getAttributes(
        name: string,
        labelI18nKeys?: Record<string, string>,
    ): SEBValueAttributes[];
};

// SEB Settings table model encapsulates table row values mapped by SEB Setting names.
// Also provides persistent functions to add and delete a row and to save the values of a row
export type SEBSettingsTableModel = {
    tableValues: Map<string, SEBSettingsTableRow[]>;

    addTableRow(name: string): Promise<SEBSettingsTableRow | undefined>;
    deleteTableRow(name: string, index: number): Promise<void>;
    saveTableRow(values: SEBSettingValue[]): Promise<void>;
};

// SEB Settings table model to use with SEB Settings tables.
export type SettingsTable<T> = {
    table: Ref<T[]>;
    selectedRow: Ref<T | undefined>;
    dialog: Ref<boolean>;

    editRow: (index: number) => void;
    newRow: () => void;
    deleteRow: (index: number) => void;
    closeDialog: (apply?: boolean) => void;
};

// The stored values of a table row, which a save of the row sends back by their ids. A row that
// isn't added yet has none.
type TableRowCells = SEBSettingsTableRow["rowValues"];

// A column whose stored value can't be read has no value (an unchecked checkbox, no arguments),
// and a save of the row leaves it as it is stored.

export type PermittedProcess = {
    index: number;
    active?: boolean;
    os: string;
    executable: string;
    title: string;
    description: string;
    originalName: string;
    signature: string;
    path: string;
    iconInTaskbar?: boolean;
    arguments?: PermittedProcessArgument[];
    autostart?: boolean;
    runInBackground?: boolean;
    allowManualStart?: boolean;
    allowUserToChooseApp?: boolean;
    allowNetworkAccess?: boolean;
    strongKill?: boolean;
    allowAccessibility?: boolean;
    teamIdentifier: string;
    cells: TableRowCells;
};

export type ProhibitedProcess = {
    index: number;
    active?: boolean;
    os: string;
    executable: string;
    originalName: string;
    description: string;
    identifier: string;
    strongKill?: boolean;
    ignoreInAAC?: boolean;
    cells: TableRowCells;
};

export type URLFilterRule = {
    index: number;
    active?: boolean;
    regex?: boolean;
    expression: string;
    action: string;
    cells: TableRowCells;
};

export type FileExtensionEntry = {
    index: number;
    os: string;
    fileExtension: string;
    identifier: string;
    cells: TableRowCells;
};
