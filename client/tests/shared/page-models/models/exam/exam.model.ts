import { expect, type Locator, type Page } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import { selectVuetifyOptionByName } from "../../../../utils/helpers.ts";
import { DetailPageModel } from "../../generic-models/detail-page.model.ts";

const ROUTE = "/exam/:id";
const PREFIX = "examDetail";
const PAGE_TEST_ID = "exam-details-page";

export type ExamBasicSettingsExpectation = {
    name: string;
    startUrl: string;
    start: string;
    end: string;
    examType: string;
};

// What the basic settings dialog changes; a field left out keeps its value. Name and URL can only
// be edited on an exam with URL. Labels are the ones the dialog shows (e.g. EXAM_TYPE_LABELS).
export type ExamBasicSettingsChanges = {
    name?: string;
    url?: string;
    typeLabel?: string;
    consecutiveExamName?: string;
    quitPassword?: string;
    encryptPassword?: string;
    screenProctoring?: boolean;
};

export class ExamModel extends DetailPageModel {
    constructor(page: Page) {
        super(page, {
            route: ROUTE,
            testPrefix: PREFIX,
            pageTestId: PAGE_TEST_ID,
        });
    }

    // waits for the detail page of a newly created exam and returns its id
    async expectCreatedExamPage() {
        await expect(this.page).toHaveURL(/\/exam\/\d+$/);
        return Number(/\/exam\/(\d+)$/.exec(this.page.url())?.[1]);
    }

    async expectExamTitleVisible(title: string) {
        await this.expectTitle(title);
    }

    async expectBasicSettings(expected: ExamBasicSettingsExpectation) {
        await this.expectBasicSettingText(
            en.examDetail.info.name,
            expected.name,
        );
        await this.expectBasicSettingText(
            en.examDetail.info.url,
            expected.startUrl,
        );
        await this.expectBasicSettingText(
            en.examDetail.info.start,
            expected.start,
        );
        await this.expectBasicSettingText(en.examDetail.info.end, expected.end);
        await this.expectBasicSettingText(
            en.examDetail.info.type,
            expected.examType,
        );
    }

    // a password row shows dots until its eye button reveals the value
    async expectPasswordSettingText(label: string, value: string) {
        const setting = this.basicSettingValue(label);
        await setting
            .getByRole("button", { name: en.general.showPassword })
            .click();
        await expect(setting).toHaveText(value);
    }

    //------------side panel-------------
    // the SEB settings and the SEB keys box both show who last changed the exam configuration
    async expectLastModified(boxTitle: string, value: string | RegExp) {
        await expect(
            this.basicSettingValue(
                en.examDetail.boxes.lastModifiedBy,
                this.box(boxTitle),
            ),
        ).toHaveText(value);
    }

    async expectSidePanelStatus(statusLabel: string) {
        await expect(
            this.page.getByTestId("exam-side-panel-status"),
        ).toHaveText(statusLabel);
    }

    async expectSidePanelTemplate(templateName: string) {
        await expect(
            this.page.getByTestId("exam-side-panel-template"),
        ).toHaveText(templateName);
    }

    //------------side panel actions-------------
    sidePanelAction(label: string): Locator {
        return this.page.getByRole("button", { name: label, exact: true });
    }

    // monitor is a link to the monitoring page, not a button
    monitorAction(): Locator {
        return this.page.getByRole("link", {
            name: en.examDetail.sidePanel.actions.monitorExam,
        });
    }

    deleteDialog(): Locator {
        return this.page.getByRole("dialog", {
            name: en.examDetail.deleteDialog.title,
        });
    }

    connectionDialog(): Locator {
        return this.page.getByRole("dialog", {
            name: en.examDetail.sidePanel.connectionDialog.title,
        });
    }

    //------------box edit dialogs-------------
    // the pencil button of a box is labelled like the dialog it opens
    async openEditDialog(label: string): Promise<Locator> {
        await this.page
            .getByRole("button", { name: label, exact: true })
            .click();
        const dialog = this.page.getByRole("dialog", { name: label });
        await expect(dialog).toBeVisible();
        return dialog;
    }

    // the pencil buttons (BoxActionButton) are only disabled by style: they have neither
    // a disabled attribute nor aria-disabled, so toBeDisabled() can not see it
    async expectEditButtonDisabled(label: string) {
        await expect(
            this.page.getByRole("button", { name: label, exact: true }),
        ).toHaveClass(/v-icon-btn--disabled/);
    }

    async saveEditDialog(dialog: Locator) {
        await dialog
            .getByRole("button", { name: en.general.saveButton })
            .click();
        await expect(dialog).toBeHidden();
    }

