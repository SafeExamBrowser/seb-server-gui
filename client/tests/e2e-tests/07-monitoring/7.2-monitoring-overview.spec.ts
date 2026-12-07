import en from "@/i18n/locales/en.json" with { type: "json" };

import { loggedQuitInstructionTokens } from "../fixtures/backend-api.ts";
import {
    MONITORING_OVERVIEW_EXAM,
    SEEDED_EXAM,
} from "../fixtures/exam-seed.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// The seeded SEB client connections never ping (no live SEB client), so the spec asserts only what the
// backend shows stably:
// - the states settle within seconds: the connecting and connected clients go MISSING and stay so,
//   closed and disabled ones keep their state (the assertions retry across the 5 s polls);
// - the indicators have no values, so they count nothing;
// - quit all can't close a seeded client, which would have to pick up the SEB_QUIT instruction: the
//   spec checks the instruction the backend registered (user activity log, through the REST API).

const { overview, quitAll, appSignatureKeys } = MONITORING_OVERVIEW_EXAM;

// a state settles at most one poll after the backend marked it
const SETTLED = { timeout: 15_000 };

const STATES = [
    "CONNECTION_REQUESTED",
    "READY",
    "ACTIVE",
    "CLOSED",
    "DISABLED",
    "MISSING",
] as const;

test.describe("07 Monitoring - Overview", () => {
    test("A shows the counts per client state, the indicators and the groups", async ({
        monitoringOverview,
    }) => {
        await monitoringOverview.goto(overview.id);
        await monitoringOverview.expectTitle(overview.name);

        await test.step("the header shows the total", async () => {
            await monitoringOverview.expectConnectionsTotal(6);
        });

        await test.step("every state row shows its settled count", async () => {
            await expect(async () => {
                for (const state of STATES) {
                    await monitoringOverview.expectStateCount(
                        en[state],
                        overview.states[state],
                    );
                }
            }).toPass(SETTLED);
        });

        await test.step("the indicators count no incidents", async () => {
            await monitoringOverview.expectIndicatorCount(en.BATTERY_STATUS, 0);
            await monitoringOverview.expectIndicatorCount(en.WLAN_STATUS, 0);
        });

        await test.step("the group tile shows its active clients", async () => {
            await monitoringOverview.expectGroupClients(
                overview.group.name,
                overview.group.activeClients,
            );
        });

        await test.step("the app signature keys are counted", async () => {
            await monitoringOverview.expectAskKeyCount(
                overview.appSignatureKeys,
            );
        });
    });

    test("B clicking a state opens the client list filtered by that state", async ({
        monitoringOverview,
        monitoringClients,
    }) => {
        await monitoringOverview.goto(overview.id);

        await test.step("click the Missing state", async () => {
            await monitoringOverview.clickState(en.MISSING);
        });

        await test.step("url has show-states=MISSING", async () => {
            await monitoringClients.expectQuery(overview.id, {
                "show-states": "MISSING",
            });
        });

        await test.step("only the missing clients are listed", async () => {
            await expect(async () => {
                await monitoringClients.expectRowNames([...overview.missing]);
            }).toPass(SETTLED);
        });
    });

    test("C quit all registers the quit instruction for the connected clients", async ({
        monitoringOverview,
        request,
    }) => {
        await monitoringOverview.goto(quitAll.id);

        await test.step("no quit instruction yet", async () => {
            expect(
                await loggedQuitInstructionTokens(request, quitAll.id),
            ).toEqual([]);
        });

        await test.step("confirm quit all with YES", async () => {
            const dialog = await monitoringOverview.openQuitAllDialog();
            await monitoringOverview.confirmQuitAll("YES");
            await expect(dialog).toBeHidden();
        });

        await test.step("the backend registered SEB_QUIT for both clients", async () => {
            await expect
                .poll(async () =>
                    (
                        await loggedQuitInstructionTokens(request, quitAll.id)
                    ).sort(),
                )
                .toEqual([...quitAll.connectionTokens]);
        });
    });

    test("D granting an app signature key persists the grant", async ({
        monitoringOverview,
    }) => {
        const { keyValue, connections } = appSignatureKeys.notGranted;
        await monitoringOverview.goto(appSignatureKeys.id);

        await test.step("the key isn't granted, and lists its connections", async () => {
            await monitoringOverview.openAskDialog();
            await monitoringOverview.expectAskKey(keyValue, {
                granted: false,
                connections: connections.length,
            });
            await monitoringOverview.selectAskKey(keyValue);
            await monitoringOverview.expectAskConnections([...connections]);
        });

        await test.step("grant it under a tag", async () => {
            await monitoringOverview.grantAskKey("e2e-monitoring-ask-new-tag");
            await expect(async () => {
                await monitoringOverview.refreshAskDialog();
                await monitoringOverview.expectAskKey(keyValue, {
                    granted: true,
                    connections: connections.length,
                });
            }).toPass();
        });

        await test.step("after a reload the key is still granted", async () => {
            await monitoringOverview.page.reload();
            await monitoringOverview.openAskDialog();
            await monitoringOverview.expectAskKey(keyValue, {
                granted: true,
                connections: connections.length,
            });
        });
    });

    test("E removing the grant of an app signature key persists", async ({
        monitoringOverview,
    }) => {
        const { keyValue, connections } = appSignatureKeys.granted;
        await monitoringOverview.goto(appSignatureKeys.id);

        await test.step("the key is granted", async () => {
            await monitoringOverview.openAskDialog();
            await monitoringOverview.expectAskKey(keyValue, {
                granted: true,
                connections: connections.length,
            });
        });

        await test.step("remove its grant", async () => {
            await monitoringOverview.selectAskKey(keyValue);
            await monitoringOverview.removeAskGrant();
            await expect(async () => {
                await monitoringOverview.refreshAskDialog();
                await monitoringOverview.expectAskKey(keyValue, {
                    granted: false,
                    connections: connections.length,
                });
            }).toPass();
        });

        await test.step("after a reload the key is still not granted", async () => {
            await monitoringOverview.page.reload();
            await monitoringOverview.openAskDialog();
            await monitoringOverview.expectAskKey(keyValue, {
                granted: false,
                connections: connections.length,
            });
        });
    });

    test("F shows the not-running warning for an exam that is not running", async ({
        monitoringOverview,
    }) => {
        await monitoringOverview.page.goto(
            monitoringOverview.url(SEEDED_EXAM.finishedByod),
        );
        await monitoringOverview.expectMonitoringDisabledWarning(
            en.monitoringOverview.warning.notRunning,
        );
    });
});
