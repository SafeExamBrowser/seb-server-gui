import { expect, type Locator, type Page } from "@playwright/test";

import { MonitoringBulkActionEnum } from "@/pages/(app)/monitoring/[examId]/client/types.ts";

import { notImplemented } from "../../../../utils/helpers.ts";
import { BasicPageModel } from "../../generic-models/basic-page.model.ts";
import { SearchBarModel } from "../../widgets/search-bar.model.ts";

const ROUTE = "/monitoring/:id/client";
const PREFIX = "monitoring-clients";
const PAGE_TEST_ID = "monitoring-detail-clients-page";

// columns before the optional indicator columns, so their position is fixed
const ICONS_COLUMN = 1;
const NAME_COLUMN = 2;
const STATUS_COLUMN = 5;

const GROUP_CHIP = "monitoring-clients-group-chip";
const GROUP_DIALOG = "monitoring-clients-group-dialog";

type GroupDialogField =
    | "name"
    | "ipRangeStart"
    | "ipRangeEnd"
    | "nameRangeStartLetter"
    | "nameRangeEndLetter";

// the testIdSuffix of the filter sections in useMonitoringClientsFilters.ts
export const MONITORING_CLIENTS_FILTER = {
    groups: "groups",
    states: "states",
    notifications: "notifications",
    indicators: "indicators",
} as const;

export type MonitoringClientsFilterSection =
    (typeof MONITORING_CLIENTS_FILTER)[keyof typeof MONITORING_CLIENTS_FILTER];

export class MonitoringClientsModel extends BasicPageModel {
    readonly searchBar: SearchBarModel;
    readonly skippedRowsNotice: Locator;

    constructor(page: Page) {
        super(page, {
            route: ROUTE,
            testPrefix: PREFIX,
            pageTestId: PAGE_TEST_ID,
        });
        this.searchBar = new SearchBarModel(page, PREFIX);
        this.skippedRowsNotice = page.getByTestId(`${PREFIX}-skipped-rows`);
    }

    // query e.g. { "show-states": "ACTIVE,MISSING" }
    async gotoWithQuery(examId: number, query: Record<string, string>) {
        await this.page.goto(
            `${this.url(examId)}?${new URLSearchParams(query)}`,
        );
        await this.expectVisible();
    }

    // the url is on the client list and its query is exactly the given one
    async expectQuery(examId: number, query: Record<string, string>) {
        await expect(this.page).toHaveURL(new RegExp(`${this.url(examId)}\\?`));
        // retried, because the path already matches before a filter click changes the query
        await expect
            .poll(() =>
                Object.fromEntries(new URL(this.page.url()).searchParams),
            )
            .toEqual(query);
    }

    //------------table-------------
    // the rows have no test ids, they are located by the user name / session column
    rows(): Locator {
        return this.page.locator(".v-data-table tbody tr");
    }

    row(sessionName: string): Locator {
        return this.rows().filter({
            has: this.page.getByText(sessionName, { exact: true }),
        });
    }

    async expectRowNames(sessionNames: string[]) {
        await expect(this.rows()).toHaveCount(sessionNames.length);
        for (const sessionName of sessionNames) {
            await expect(this.row(sessionName)).toBeVisible();
        }
    }

    // the session names of the rows, top to bottom
    async expectRowOrder(sessionNames: string[]) {
        await expect(
            this.rows().locator(`td:nth-child(${NAME_COLUMN + 1})`),
        ).toHaveText(sessionNames);
    }

    // a click on a sortable header cycles through ascending, descending and unsorted
    async sortBy(columnTitle: string) {
        await this.page
            .locator(".v-data-table thead")
            .getByRole("button", { name: columnTitle })
            .click();
    }

    // before checking that a row lacks something, so the absence isn't a row that hasn't loaded yet
    private async expectRowLoaded(sessionName: string) {
        await expect(this.row(sessionName)).toBeVisible();
    }

    async expectRowStatus(sessionName: string, statusLabel: string) {
        await expect(
            this.row(sessionName).locator("td").nth(STATUS_COLUMN),
        ).toHaveText(statusLabel);
    }

