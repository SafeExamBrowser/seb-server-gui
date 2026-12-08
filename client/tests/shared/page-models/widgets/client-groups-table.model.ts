import { expect, type Locator, type Page } from "@playwright/test";

import {
    CLIENT_GROUP_FIELD,
    clientGroupsTableConfig,
} from "@/components/widgets/clientGroupsTable/clientGroupsTableConfig.ts";
import en from "@/i18n/locales/en.json" with { type: "json" };

import { ConfirmDialogModel } from "./confirm-dialog.model.ts";
import { FormDialogModel } from "./form-dialog.model.ts";
import { FormFieldModel, type FormFieldType } from "./form-field.model.ts";

type ClientOS = keyof typeof en.clientGroups.fields.clientOS.types;

export type ClientGroupInput = {
    name: string;
    // left untouched when undefined (the switch only exists when screen proctoring applies groups)
    screenProctoringEnabled?: boolean;
} & (
    | { type: "IP_V4_RANGE"; ipRangeStart: string; ipRangeEnd: string }
    | { type: "CLIENT_OS"; clientOS: ClientOS }
    | {
          type: "NAME_ALPHABETICAL_RANGE";
          nameRangeStartLetter: string;
          nameRangeEndLetter: string;
      }
);

type ClientGroupField = keyof typeof CLIENT_GROUP_FIELD;

type FieldValue = {
    field: ClientGroupField;
    type: FormFieldType;
    value: string;
};

// the fields of the group's type, with the value the dialog shows in each
const typeFieldValues = (group: ClientGroupInput): FieldValue[] => {
    if (group.type === "IP_V4_RANGE") {
        return [
            { field: "ipRangeStart", type: "text", value: group.ipRangeStart },
            { field: "ipRangeEnd", type: "text", value: group.ipRangeEnd },
        ];
    }

    if (group.type === "CLIENT_OS") {
        return [
            {
                field: "clientOS",
                type: "select",
                value: en.clientGroups.fields.clientOS.types[group.clientOS],
            },
        ];
    }

    return [
        {
            field: "nameRangeStartLetter",
            type: "text",
            value: group.nameRangeStartLetter,
        },
        {
            field: "nameRangeEndLetter",
            type: "text",
            value: group.nameRangeEndLetter,
        },
    ];
};

const { testIdBase } = clientGroupsTableConfig;

