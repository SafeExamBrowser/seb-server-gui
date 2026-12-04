import { expect, type Locator, type Page } from "@playwright/test";

import { ConfirmButtonModel } from "./confirm-button.model.ts";
import { FiltersBarModel } from "./filters-bar.model.ts";
import { SearchBoxModel } from "./search-box.model.ts";

export class SearchBarModel {
    readonly page: Page;
    readonly testIdBase: string;
    readonly root: Locator;
    readonly searchBox: SearchBoxModel;
    readonly searchButton: ConfirmButtonModel;
    readonly clearAllButton: Locator;
    readonly filters: FiltersBarModel;
    readonly dateInput: Locator;

    constructor(page: Page, testIdBase: string) {
        this.page = page;
        this.testIdBase = testIdBase;
        this.root = page.getByTestId(`${testIdBase}-filters-container`);
        this.searchBox = new SearchBoxModel(page, testIdBase);
        this.searchButton = new ConfirmButtonModel(
            page,
            `${testIdBase}-search-button`,
        );
        this.clearAllButton = page.getByTestId(
            `${testIdBase}-search-cancel-button`,
        );
        this.filters = new FiltersBarModel(page, testIdBase);
        this.dateInput = page
            .getByTestId(`${testIdBase}-search-date`)
            .locator("input");
    }

    async expectVisible() {
        await expect(this.root).toBeVisible();
        await this.searchBox.expectVisible();
        await this.searchButton.expectVisible();
    }

    async submit() {
        await this.searchButton.click();
    }

    async search(value: string) {
        await this.searchBox.fill(value);
        await this.submit();
    }

    // `date` as the user types it, dd.MM.yyyy
    async setDate(date: string) {
        await this.dateInput.fill(date);
        await this.dateInput.press("Enter");
    }

    async clearAll() {
        await this.clearAllButton.click();
    }

    async expectInputValue(value: string) {
        await this.searchBox.expectValue(value);
    }

    async expectInputEmpty() {
        await this.searchBox.expectEmpty();
    }
}
