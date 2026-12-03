import { type Page } from "@playwright/test";

import { SEB_SETTINGS_IMPORT_FIELD } from "@/pages/(app)/exam-template/create/components/stepSEBSettings/sebSettingsImportFormConfig.ts";

import { FormDialogModel } from "../../widgets/form-dialog.model.ts";
import {
    type FormFieldFile,
    FormFieldModel,
} from "../../widgets/form-field.model.ts";

export type SEBSettingsImportInput = {
    file: FormFieldFile;
    password?: string;
    quitPassword?: string;
};

// The SEB settings import is a FormDialog embedded by the exam template detail (SEB settings box)
// and by step 2 of the exam template wizard: a SEB settings file and its optional passwords.
export class SEBSettingsImportDialogModel extends FormDialogModel {
    readonly fileField: FormFieldModel;
    readonly passwordField: FormFieldModel;
    readonly quitPasswordField: FormFieldModel;

    constructor(page: Page, testIdBase: string) {
        super(page, testIdBase);
        this.fileField = new FormFieldModel(
            page,
            `${this.formTestId}-field-${SEB_SETTINGS_IMPORT_FIELD.file}`,
            "file",
        );
        this.passwordField = new FormFieldModel(
            page,
            `${this.formTestId}-field-${SEB_SETTINGS_IMPORT_FIELD.password}`,
            "password",
        );
        this.quitPasswordField = new FormFieldModel(
            page,
            `${this.formTestId}-field-${SEB_SETTINGS_IMPORT_FIELD.quitPassword}`,
            "password",
        );
    }

    async fill(input: SEBSettingsImportInput) {
        await this.fileField.setFile(input.file);
        if (input.password !== undefined) {
            await this.passwordField.fill(input.password);
        }
        if (input.quitPassword !== undefined) {
            await this.quitPasswordField.fill(input.quitPassword);
        }
    }

    // opens the dialog, fills it and submits it; the caller checks the outcome
    async importFile(input: SEBSettingsImportInput) {
        await this.open();
        await this.fill(input);
        await this.submit();
    }
}
