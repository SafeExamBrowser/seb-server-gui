import { expect, type Locator, type Page } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import { selectVuetifyOptionByName } from "../../../utils/helpers.ts";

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

// Mirrors the reusable ClientGroupsTable widget (a CrudTable): rows, the add / edit form dialogs
// and the delete confirmation. `root` is the element the table is rendered in.
export class ClientGroupsTableModel {
    readonly page: Page;
    readonly root: Locator;

    constructor(page: Page, root: Locator) {
        this.page = page;
        this.root = root;
    }

    //only body rows, the header row can contain the same text
    row(name: string) {
        return this.root
            .locator("tbody")
            .getByRole("row")
            .filter({ hasText: name });
    }

    async add(group: ClientGroupInput) {
        const dialog = await this.fillAddDialog(group);
        await this.submit(dialog, en.general.createButton);
    }

    // submits the add dialog, expects it to stay open with the given error and cancels it
    async addFailing(group: ClientGroupInput, error: string) {
        const dialog = await this.fillAddDialog(group);
        await dialog
            .getByRole("button", { name: en.general.createButton })
            .click();

        //the inputs' message areas are alerts as well
        await expect(
            dialog.getByRole("alert").filter({ hasText: error }),
        ).toBeVisible();

        await dialog
            .getByRole("button", { name: en.general.cancelButton })
            .click();
        await expect(dialog).toBeHidden();
    }

    // changes the values of the group, not its type
    async edit(name: string, group: ClientGroupInput) {
        const dialog = await this.openEditDialog(name);

        await this.fillName(dialog, group.name);
        await this.fillTypeFields(dialog, group);
        await this.setScreenProctoring(dialog, group.screenProctoringEnabled);

        await this.submit(dialog, en.general.saveButton);
    }

    async delete(name: string) {
        await this.row(name)
            .getByRole("button", { name: en.general.deleteButton })
            .click();

        const dialog = this.dialog(en.clientGroups.deleteDialog.title);
        await dialog
            .getByRole("button", {
                name: en.clientGroups.deleteDialog.action,
                exact: true,
            })
            .click();
        await expect(dialog).toBeHidden();
    }

    async expectRow(group: ClientGroupInput) {
        const row = this.row(group.name);
        await expect(row).toBeVisible();
        await expect(row).toContainText(
            en.clientGroups.fields.type.types[group.type],
        );

        if (group.screenProctoringEnabled !== undefined) {
            await expect(
                await this.screenProctoringCell(group.name),
            ).toHaveText(
                group.screenProctoringEnabled
                    ? en.general.true
                    : en.general.false,
            );
        }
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
        const dialog = await this.openEditDialog(group.name);

        await expect(
            dialog.getByLabel(en.clientGroups.fields.name.label),
        ).toHaveValue(group.name);

        if (group.type === "IP_V4_RANGE") {
            await expect(
                dialog.getByLabel(en.clientGroups.fields.ipRangeStart.label),
            ).toHaveValue(group.ipRangeStart);
            await expect(
                dialog.getByLabel(en.clientGroups.fields.ipRangeEnd.label),
            ).toHaveValue(group.ipRangeEnd);
        }

        if (group.type === "CLIENT_OS") {
            //the selected value is rendered in the outer combobox, the labelled one is only the input
            await expect(
                dialog.getByRole("combobox").filter({
                    has: this.page.getByRole("combobox", {
                        name: en.clientGroups.fields.clientOS.label,
                    }),
                }),
            ).toContainText(
                en.clientGroups.fields.clientOS.types[group.clientOS],
            );
        }

        if (group.type === "NAME_ALPHABETICAL_RANGE") {
            await expect(
                dialog.getByLabel(
                    en.clientGroups.fields.nameRangeStartLetter.label,
                ),
            ).toHaveValue(group.nameRangeStartLetter);
            await expect(
                dialog.getByLabel(
                    en.clientGroups.fields.nameRangeEndLetter.label,
                ),
            ).toHaveValue(group.nameRangeEndLetter);
        }

        if (group.screenProctoringEnabled !== undefined) {
            await expect(this.screenProctoringSwitch(dialog)).toBeChecked({
                checked: group.screenProctoringEnabled,
            });
        }

        await dialog
            .getByRole("button", { name: en.general.cancelButton })
            .click();
        await expect(dialog).toBeHidden();
    }

