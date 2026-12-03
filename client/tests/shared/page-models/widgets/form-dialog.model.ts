import { expect, type Locator, type Page } from "@playwright/test";

// Mirrors the test ids FormDialog.vue derives from its `dataTestId` prop; the embedded
// FormBuilder namespaces its fields under `formTestId` (`<formTestId>-field-<name>`).
export class FormDialogModel {
    readonly page: Page;
    readonly root: Locator;
    readonly formTestId: string;
    readonly activatorTestId: string;
    readonly submitButton: Locator;
    readonly cancelButton: Locator;
    readonly error: Locator;

    constructor(page: Page, testIdBase: string) {
        this.page = page;
        this.root = page.getByTestId(`${testIdBase}-create-dialog`);
        this.formTestId = `${testIdBase}-create-dialog-form`;
        this.activatorTestId = `${testIdBase}-create-dialog-activator-button`;
        this.submitButton = page.getByTestId(
            `${testIdBase}-create-dialog-submit-button`,
        );
        this.cancelButton = page.getByTestId(
            `${testIdBase}-create-dialog-cancel-button`,
        );
        this.error = page.getByTestId(`${testIdBase}-create-dialog-error`);
    }

    // clicks the default activator; pass a scope when several dialogs share the base (one per table row)
    async open(scope: Page | Locator = this.page) {
        await scope.getByTestId(this.activatorTestId).click();
        await this.expectVisible();
    }

    async expectVisible() {
        await expect(this.root).toBeVisible();
    }

    async expectHidden() {
        await expect(this.root).toBeHidden();
    }

    async submit() {
        await this.submitButton.click();
    }

    async cancel() {
        await this.cancelButton.click();
    }
}
