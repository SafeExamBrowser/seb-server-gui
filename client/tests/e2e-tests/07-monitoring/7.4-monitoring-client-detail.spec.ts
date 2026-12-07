import en from "@/i18n/locales/en.json" with { type: "json" };

import { loggedInstructionsFor } from "../fixtures/backend-api.ts";
import {
    MONITORING_CLIENTS_EXAM,
    MONITORING_CONNECTION_EXAM,
} from "../fixtures/exam-seed.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// The page of a single client on the seeded connections of V313_1 (its actions) and V314_1 (what it
// shows, its notifications and logs), which have no live SEB client but keep their seeded states
// (a ping indicator without thresholds). Lock and quit register an instruction no client picks up:
// the spec checks the instruction the backend registered (user activity log, through the REST API).
// Mark cancelled disables a closed connection. Confirming a raised hand or a lock screen ends that
// notification and leaves the other one pending.

const { bulkActions } = MONITORING_CLIENTS_EXAM;
const { detail, raiseHand, lockScreen } = MONITORING_CONNECTION_EXAM;

// newest first, like the log table
const newestFirst = (logs: readonly string[]) => [...logs].reverse();

// the page refreshes the connection every 5 s
const SETTLED = { timeout: 15_000 };

const instructionsFor = (
    request: Parameters<typeof loggedInstructionsFor>[0],
    connectionToken: string,
) => loggedInstructionsFor(request, bulkActions.id, [connectionToken]);

