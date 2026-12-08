import { expect, type Locator, type Response } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

// The panel saves every change on its own: a single value with a POST to the settings of the exam or
// template, a new table row with a POST to its table rows, a deleted one with a DELETE. The patterns
// leave out the API prefix, so they hold for whichever client sends them.
const SAVE_VALUE_URL = /\/seb-settings\/\d+$/;
const TABLE_ROW_URL = /\/seb-settings\/\d+\/table\/row(?:$|\?)/;

const URL_FILTER_RULE_DIALOG =
    en.sebSettings.networkView.URLFilterRules.editDialogTitle;

// Mirrors SEBSettingsPanel.vue: the SEB settings in tabs, wherever the panel is embedded (step 2 of
// the exam template wizard, the SEB settings dialog of an exam template or an exam). `root` is the
// element that contains the panel.
export class SEBSettingsPanelModel {
    readonly root: Locator;

    constructor(root: Locator) {
        this.root = root;
    }

    // resolves once the panel saved `count` single values, e.g. the cells of a table row
    private savedValues(count = 1) {
        const page = this.root.page();
        return new Promise<void>((resolve) => {
            let saved = 0;
            const handleResponse = (response: Response) => {
                if (
                    response.request().method() !== "POST" ||
                    !SAVE_VALUE_URL.test(response.url())
                ) {
                    return;
                }
                saved += 1;
                if (saved === count) {
                    page.off("response", handleResponse);
                    resolve();
                }
            };
            page.on("response", handleResponse);
        });
    }

    private tableRowResponse(method: "POST" | "DELETE") {
        return this.root
            .page()
            .waitForResponse(
                (response) =>
                    response.request().method() === method &&
                    TABLE_ROW_URL.test(response.url()),
            );
    }

    async openTab(tabName: string) {
        await this.root.getByRole("tab", { name: tabName }).click();
    }

    checkbox(label: string) {
        return this.root.getByRole("checkbox", { name: label, exact: true });
    }

    // changes the checkbox, which the panel then saves
    async changeCheckbox(label: string, checked: boolean) {
        const checkbox = this.checkbox(label);
        await expect(checkbox).toBeChecked({ checked: !checked });
        await checkbox.setChecked(checked);
        await expect(checkbox).toBeChecked({ checked });
    }

    // changes the checkbox and waits until the panel saved it
    async setCheckbox(label: string, checked: boolean) {
        const saved = this.savedValues();
        await this.changeCheckbox(label, checked);
        await saved;
    }

    async expectCheckbox(label: string, checked: boolean) {
        await expect(this.checkbox(label)).toBeChecked({ checked });
    }

    textField(label: string) {
        return this.root.getByRole("textbox", { name: label, exact: true });
    }

    // a text setting saves when it loses the focus
    async setText(label: string, value: string) {
        const field = this.textField(label);
        await field.fill(value);
        const saved = this.savedValues();
        await field.blur();
        await saved;
    }

    async expectText(label: string, value: string) {
        await expect(this.textField(label)).toHaveValue(value);
    }

    //------------URL filter rules (network tab)-------------
    private urlFilterRules() {
        return this.root.getByTestId("seb-settings-url-filter-rules");
    }

    urlFilterRule(expression: string) {
        return this.urlFilterRules()
            .getByRole("row")
            .filter({ hasText: expression });
    }

    // adds an active "block" rule: the panel adds a row and then saves its four cells
    async addURLFilterRule(expression: string) {
        await this.root.getByTestId("seb-settings-url-filter-rule-add").click();
        const dialog = this.root.page().getByRole("dialog", {
            name: URL_FILTER_RULE_DIALOG,
        });
        await expect(dialog).toBeVisible();
        await dialog
            .getByRole("textbox", {
                name: en.sebSettings.networkView.URLFilterRules.expression,
            })
            .fill(expression);

        const added = this.tableRowResponse("POST");
        const saved = this.savedValues(4);
        await dialog
            .getByRole("button", { name: en.general.saveButton, exact: true })
            .click();
        await added;
        await saved;
        await expect(dialog).toBeHidden();
    }

    async deleteURLFilterRule(expression: string) {
        const deleted = this.tableRowResponse("DELETE");
        await this.urlFilterRule(expression)
            .getByTestId("seb-settings-url-filter-rule-delete")
            .click();
        await deleted;
    }

    async expectURLFilterRule(expression: string) {
        await expect(this.urlFilterRule(expression)).toBeVisible();
    }

    // once the table shows, so the rule isn't only missing because the tab still loads
    async expectNoURLFilterRule(expression: string) {
        await expect(this.urlFilterRules()).toBeVisible();
        await expect(this.urlFilterRule(expression)).toHaveCount(0);
    }
}
