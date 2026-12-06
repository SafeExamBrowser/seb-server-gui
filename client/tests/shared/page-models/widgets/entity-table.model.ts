import { expect, type Locator, type Page } from "@playwright/test";

import { selectVuetifyOptionByName } from "../../../utils/helpers.ts";

export class EntityTableModel {
    readonly page: Page;
    readonly testIdBase: string;
    readonly root: Locator;
    readonly pagination: Locator;
    readonly itemsPerPage: Locator;
    // the notice above the table for rows the GUI couldn't read, and its "Copy details"
    readonly skippedRowsNotice: Locator;
    readonly skippedRowsCopyButton: Locator;

    constructor(page: Page, testIdBase: string) {
        this.page = page;
        this.testIdBase = testIdBase;
        this.root = page.getByTestId(`${testIdBase}-table`);
        this.pagination = page.getByTestId(`${testIdBase}-pagination`);
        this.itemsPerPage = page.getByTestId(`${testIdBase}-items-per-page`);
        this.skippedRowsNotice = page.getByTestId(`${testIdBase}-skipped-rows`);
        this.skippedRowsCopyButton = page.getByTestId(
            `${testIdBase}-skipped-rows-copy`,
        );
    }

    async expectVisible() {
        await expect(this.root).toBeVisible();
    }

    row(id: string | number): Locator {
        return this.page.getByTestId(`${this.testIdBase}-row-${id}`);
    }

    cell(id: string | number, columnKey: string): Locator {
        return this.page.getByTestId(
            `${this.testIdBase}-row-${id}-cell-${columnKey}`,
        );
    }

    statusChip(id: string | number): Locator {
        return this.page.getByTestId(
            `${this.testIdBase}-row-${id}-status-chip`,
        );
    }

    rowAction(id: string | number, actionKey: string): Locator {
        return this.page.getByTestId(
            `${this.testIdBase}-row-${id}-${actionKey}-button`,
        );
    }

    editButton(id: string | number): Locator {
        return this.rowAction(id, "edit");
    }

    deleteButton(id: string | number): Locator {
        return this.rowAction(id, "delete");
    }

    header(columnKey: string): Locator {
        return this.page.getByTestId(`${this.testIdBase}-header-${columnKey}`);
    }

    async sortByColumn(columnKey: string) {
        await this.header(columnKey).click();
    }

    pageButton(pageNumber: number): Locator {
        return this.pagination.getByRole("button", {
            name: new RegExp(
                `^(?:Go to page|Page)\\s+${pageNumber}(?:,|$)`,
                "i",
            ),
        });
    }

    async goToPage(pageNumber: number) {
        await this.pageButton(pageNumber).first().click();
    }

    async setItemsPerPage(value: number) {
        await selectVuetifyOptionByName(
            this.page,
            this.itemsPerPage,
            String(value),
        );
    }

    async hasPage(pageNumber: number): Promise<boolean> {
        return (await this.pageButton(pageNumber).count()) > 0;
    }

    async currentItemsPerPage(): Promise<number> {
        const text = await this.itemsPerPage
            .locator(".v-select__selection-text")
            .first()
            .innerText();
        return Number(text.trim());
    }

    async expectRowVisible(id: string | number) {
        await expect(this.row(id)).toBeVisible();
    }

    async expectRowAbsent(id: string | number) {
        await expect(this.row(id)).toHaveCount(0);
    }

    // the rows the table shows, top to bottom, exactly these
    async expectRows(ids: (string | number)[]) {
        const rows = this.root.locator("tbody tr[data-testid]");
        await expect
            .poll(() =>
                rows.evaluateAll((elements) =>
                    elements.map((element) =>
                        element.getAttribute("data-testid"),
                    ),
                ),
            )
            .toEqual(ids.map((id) => `${this.testIdBase}-row-${id}`));
    }

    async expectStatusText(id: string | number, text: "Active" | "Inactive") {
        await expect(this.statusChip(id)).toHaveText(text);
    }
}
