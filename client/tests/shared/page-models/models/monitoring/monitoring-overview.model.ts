import { expect, type Locator, type Page } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import { notImplemented } from "../../../../utils/helpers.ts";
import { BasicPageModel } from "../../generic-models/basic-page.model.ts";

const ROUTE = "/monitoring/:id";
const PREFIX = "monitoring-detail-page";
const PAGE_TEST_ID = "monitoring-detail-page";

export class MonitoringOverviewModel extends BasicPageModel {
    constructor(page: Page) {
        super(page, {
            route: ROUTE,
            testPrefix: PREFIX,
            pageTestId: PAGE_TEST_ID,
        });
    }

    //------------header-------------
    async expectConnectionsTotal(total: number) {
        await expect(
            this.page.getByTestId(`${PREFIX}-connections-total`),
        ).toHaveText(
            new RegExp(
                `^${total}\\s*${en.monitoringOverview.infos.connections}$`,
            ),
        );
    }

    //------------client states box-------------
    private clientStatesBox(): Locator {
        return this.page.locator(".v-card").filter({
            has: this.page.getByRole("heading", {
                name: en.monitoringOverview.clientStates.clientStates,
            }),
        });
    }

    // a state row is "<dot> <label> <count>" inside the "Client States" box
    stateRow(label: string): Locator {
        return this.clientStatesBox()
            .getByText(label, { exact: true })
            .locator("..");
    }

    async expectStateCount(label: string, count: number) {
        await expect(this.stateRow(label).locator("span").last()).toHaveText(
            String(count),
        );
    }

    async clickState(label: string) {
        await this.stateRow(label).click();
    }

    //------------notifications / indicators box-------------
    async expectNotificationCount(label: string, count: number) {
        return notImplemented(label, count);
    }

    private indicatorsBox(): Locator {
        return this.page.locator(".v-card").filter({
            has: this.page.getByRole("heading", {
                name: en.monitoringOverview.indicators.indicators,
            }),
        });
    }

    // an indicator row is "<icon> <label> <info> <count>" inside the "Indicators" box
    private indicatorRow(label: string): Locator {
        return this.indicatorsBox()
            .getByText(label, { exact: true })
            .locator("../..");
    }

    async expectIndicatorCount(label: string, count: number) {
        await expect(
            this.indicatorRow(label).locator(".v-avatar").last(),
        ).toHaveText(String(count));
    }

    // color is the computed CSS value, e.g. "rgb(255, 152, 0)"
    async expectIndicatorColor(label: string, color: string) {
        await expect(
            this.indicatorRow(label).locator(".v-avatar").last(),
        ).toHaveCSS("background-color", color);
    }

    async clickIndicator(label: string) {
        await this.indicatorRow(label).click();
    }

    async clickNotification(label: string) {
        await this.page
            .locator(".v-card")
            .filter({
                has: this.page.getByRole("heading", {
                    name: en.monitoringOverview.notifications.notifications,
                }),
            })
            .getByText(label, { exact: true })
            .click();
    }

    //------------groups-------------
    groupTile(groupName: string): Locator {
        return this.page
            .getByRole("heading", { name: groupName, exact: true, level: 3 })
            .locator("xpath=ancestor::div[contains(@class, 'v-sheet')][1]");
    }

    // the tile only shows the active clients, not the total
    async expectGroupClients(groupName: string, activeClients: number) {
        await expect(this.groupTile(groupName).locator(".v-chip")).toHaveText(
            new RegExp(
                `^${activeClients}\\s*${en.monitoringOverview.groups.clients.trim()}$`,
            ),
        );
    }

    async clickGroupList(groupName: string) {
        await this.groupTile(groupName)
            .getByRole("button", {
                name: en.monitoringOverview.groups.buttons.viewList,
            })
            .click();
    }

    //------------quit all-------------
    async openQuitAllDialog(): Promise<Locator> {
        await this.page
            .getByRole("button", { name: en.monitoringOverview.quitAll.button })
            .click();
        const dialog = this.page.getByRole("dialog", {
            name: en.monitoringOverview.quitAll.title,
        });
        await expect(dialog).toBeVisible();
        return dialog;
    }

    async confirmQuitAll(confirmText: string) {
        const dialog = this.page.getByRole("dialog", {
            name: en.monitoringOverview.quitAll.title,
        });
        await dialog.getByRole("textbox").fill(confirmText);
        await dialog
            .getByRole("button", { name: en.monitoringOverview.quitAll.doQuit })
            .click();
    }

    //------------app signature keys-------------
    private askLauncher(): Locator {
        return this.page.getByRole("button", {
            name: new RegExp(`^${en.monitoringOverview.ask.askKey}: \\d+$`),
        });
    }

    async expectAskKeyCount(count: number) {
        await expect(this.askLauncher()).toHaveAccessibleName(
            `${en.monitoringOverview.ask.askKey}: ${count}`,
        );
    }

    askDialog(): Locator {
        return this.page.getByRole("dialog", {
            name: en.monitoringDetails.monitoringASKDialog.title,
        });
    }

    async openAskDialog() {
        await this.askLauncher().click();
        await expect(this.askDialog()).toBeVisible();
    }

    // the key's card in the dialog's list; the card shows the full key value
    askKey(keyValue: string): Locator {
        return this.askDialog()
            .getByRole("button")
            .filter({ hasText: keyValue });
    }

    async expectAskKey(
        keyValue: string,
        expected: { granted: boolean; connections: number },
    ) {
        const chips = this.askKey(keyValue).locator(".v-chip");
        await expect(chips.first()).toHaveText(
            expected.granted
                ? en.monitoringDetails.monitoringASKDialog.granted
                : en.monitoringDetails.monitoringASKDialog.notGranted,
        );
        await expect(chips.nth(1)).toHaveText(
            new RegExp(
                `^${expected.connections}\\s*${en.monitoringDetails.monitoringASKDialog.connections}$`,
            ),
        );
    }

    async selectAskKey(keyValue: string) {
        await this.askKey(keyValue).click();
    }

    // the connections of the selected key, by their user name / session
    async expectAskConnections(names: string[]) {
        const connections = this.askDialog().getByRole("link");
        await expect(connections).toHaveCount(names.length);
        for (const name of names) {
            await expect(
                connections.filter({ hasText: name }).first(),
            ).toBeVisible();
        }
    }

    // grants the selected key under the given tag
    async grantAskKey(tag: string) {
        await this.page
            .getByTestId("aks-grantKey-input")
            .locator("input")
            .fill(tag);
        await this.page.getByTestId("aks-grantKey-button").click();
    }

    // removes the grant of the selected key
    async removeAskGrant() {
        await this.page.getByTestId("aks-removeGrant-button").click();
    }

    // reloads the keys and their grants
    async refreshAskDialog() {
        await this.askDialog()
            .getByRole("button", {
                name: en.monitoringDetails.monitoringASKDialog.refresh,
            })
            .click();
    }

    async closeAskDialog() {
        await this.askDialog()
            .getByRole("button", {
                name: en.monitoringDetails.monitoringASKDialog.close,
            })
            .click();
        await expect(this.askDialog()).toBeHidden();
    }

    //------------monitoring not possible-------------
    async expectMonitoringDisabledWarning(text: string) {
        await expect(this.page.getByText(text, { exact: true })).toBeVisible();
        await expect(this.pageTitle).toBeHidden();
    }
}