    async expectRowGroups(sessionName: string, groupNames: string[]) {
        await this.expectRowLoaded(sessionName);
        await expect(this.groupChips(sessionName)).toHaveText(groupNames);
    }

    // a group chip opens a dialog with the group's values
    async openGroupDialog(sessionName: string, groupName: string) {
        await this.groupChips(sessionName)
            .filter({ hasText: groupName })
            .click();
        await expect(this.groupDialog()).toBeVisible();
    }

    // the values of the group dialog's text fields
    async expectGroupDialogValues(
        values: Partial<Record<GroupDialogField, string>>,
    ) {
        for (const [field, value] of Object.entries(values)) {
            await expect(
                this.page
                    .getByTestId(`${GROUP_DIALOG}-${field}`)
                    .locator("input"),
            ).toHaveValue(value);
        }
    }

    private groupChips(sessionName: string): Locator {
        return this.row(sessionName).getByTestId(GROUP_CHIP);
    }

    private groupDialog(): Locator {
        return this.page.getByTestId(GROUP_DIALOG);
    }

    async expectLockPendingIcon(sessionName: string, visible: boolean) {
        await this.expectRowLoaded(sessionName);
        await expect(
            this.row(sessionName)
                .locator("td")
                .nth(ICONS_COLUMN)
                .locator(".mdi-monitor-lock"),
        ).toHaveCount(visible ? 1 : 0);
    }

    async expectRaiseHandIcon(sessionName: string, visible: boolean) {
        await this.expectRowLoaded(sessionName);
        await expect(
            this.row(sessionName)
                .locator("td")
                .nth(ICONS_COLUMN)
                .locator(".mdi-hand-back-right"),
        ).toHaveCount(visible ? 1 : 0);
    }

    // the chevron is the last button of the row
    async openClient(sessionName: string) {
        await this.row(sessionName)
            .locator("td")
            .last()
            .locator(".mdi-chevron-right")
            .click();
    }

    //------------filters / search-------------
    async toggleFilter(section: MonitoringClientsFilterSection, value: string) {
        await this.searchBar.filters.toggle(section, value);
    }

    async clearAllFilters() {
        await this.page.getByTestId(`${PREFIX}-clear-all-button`).click();
    }

    async search(text: string) {
        await this.searchBar.search(text);
    }

    //------------bulk actions-------------
    actionButton(action: MonitoringBulkActionEnum): Locator {
        return this.page.getByTestId(
            `${PREFIX}-action-${action.toLowerCase()}-button`,
        );
    }

    async expectActionButtonVisible(
        action: MonitoringBulkActionEnum,
        visible: boolean,
    ) {
        await expect(this.actionButton(action)).toBeVisible({ visible });
    }

    async armAction(action: MonitoringBulkActionEnum) {
        await this.actionButton(action).click();
        await expect(
            this.page.getByTestId(`${PREFIX}-armed-action-panel`),
        ).toBeVisible();
    }

    async expectRowSelectable(sessionName: string, selectable: boolean) {
        return notImplemented(sessionName, selectable);
    }

    async selectRow(sessionName: string) {
        await this.row(sessionName).getByRole("checkbox").check();
    }

    async setLockMessage(message: string) {
        await this.page
            .getByTestId(`${PREFIX}-lock-message-input`)
            .getByRole("textbox")
            .fill(message);
    }

    confirmActionButton(): Locator {
        return this.page.getByTestId(`${PREFIX}-confirm-action-button`);
    }

    async expectConfirmActionEnabled(enabled: boolean) {
        await expect(this.confirmActionButton()).toBeEnabled({ enabled });
    }

    async confirmAction() {
        await this.confirmActionButton().click();
    }

    async cancelAction() {
        await this.page.getByTestId(`${PREFIX}-cancel-action-button`).click();
        await expect(
            this.page.getByTestId(`${PREFIX}-armed-action-panel`),
        ).toBeHidden();
    }
}
