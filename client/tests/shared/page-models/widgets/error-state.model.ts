import { expect, type Locator, type Page } from "@playwright/test";

import {
    ERROR_STATE_COPY_TEST_ID,
    ERROR_STATE_TEST_ID,
} from "@/components/widgets/errorState/errorStateContracts.ts";

export class ErrorStateModel {
    readonly root: Locator;
    // "Copy details", shown when the error has a report (e.g. data the GUI couldn't read)
    readonly copyButton: Locator;

    constructor(page: Page) {
        this.root = page.getByTestId(ERROR_STATE_TEST_ID);
        this.copyButton = page.getByTestId(ERROR_STATE_COPY_TEST_ID);
    }

    async expectVisible() {
        await expect(this.root).toBeVisible();
    }
}