    async editBasicSettings(changes: ExamBasicSettingsChanges) {
        const dialog = await this.openEditDialog(
            en.examDetail.boxes.basicSettings.title,
        );
        if (changes.name !== undefined) {
            await dialog.getByLabel(en.examDetail.info.name).fill(changes.name);
        }
        if (changes.url !== undefined) {
            await dialog.getByLabel(en.examDetail.info.url).fill(changes.url);
        }
        if (changes.typeLabel !== undefined) {
            await this.selectInDialog(
                dialog,
                en.examDetail.info.type,
                changes.typeLabel,
            );
        }
        if (changes.consecutiveExamName !== undefined) {
            await this.selectInDialog(
                dialog,
                en.examDetail.info.consecutiveExam,
                changes.consecutiveExamName,
            );
        }
        if (changes.quitPassword !== undefined) {
            await dialog
                .getByLabel(en.examDetail.info.quitPassword)
                .fill(changes.quitPassword);
        }
        if (changes.encryptPassword !== undefined) {
            // the eye icon that reveals the password carries the label too
            await dialog
                .getByRole("textbox", {
                    name: en.examDetail.info.encryptPassword,
                })
                .fill(changes.encryptPassword);
        }
        if (changes.screenProctoring !== undefined) {
            await dialog
                .getByRole("checkbox", {
                    name: en.screenProctoring.enabled.label,
                })
                .setChecked(changes.screenProctoring);
        }
        await this.saveEditDialog(dialog);
    }

    private async selectInDialog(
        dialog: Locator,
        label: string,
        optionLabel: string,
    ) {
        const select = dialog.locator(".v-select").filter({ hasText: label });
        // the helper clicks with force; wait until the dialog stopped animating,
        // otherwise the click can hit the backdrop and close the dialog
        await select.click({ trial: true });
        await selectVuetifyOptionByName(this.page, select, optionLabel);
    }

    async changeExamType(typeLabel: string) {
        await this.editBasicSettings({ typeLabel });
    }

    // name and url can only be edited on an exam with URL
    async changeNameAndUrl(name: string, url: string) {
        await this.editBasicSettings({ name, url });
    }

    // clicks the given supervisors in the "available" list of the picker
    async addSupervisors(usernames: string[]) {
        const dialog = await this.openEditDialog(en.boxSupervisors.dialogTitle);
        for (const username of usernames) {
            await dialog
                .getByRole("button")
                .filter({ hasText: username })
                .first()
                .click();
        }
        await this.saveEditDialog(dialog);
    }

    //------------client groups-------------
    async addIPRangeGroup(group: {
        name: string;
        ipRangeStart: string;
        ipRangeEnd: string;
    }) {
        await this.crudTable(en.clientGroups.entityNamePlural)
            .getByRole("button", { name: en.clientGroups.addDialogTitle })
            .click();
        const dialog = this.page.getByRole("dialog", {
            name: en.clientGroups.addDialogTitle,
        });
        await dialog
            .getByLabel(en.clientGroups.fields.name.label)
            .fill(group.name);
        const typeSelect = dialog
            .locator(".v-select")
            .filter({ hasText: en.clientGroups.fields.type.label });
        // the helper clicks with force; wait until the dialog stopped animating
        await typeSelect.click({ trial: true });
        await selectVuetifyOptionByName(
            this.page,
            typeSelect,
            en.clientGroups.fields.type.types.IP_V4_RANGE,
        );
        await dialog
            .getByLabel(en.clientGroups.fields.ipRangeStart.label)
            .fill(group.ipRangeStart);
        await dialog
            .getByLabel(en.clientGroups.fields.ipRangeEnd.label)
            .fill(group.ipRangeEnd);
        await dialog
            .getByRole("button", { name: en.general.createButton })
            .click();
        await expect(dialog).toBeHidden();
    }

    async deleteClientGroup(name: string) {
        await this.tableRow(
            this.crudTable(en.clientGroups.entityNamePlural),
            name,
        )
            .getByRole("button", { name: en.general.deleteButton })
            .click();
        const dialog = this.page.getByRole("dialog", {
            name: en.clientGroups.deleteDialog.title,
        });
        await dialog
            .getByRole("button", {
                name: en.clientGroups.deleteDialog.action,
                exact: true,
            })
            .click();
        await expect(dialog).toBeHidden();
    }

    async setBrowserExamKeys(keys: string) {
        const dialog = await this.openEditDialog(
            en.examDetail.boxes.sebKeys.edit,
        );
        await dialog
            .getByLabel(en.examDetail.boxes.sebKeys.browserExamKey)
            .fill(keys);
        await this.saveEditDialog(dialog);
    }
}
