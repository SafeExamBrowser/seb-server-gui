import { expect } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import { SEBSettingsPanelModel } from "./seb-settings-panel.model.ts";

const PUBLISH_URL = /\/seb-settings\/\d+\/publish$/;
const UNDO_URL = /\/seb-settings\/\d+\/undo-changes$/;

// Mirrors SebSettingsDialog.vue: the SEB settings panel of an exam or an exam template in a dialog.
// Save publishes the changes, Cancel (and every other way of closing it) undoes them.
export class SEBSettingsDialogModel extends SEBSettingsPanelModel {
    private async closeWith(button: string, url: RegExp) {
        const closed = this.root
            .page()
            .waitForResponse(
                (response) =>
                    response.request().method() === "POST" &&
                    url.test(response.url()),
            );
        await this.root
            .getByRole("button", { name: button, exact: true })
            .click();
        await closed;
        await expect(this.root).toBeHidden();
    }

    async save() {
        await this.closeWith(en.general.saveButton, PUBLISH_URL);
    }

    async cancel() {
        await this.closeWith(en.general.cancelButton, UNDO_URL);
    }
}