test.describe("07 Monitoring - Client detail", () => {
    test("A lock registers the lock instruction with the message", async ({
        monitoringClient,
        request,
    }) => {
        const { name, token } = bulkActions.detailLock;
        const message = "e2e-monitoring-bulk-actions-detail-lock-message";
        await monitoringClient.gotoClient(bulkActions.id, token);
        await monitoringClient.expectClientName(name);

        await test.step("no instruction for the client yet", async () => {
            expect(await instructionsFor(request, token)).toEqual([]);
        });

        await test.step("lock with a message", async () => {
            await monitoringClient.lock(message);
        });

        await test.step("the backend registered the lock", async () => {
            await expect
                .poll(() => instructionsFor(request, token))
                .toEqual([
                    {
                        type: "SEB_FORCE_LOCK_SCREEN",
                        connectionTokens: [token],
                        attributes: `{message=${message}}`,
                    },
                ]);
        });
    });

    test("B quit registers the quit instruction", async ({
        monitoringClient,
        request,
    }) => {
        const { name, token } = bulkActions.detailQuit;
        await monitoringClient.gotoClient(bulkActions.id, token);
        await monitoringClient.expectClientName(name);

        await test.step("no instruction for the client yet", async () => {
            expect(await instructionsFor(request, token)).toEqual([]);
        });

        await test.step("quit the client", async () => {
            await monitoringClient.quit();
        });

        await test.step("the backend registered the quit", async () => {
            await expect
                .poll(async () =>
                    (await instructionsFor(request, token)).map(
                        ({ type, connectionTokens }) => ({
                            type,
                            connectionTokens,
                        }),
                    ),
                )
                .toEqual([{ type: "SEB_QUIT", connectionTokens: [token] }]);
        });
    });

    test("C mark cancelled disables a closed client", async ({
        monitoringClient,
    }) => {
        const { name, token } = bulkActions.detailCancel;
        await monitoringClient.gotoClient(bulkActions.id, token);
        await monitoringClient.expectClientName(name);
        await monitoringClient.expectStatus(en.CLOSED);

        await test.step("mark the client as cancelled", async () => {
            await monitoringClient.markCancelled();
        });

        await test.step("the status is Canceled", async () => {
            await expect(async () => {
                await monitoringClient.expectStatus(en.DISABLED);
            }).toPass(SETTLED);
        });

        await test.step("and stays so after a reload", async () => {
            await monitoringClient.gotoClient(bulkActions.id, token);
            await monitoringClient.expectStatus(en.DISABLED);
        });
    });
    test("D shows the client's name, status, groups, SEB info and notifications", async ({
        monitoringClient,
    }) => {
        await monitoringClient.gotoClient(
            MONITORING_CONNECTION_EXAM.id,
            detail.token,
        );

        await test.step("name and status are shown", async () => {
            await monitoringClient.expectClientName(detail.name);
            await monitoringClient.expectStatus(en.ACTIVE);
        });

        await test.step("groups and SEB info chips are shown", async () => {
            await monitoringClient.expectGroups([detail.group]);
            await monitoringClient.expectSebInfo([...detail.sebInfo]);
        });

        await test.step("the raised hand and the lock screen are shown", async () => {
            await monitoringClient.expectNotificationCard(
                detail.raiseHand,
                true,
            );
            await monitoringClient.expectNotificationCard(
                detail.lockScreen,
                true,
            );
        });

        await test.step("quit is offered; lock waits for the pending lock screen", async () => {
            await monitoringClient.expectActionEnabled("quit", true);
            await monitoringClient.expectActionEnabled("lock", false);
            await monitoringClient.expectActionEnabled("markCancelled", false);
        });
    });

    test("E resolving the raised hand confirms it", async ({
        monitoringClient,
    }) => {
        await monitoringClient.gotoClient(
            MONITORING_CONNECTION_EXAM.id,
            raiseHand.token,
        );
        await monitoringClient.expectNotificationCard(
            raiseHand.raiseHand,
            true,
        );

        await test.step("resolve the raised hand", async () => {
            await monitoringClient.resolveRaiseHand();
        });

        await test.step("the raised hand is gone, the lock screen is still pending", async () => {
            await monitoringClient.expectNotificationCard(
                raiseHand.lockScreen,
                true,
            );
            await monitoringClient.expectNotificationCard(
                raiseHand.raiseHand,
                false,
            );
        });

        await test.step("and stays so after a reload", async () => {
            await monitoringClient.gotoClient(
                MONITORING_CONNECTION_EXAM.id,
                raiseHand.token,
            );
            await monitoringClient.expectNotificationCard(
                raiseHand.lockScreen,
                true,
            );
            await monitoringClient.expectNotificationCard(
                raiseHand.raiseHand,
                false,
            );
        });
    });

    test("F unlocking the screen confirms the lock screen", async ({
        monitoringClient,
    }) => {
        await monitoringClient.gotoClient(
            MONITORING_CONNECTION_EXAM.id,
            lockScreen.token,
        );
        await monitoringClient.expectNotificationCard(
            lockScreen.lockScreen,
            true,
        );
        await monitoringClient.expectActionEnabled("lock", false);

        await test.step("unlock the screen", async () => {
            await monitoringClient.unlockScreen();
        });

        await test.step("the lock screen is gone, the raised hand is still pending", async () => {
            await monitoringClient.expectNotificationCard(
                lockScreen.raiseHand,
                true,
            );
            await monitoringClient.expectNotificationCard(
                lockScreen.lockScreen,
                false,
            );
            await monitoringClient.expectActionEnabled("lock", true);
        });

        await test.step("and stays so after a reload", async () => {
            await monitoringClient.gotoClient(
                MONITORING_CONNECTION_EXAM.id,
                lockScreen.token,
            );
            await monitoringClient.expectNotificationCard(
                lockScreen.raiseHand,
                true,
            );
            await monitoringClient.expectNotificationCard(
                lockScreen.lockScreen,
                false,
            );
            await monitoringClient.expectActionEnabled("lock", true);
        });
    });

    test("G lists, filters, searches and pages the client logs", async ({
        monitoringClient,
    }) => {
        const logs = newestFirst(detail.logs);
        const errors = logs.filter((_, index) => index % 3 === 0);
        await monitoringClient.gotoClient(
            MONITORING_CONNECTION_EXAM.id,
            detail.token,
        );

        await test.step("the logs are listed, ten a page", async () => {
            await monitoringClient.expectLogRowCount(10);
        });

        await test.step("the error tab lists the errors, newest first", async () => {
            await monitoringClient.selectLogTab("error");
            await monitoringClient.expectLogRows(errors);
        });

        await test.step("the all tab lists the ten newest logs, the second page the rest", async () => {
            await monitoringClient.selectLogTab("all");
            await monitoringClient.expectLogRows(logs.slice(0, 10));
            await monitoringClient.goToLogPage(2);
            await monitoringClient.expectLogRows(logs.slice(10));
        });

        await test.step("a search lists the logs that contain the text", async () => {
            await monitoringClient.searchLogs("log-1");
            await monitoringClient.expectLogRows(logs.slice(0, 3));
        });
    });
});