// Mirrors the reusable ClientGroupsTable widget (a CrudTable): rows, the add / edit form dialogs
// and the delete confirmation.
export class ClientGroupsTableModel {
    readonly page: Page;
    readonly root: Locator;
    readonly addDialog: FormDialogModel;
    // one per row, so it is opened from the row
    readonly editDialog: FormDialogModel;
    readonly deleteDialog: ConfirmDialogModel;
    // the notice above the table for groups the GUI couldn't read, and its "Copy details"
    readonly skippedRowsNotice: Locator;
    readonly skippedRowsCopyButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.root = page.getByTestId(`${testIdBase}-table`);
        this.addDialog = new FormDialogModel(page, testIdBase);
        this.editDialog = new FormDialogModel(page, `${testIdBase}-edit`);
        this.deleteDialog = new ConfirmDialogModel(page, testIdBase, "delete");
        this.skippedRowsNotice = page.getByTestId(`${testIdBase}-skipped-rows`);
        this.skippedRowsCopyButton = page.getByTestId(
            `${testIdBase}-skipped-rows-copy`,
        );
    }

    //only body rows, the header row can contain the same text
    row(name: string) {
        return this.root
            .locator("tbody")
            .getByRole("row")
            .filter({ hasText: name });
    }

    async add(group: ClientGroupInput) {
        await this.fillAddDialog(group);
        await this.addDialog.submit();
        await this.addDialog.expectHidden();
    }

    // submits the add dialog, expects it to stay open with the given error and cancels it
    async addFailing(group: ClientGroupInput, error: string) {
        await this.fillAddDialog(group);
        await this.addDialog.submit();

        await expect(this.addDialog.error).toContainText(error);

        await this.addDialog.cancel();
        await this.addDialog.expectHidden();
    }

    // changes the values of the group, not its type
    async edit(name: string, group: ClientGroupInput) {
        await this.editDialog.open(this.row(name));

        await this.fillName(this.editDialog, group.name);
        await this.fillTypeFields(this.editDialog, group);
        await this.setScreenProctoring(
            this.editDialog,
            group.screenProctoringEnabled,
        );

        await this.editDialog.submit();
        await this.editDialog.expectHidden();
    }

    async delete(name: string) {
        await this.row(name).getByTestId(`${testIdBase}-delete-button`).click();
        await this.deleteDialog.expectVisible();
        await this.deleteDialog.confirm();
        await this.deleteDialog.expectHidden();
    }

    async expectRow(group: ClientGroupInput) {
        const row = this.row(group.name);
        await expect(row).toBeVisible();
        await expect(row).toContainText(
            en.clientGroups.fields.type.types[group.type],
        );

        if (group.screenProctoringEnabled !== undefined) {
            // the flag reads "Yes" / "No" for screen readers
            await expect(
                row.getByTestId(`${testIdBase}-screen-proctoring`),
            ).toHaveText(
                group.screenProctoringEnabled
                    ? en.general.true
                    : en.general.false,
            );
        }
    }

    // the group screen proctoring falls back to when it applies the client groups
    async expectFallbackRow(name: string) {
        const row = this.row(name);
        await expect(row).toBeVisible();
        await expect(row).toContainText(
            en.clientGroups.fields.type.types.SCREEN_PROCTORING_FALLBACK,
        );
    }

    async expectRowAbsent(name: string) {
        await expect(this.row(name)).toHaveCount(0);
    }

    async expectRowCount(count: number) {
        await expect(this.root.locator("tbody").getByRole("row")).toHaveCount(
            count,
        );
    }

    // opens the edit dialog of the group, checks the values it is prefilled with and cancels
    async expectEditDialogValues(group: ClientGroupInput) {
        await this.editDialog.open(this.row(group.name));

        await this.field(this.editDialog, "name", "text").expectValue(
            group.name,
        );

        for (const { field, type, value } of typeFieldValues(group)) {
            const fieldModel = this.field(this.editDialog, field, type);
            if (type === "select") {
                //the selected option is rendered as text, the select's input holds no value
                await expect(fieldModel.root).toContainText(value);
                continue;
            }
            await fieldModel.expectValue(value);
        }

        if (group.screenProctoringEnabled !== undefined) {
            await expect(
                this.screenProctoringSwitch(this.editDialog),
            ).toBeChecked({ checked: group.screenProctoringEnabled });
        }

        await this.editDialog.cancel();
        await this.editDialog.expectHidden();
    }

    private field(
        dialog: FormDialogModel,
        field: ClientGroupField,
        type: FormFieldType,
    ) {
        return new FormFieldModel(
            this.page,
            `${dialog.formTestId}-field-${CLIENT_GROUP_FIELD[field]}`,
            type,
        );
    }

    private async fillAddDialog(group: ClientGroupInput) {
        await this.addDialog.open(this.root);

        await this.fillName(this.addDialog, group.name);
        await this.field(this.addDialog, "type", "select").select(
            en.clientGroups.fields.type.types[group.type],
        );
        await this.fillTypeFields(this.addDialog, group);
        await this.setScreenProctoring(
            this.addDialog,
            group.screenProctoringEnabled,
        );
    }

    // the regular click waits until the dialog's open transition has settled; otherwise
    // the force click of the select helper that follows can hit the scrim and close the dialog
    private async fillName(dialog: FormDialogModel, name: string) {
        const nameField = this.field(dialog, "name", "text");
        await nameField.input.click();
        await nameField.fill(name);
    }

    private async fillTypeFields(
        dialog: FormDialogModel,
        group: ClientGroupInput,
    ) {
        for (const { field, type, value } of typeFieldValues(group)) {
            await this.field(dialog, field, type).set(value);
        }
    }

    //vuetify renders v-switch as a checkbox
    private screenProctoringSwitch(dialog: FormDialogModel) {
        return this.field(
            dialog,
            "screenProctoringEnabled",
            "switch",
        ).root.getByRole("checkbox");
    }

    private async setScreenProctoring(
        dialog: FormDialogModel,
        enabled?: boolean,
    ) {
        if (enabled === undefined) {
            return;
        }
        await this.screenProctoringSwitch(dialog).setChecked(enabled);
    }
}
