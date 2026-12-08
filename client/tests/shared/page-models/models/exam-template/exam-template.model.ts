import { expect, type Locator, type Page } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import { DetailPageModel } from "../../generic-models/detail-page.model.ts";
import { ClientGroupsTableModel } from "../../widgets/client-groups-table.model.ts";
import { ErrorStateModel } from "../../widgets/error-state.model.ts";
import { FormDialogModel } from "../../widgets/form-dialog.model.ts";
import { FormFieldModel } from "../../widgets/form-field.model.ts";
import { SEBSettingsDialogModel } from "../../widgets/seb-settings-dialog.model.ts";
import type { ExamTemplateNamingInput } from "./exam-template-create.model.ts";
import { SEBSettingsImportDialogModel } from "./seb-settings-import-dialog.model.ts";

const ROUTE = "/exam-template/:id";
const PREFIX = "examTemplateDetail";
const PAGE_TEST_ID = "exam-template-detail-page";
const SEB_SETTINGS_IMPORT = "exam-template-seb-settings-import";

export class ExamTemplateModel extends DetailPageModel {
    readonly errorState: ErrorStateModel;
    readonly breadCrumb: Locator;
    readonly clientGroups: ClientGroupsTableModel;
    readonly sebSettingsImportDialog: SEBSettingsImportDialogModel;
    // one per indicator row, so it is opened from the row (openIndicatorEditDialog)
    readonly indicatorEditDialog: FormDialogModel;
    readonly indicatorNameField: FormFieldModel;

    constructor(page: Page) {
        super(page, {
            route: ROUTE,
            testPrefix: PREFIX,
            pageTestId: PAGE_TEST_ID,
        });
        this.errorState = new ErrorStateModel(page);
        this.breadCrumb = page.getByRole("navigation", { name: "Breadcrumb" });
        this.clientGroups = new ClientGroupsTableModel(page);
        this.sebSettingsImportDialog = new SEBSettingsImportDialogModel(
            page,
            SEB_SETTINGS_IMPORT,
        );
        this.indicatorEditDialog = new FormDialogModel(page, "indicators-edit");
        this.indicatorNameField = new FormFieldModel(
            page,
            `${this.indicatorEditDialog.formTestId}-field-name`,
            "text",
        );
    }

    // goto() waits for the page title, which is not rendered on the 404 / error pages
    async gotoWithoutWaiting(id: number | string) {
        await this.page.goto(this.url(id));
    }

    async expectExamTemplateTitleVisible(title: string) {
        await this.expectTitle(title);
    }

    //----------------seb settings--------------
    // the value is "<user> - <date and time>"
    async expectSEBSettingsLastModifiedBy(userName: string) {
        await expect(
            this.basicSettingValue(
                en.examTemplateDetail.boxes.sebSettings.modifiedby,
            ),
        ).toContainText(`${userName} - `);
    }

    async expectBasicSettings(expected: ExamTemplateNamingInput) {
        await this.expectBasicSettingText(
            en.examTemplate.fields.name.label,
            expected.name,
        );
        await this.expectBasicSettingText(
            en.examTemplate.fields.description.label,
            expected.description,
        );
        await this.expectBasicSettingText(
            en.examTemplate.fields.examType.label,
            expected.examType,
        );
        await this.expectBasicSettingText(
            en.examTemplate.fields.clientConfiguration.label,
            expected.clientConfiguration,
        );
        await this.expectBasicSettingFlag(
            en.examTemplate.fields.lmsIntegration.label,
            expected.lmsIntegration,
        );
        await this.expectBasicSettingFlag(
            en.examTemplate.fields.institutionalDefault.label,
            expected.institutionalDefault,
        );
        await this.expectBasicSettingFlag(
            en.screenProctoring.enabled.label,
            expected.screenProctoringEnabled,
        );
    }

    async expectSEBSettingsLastModified(value: string) {
        await expect(
            this.basicSettingValue(
                en.examTemplateDetail.boxes.sebSettings.modifiedby,
            ),
        ).toHaveText(value);
    }

    // resolves with the download the export starts
    async exportSEBSettings() {
        const download = this.page.waitForEvent("download");
        await this.page
            .getByRole("button", {
                name: en.examTemplateDetail.boxes.sebSettings.export,
            })
            .click();
        return download;
    }

    async openSEBSettingsDialog() {
        await this.page
            .getByRole("button", {
                name: en.examTemplateDetail.boxes.sebSettings.edit,
            })
            .click();
        const dialog = this.page.getByRole("dialog", {
            name: en.examDetail.main.sebSettings,
        });
        await expect(dialog).toBeVisible();
        return new SEBSettingsDialogModel(dialog);
    }

    async openBasicSettingsEditDialog() {
        await this.page
            .getByRole("button", {
                name: en.examTemplateDetail.boxes.basicSettings.dialogTitle,
            })
            .click();
        const dialog = this.page.getByRole("dialog", {
            name: en.examTemplateDetail.boxes.basicSettings.dialogTitle,
        });
        await expect(dialog).toBeVisible();
        return dialog;
    }

    //------------indicators-------------
    async expectIndicatorRowVisible(
        name: string,
        type: string,
        thresholds: string[],
    ) {
        const row = this.tableRow(
            this.crudTable(en.indicators.entityNamePlural),
            name,
        );

        await expect(row).toBeVisible();
        await expect(row).toContainText(type);

        for (const threshold of thresholds) {
            await expect(row).toContainText(threshold);
        }
    }

    async openIndicatorEditDialog(name: string) {
        await this.indicatorEditDialog.open(
            this.tableRow(this.crudTable(en.indicators.entityNamePlural), name),
        );
    }

    //---------client groups---------
    async expectClientGroupRowCount(count: number) {
        await expect(
            this.crudTable(en.clientGroups.entityNamePlural)
                .locator("tbody")
                .getByRole("row"),
        ).toHaveCount(count);
    }

    //---------connection configuration---------
    async expectConnectionConfiguration(name: string) {
        await expect(this.page.getByText(name)).toBeVisible();
    }

    async clickBreadCrumb(label: string) {
        await this.breadCrumb.getByRole("link", { name: label }).click();
    }
}
