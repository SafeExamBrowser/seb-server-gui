import { expect, type Locator, type Page } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import { notImplemented } from "../../../../utils/helpers.ts";
import { BasicPageModel } from "../../generic-models/basic-page.model.ts";
import { EntityTableModel } from "../../widgets/entity-table.model.ts";

const ROUTE = "/monitoring/:examId/client/:connectionToken";
const PREFIX = "monitoring-client-detail-page";
// the route has no pageTestId meta, so expectVisible only checks the title
const PAGE_TEST_ID = "";

export type ClientAction = "lock" | "quit" | "markCancelled";

export type ClientLogTab = "all" | "info" | "warning" | "error";

const ACTION_LABELS: Record<ClientAction, string> = {
    lock: en.monitoringDetails.info.lock,
    quit: en.monitoringDetails.info.quit,
    markCancelled: en.monitoringDetails.info["mark-cancelled"],
};

const LOG_TAB_LABELS: Record<ClientLogTab, string> = {
    all: en.monitoringDetails.logContainer.sortingAndFilter.all,
    info: en.monitoringDetails.logContainer.sortingAndFilter.info,
    warning: en.monitoringDetails.logContainer.sortingAndFilter.warning,
    error: en.monitoringDetails.logContainer.sortingAndFilter.error,
};

const DIALOG = en.monitoringDialog.instructionConfirm;

export class MonitoringClientModel extends BasicPageModel {
    readonly logTable: EntityTableModel;
    readonly notificationsSkippedNotice: Locator;

    constructor(page: Page) {
        super(page, {
            route: ROUTE,
            testPrefix: PREFIX,
            pageTestId: PAGE_TEST_ID,
        });
        this.logTable = new EntityTableModel(page, "monitoring-client-logs");
        this.notificationsSkippedNotice = page.getByTestId(
            "monitoring-client-detail-notifications-skipped-rows",
        );
    }

    async gotoClient(examId: number, connectionToken: string) {
        await this.page.goto(
            ROUTE.replace(":examId", String(examId)).replace(
                ":connectionToken",
                connectionToken,
            ),
        );
        await this.expectVisible();
    }

    async expectVisible() {
        await expect(this.pageTitle).toBeVisible();
    }

    //------------context panel-------------
    // a section is "<h2 heading> <content>" in the context panel
    private section(heading: string): Locator {
        return this.page
            .getByRole("heading", { name: heading, exact: true })
            .locator("..");
    }

    async expectClientName(sessionName: string) {
        await this.expectTitle(sessionName);
    }

    async expectStatus(statusLabel: string) {
        const status = this.page.getByTestId("monitoring-client-detail-status");
        await expect(status).toHaveText(statusLabel);
        // the chip shrinks to nothing when it isn't kept from shrinking in a long panel
        await expect(status).toBeVisible();
    }

    async expectGroups(groupNames: string[]) {
        await expect(
            this.section(en.monitoringDetails.info.groups).locator(".v-chip"),
        ).toHaveText(groupNames);
    }

    async expectSebInfo(chips: string[]) {
        await expect(
            this.section(en.monitoringDetails.info.sebInfo).locator(".v-chip"),
        ).toHaveText(chips);
    }

    async expectIndicator(name: string, value: string) {
        const row = this.section(en.monitoringDetails.info.indicators)
            .locator("> div")
            .filter({ hasText: name });
        await expect(row.locator("span").last()).toHaveText(value);
    }

    async expectIndicatorsHidden() {
        return notImplemented();
    }

    //------------actions-------------
    actionButton(action: ClientAction): Locator {
        return this.page.getByRole("button", {
            name: ACTION_LABELS[action],
            exact: true,
        });
    }

    async expectActionEnabled(action: ClientAction, enabled: boolean) {
        await expect(this.actionButton(action)).toBeEnabled({ enabled });
    }

    // dialog is labelled by its title (aria-labelledby)
    instructionDialog(title: string): Locator {
        return this.page.getByRole("dialog", { name: title });
    }

    // opens the dialog of the action and clicks its confirm button
    private async confirmInDialog(
        action: ClientAction,
        title: string,
        confirmLabel: string,
        message?: string,
    ) {
        await this.actionButton(action).click();
        const dialog = this.instructionDialog(title);
        if (message !== undefined) {
            await dialog.getByRole("textbox").fill(message);
        }
        await dialog
            .getByRole("button", { name: confirmLabel, exact: true })
            .click();
        await expect(dialog).toBeHidden();
    }

    async lock(message: string) {
        await this.confirmInDialog(
            "lock",
            DIALOG.lockSeb,
            DIALOG.lock,
            message,
        );
    }

    async quit() {
        await this.confirmInDialog("quit", DIALOG.quitSeb, DIALOG.quit);
    }

    async markCancelled() {
        await this.confirmInDialog(
            "markCancelled",
            DIALOG.cancelSeb,
            DIALOG.markCancel,
        );
    }

    async openAndCancelDialog(action: ClientAction) {
        return notImplemented(action);
    }

    //------------notifications-------------
    // the innermost card with the text, not the panels around it
    notificationCard(text: string): Locator {
        return this.page
            .locator(".v-card")
            .filter({ hasText: text })
            .filter({ hasNot: this.page.locator(".v-card") });
    }

    async expectNotificationCard(text: string, visible: boolean) {
        await expect(this.notificationCard(text)).toHaveCount(visible ? 1 : 0);
    }

    async resolveRaiseHand() {
        await this.page
            .getByRole("button", {
                name: en.monitoringDetails.main.resolveRaiseHand,
            })
            .click();
    }

    async unlockScreen() {
        await this.page
            .getByRole("button", {
                name: en.monitoringDetails.main.unlockScreen,
            })
            .click();
    }

    //------------main area-------------
    // the main tabs are the first tab row, the log filter tabs come after them
    async expectTabs(tabLabels: string[]) {
        await expect(
            this.page.getByRole("tablist").first().getByRole("tab"),
        ).toHaveText(tabLabels);
    }

    async selectMainTab(label: string) {
        await this.page.getByRole("tab", { name: label, exact: true }).click();
    }

    //------------logs-------------
    logRows(): Locator {
        return this.logTable.root.locator("tbody tr");
    }

    private logTextCells(): Locator {
        return this.logTable.root.locator('[data-testid$="-cell-text"]');
    }

    // the message column, newest first
    async expectLogRows(texts: string[]) {
        await expect(this.logTextCells()).toHaveText(texts);
    }

    async expectLogRowCount(count: number) {
        await expect(this.logTextCells()).toHaveCount(count);
    }

    async selectLogTab(tab: ClientLogTab) {
        await this.page
            .getByRole("tab", { name: LOG_TAB_LABELS[tab], exact: true })
            .click();
    }

    async searchLogs(text: string) {
        const input = this.page.getByPlaceholder(
            en.monitoringDetails.logContainer.sortingAndFilter.searchForLogs,
        );
        await input.fill(text);
        await input.press("Enter");
    }

    async goToLogPage(pageNumber: number) {
        await this.logTable.goToPage(pageNumber);
    }

    //------------navigation-------------
    async backToClientList() {
        await this.page
            .getByRole("button", {
                name: en.monitoringDetails.info.backToClientList,
            })
            .click();
    }
}