    private dialog(title: string) {
        return this.page.getByRole("dialog", { name: title });
    }

    private async fillAddDialog(group: ClientGroupInput) {
        await this.root
            .getByRole("button", { name: en.clientGroups.addDialogTitle })
            .click();
        const dialog = this.dialog(en.clientGroups.addDialogTitle);
        await expect(dialog).toBeVisible();

        await this.fillName(dialog, group.name);
        await selectVuetifyOptionByName(
            this.page,
            dialog.getByRole("combobox", {
                name: en.clientGroups.fields.type.label,
            }),
            en.clientGroups.fields.type.types[group.type],
        );
        await this.fillTypeFields(dialog, group);
        await this.setScreenProctoring(dialog, group.screenProctoringEnabled);

        return dialog;
    }

    private async openEditDialog(name: string) {
        await this.row(name)
            .getByRole("button", { name: en.clientGroups.editDialogTitle })
            .click();
        const dialog = this.dialog(en.clientGroups.editDialogTitle);
        await expect(dialog).toBeVisible();
        return dialog;
    }

    // the regular click waits until the dialog's open transition has settled; otherwise
    // the force click of the select helper that follows can hit the scrim and close the dialog
    private async fillName(dialog: Locator, name: string) {
        const nameField = dialog.getByLabel(en.clientGroups.fields.name.label);
        await nameField.click();
        await nameField.fill(name);
    }

    private async fillTypeFields(dialog: Locator, group: ClientGroupInput) {
        if (group.type === "IP_V4_RANGE") {
            await dialog
                .getByLabel(en.clientGroups.fields.ipRangeStart.label)
                .fill(group.ipRangeStart);
            await dialog
                .getByLabel(en.clientGroups.fields.ipRangeEnd.label)
                .fill(group.ipRangeEnd);
            return;
        }

        if (group.type === "CLIENT_OS") {
            await selectVuetifyOptionByName(
                this.page,
                dialog.getByRole("combobox", {
                    name: en.clientGroups.fields.clientOS.label,
                }),
                en.clientGroups.fields.clientOS.types[group.clientOS],
            );
            return;
        }

        await dialog
            .getByLabel(en.clientGroups.fields.nameRangeStartLetter.label)
            .fill(group.nameRangeStartLetter);
        await dialog
            .getByLabel(en.clientGroups.fields.nameRangeEndLetter.label)
            .fill(group.nameRangeEndLetter);
    }

    //vuetify renders v-switch as a checkbox
    private screenProctoringSwitch(dialog: Locator) {
        return dialog.getByRole("checkbox", {
            name: en.clientGroups.fields.screenProctoringEnabled.label,
            exact: true,
        });
    }

    private async setScreenProctoring(dialog: Locator, enabled?: boolean) {
        if (enabled === undefined) {
            return;
        }
        await this.screenProctoringSwitch(dialog).setChecked(enabled);
    }

    private async submit(dialog: Locator, submitLabel: string) {
        await dialog.getByRole("button", { name: submitLabel }).click();
        await expect(dialog).toBeHidden();
    }

    // the cell of the "Screen Proctoring" column, which reads "True" / "False" for screen readers
    private async screenProctoringCell(name: string) {
        const headers = await this.root.locator("thead th").allInnerTexts();
        const column = headers.findIndex(
            (header) =>
                header.trim() ===
                en.clientGroups.fields.screenProctoringEnabled.label,
        );
        expect(column).toBeGreaterThanOrEqual(0);
        return this.row(name).locator("td").nth(column);
    }
}
