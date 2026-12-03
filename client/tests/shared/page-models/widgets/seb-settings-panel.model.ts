import { expect, type Locator } from "@playwright/test";

// Mirrors SEBSettingsPanel.vue: the SEB settings in tabs, wherever the panel is embedded (step 2 of
// the exam template wizard, the SEB settings dialog of an exam template). `root` is the element
// that contains the panel.
export class SEBSettingsPanelModel {
    readonly root: Locator;

    constructor(root: Locator) {
        this.root = root;
    }

    async openTab(tabName: string) {
        await this.root.getByRole("tab", { name: tabName }).click();
    }

    checkbox(label: string) {
        return this.root.getByRole("checkbox", { name: label, exact: true });
    }

    async setCheckbox(label: string, checked: boolean) {
        const checkbox = this.checkbox(label);
        await checkbox.setChecked(checked);
        await expect(checkbox).toBeChecked({ checked });
    }

    async expectCheckbox(label: string, checked: boolean) {
        await expect(this.checkbox(label)).toBeChecked({ checked });
    }
}
