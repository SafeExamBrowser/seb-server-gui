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

export class ExamModel extends DetailPageModel {
    constructor(page: Page) {
        super(page, {
            route: ROUTE,
            testPrefix: PREFIX,
            pageTestId: PAGE_TEST_ID,
        });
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

    //------------side panel-------------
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

    async saveEditDialog(dialog: Locator) {
        await dialog
            .getByRole("button", { name: en.general.saveButton })
            .click();
        await expect(dialog).toBeHidden();
    }

    async changeExamType(typeLabel: string) {
        const dialog = await this.openEditDialog(
            en.examDetail.boxes.basicSettings.title,
        );
        const typeSelect = dialog
            .locator(".v-select")
            .filter({ hasText: en.examDetail.info.type });
        // the helper clicks with force; wait until the dialog stopped animating,
        // otherwise the click can hit the backdrop and close the dialog
        await typeSelect.click({ trial: true });
        await selectVuetifyOptionByName(this.page, typeSelect, typeLabel);
        await this.saveEditDialog(dialog);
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
