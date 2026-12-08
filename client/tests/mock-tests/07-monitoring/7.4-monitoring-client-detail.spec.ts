import type { Request } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };
import { CLIENT_INSTRUCTION_TYPE } from "@/models/monitoringConnection.ts";

import type { ClientAction } from "../../shared/page-models/models/monitoring/monitoring-client.model.ts";
import { expect, test } from "../fixtures/table-list-fixtures";
import {
    CLIENT_EVENTS,
    CLIENT_STATUS,
    connectionsInState,
    LOCK_MESSAGE,
    MONITORED_EXAM_ID,
    MONITORED_EXAM_WITH_SPS_ID,
    MONITORING_CLIENT_GROUPS,
    MONITORING_CONNECTIONS,
    notification,
    NOTIFICATION_FLAGS,
    RAISE_HAND_TEXT,
} from "../mocks/monitoring-mock-data.ts";

const ACTION_STATES = [
    CLIENT_STATUS.ACTIVE,
    CLIENT_STATUS.MISSING,
    CLIENT_STATUS.CLOSED,
    CLIENT_STATUS.DISABLED,
] as const;

const CLIENT_ACTIONS = ["lock", "quit", "markCancelled"] as const;

// the per-state rules of CLIENT_STATE_BEHAVIOR in MonitoringDetailsContextPanel.vue
const ALLOWED_ACTIONS: Record<
    (typeof ACTION_STATES)[number],
    Record<ClientAction, boolean>
> = {
    ACTIVE: { lock: true, quit: true, markCancelled: false },
    MISSING: { lock: false, quit: false, markCancelled: true },
    CLOSED: { lock: false, quit: false, markCancelled: true },
    DISABLED: { lock: false, quit: false, markCancelled: false },
};

const isPost = (path: RegExp) => (request: Request) =>
    request.method() === "POST" && path.test(new URL(request.url()).pathname);

const isLogSearch = (request: Request) =>
    request.url().includes("/seb-client-event/search");

// the page refreshes the connection and its notifications every 5 s
const NEXT_POLL = { timeout: 10_000 };

// newest first, like the log table
const logTexts = (type?: string) =>
    CLIENT_EVENTS.filter((e) => !type || e.type === type)
        .sort((a, b) => b.serverTime - a.serverTime)
        .map((e) => e.text);

test.describe("07 Monitoring - Client detail", () => {
    test.use({ timezoneId: "UTC" });

    test("A shows name, status, groups, SEB info and indicators", async ({
        monitoringClient,
    }) => {
        // student-3: active, in Room A, the only client with indicator values
        const client = MONITORING_CONNECTIONS[2];

        await test.step("open the active client", async () => {
            await monitoringClient.gotoClient(
                MONITORED_EXAM_ID,
                client.connectionToken,
            );
        });

        await test.step("name and status are shown", async () => {
            await monitoringClient.expectClientName(client.examUserSessionId);
            await monitoringClient.expectStatus(en.ACTIVE);
        });

        await test.step("groups and SEB info chips are shown", async () => {
            await monitoringClient.expectGroups([
                MONITORING_CLIENT_GROUPS[0].name,
            ]);
            await monitoringClient.expectSebInfo([client.sebInfo]);
        });

        await test.step("indicator values are shown", async () => {
            await monitoringClient.expectIndicator("Battery", "80%");
            await monitoringClient.expectIndicator("Wifi", "3");
        });
    });

    for (const state of ACTION_STATES) {
        test(`B enables the actions allowed for a ${state} client`, async ({
            monitoringClient,
        }) => {
            const client = connectionsInState(MONITORING_CONNECTIONS, state)[0];

            await test.step("open the client in this state", async () => {
                await monitoringClient.gotoClient(
                    MONITORED_EXAM_ID,
                    client.connectionToken,
                );
            });

            await test.step("lock, quit and mark cancelled are enabled as allowed", async () => {
                for (const action of CLIENT_ACTIONS) {
                    await monitoringClient.expectActionEnabled(
                        action,
                        ALLOWED_ACTIONS[state][action],
                    );
                }
            });
        });
    }

    test("C lock sends the instruction and shows the unlock card", async ({
        monitoringClient,
    }) => {
        const message = "Please wait for the supervisor";
        await monitoringClient.gotoClient(MONITORED_EXAM_ID, "token-3");
        const request = monitoringClient.page.waitForRequest(
            isPost(/\/instruction$/),
        );

        await test.step("lock with a message", async () => {
            await monitoringClient.lock(message);
        });

        await test.step("the request is SEB_FORCE_LOCK_SCREEN with the message", async () => {
            expect((await request).postDataJSON()).toMatchObject({
                type: CLIENT_INSTRUCTION_TYPE.SEB_FORCE_LOCK_SCREEN,
                connectionToken: "token-3",
                attributes: { message },
            });
        });

        await test.step("lock is disabled and the unlock screen card is shown", async () => {
            await monitoringClient.expectActionEnabled("lock", false);
            await monitoringClient.expectNotificationCard(message, true);
        });
    });

    test("D unlock screen confirms the lock notification", async ({
        monitoringClient,
    }) => {
        await test.step("open the client with a pending lock", async () => {
            await monitoringClient.gotoClient(MONITORED_EXAM_ID, "token-7");
            await monitoringClient.expectNotificationCard(LOCK_MESSAGE, true);
        });

        await test.step("unlock screen sends the notification confirm", async () => {
            const request = monitoringClient.page.waitForRequest(
                isPost(/\/notification\/\d+\/token-7$/),
            );
            await monitoringClient.unlockScreen();
            await request;
        });

        await test.step("the card is gone", async () => {
            await monitoringClient.expectNotificationCard(LOCK_MESSAGE, false);
        });
    });

    test("E resolve raise hand confirms the raise hand notification", async ({
        monitoringClient,
    }) => {
        await test.step("open the client with a raised hand", async () => {
            await monitoringClient.gotoClient(MONITORED_EXAM_ID, "token-8");
            await monitoringClient.expectNotificationCard(
                RAISE_HAND_TEXT,
                true,
            );
        });

        await test.step("resolve sends the notification confirm", async () => {
            const request = monitoringClient.page.waitForRequest(
                isPost(/\/notification\/\d+\/token-8$/),
            );
            await monitoringClient.resolveRaiseHand();
            await request;
        });

        await test.step("the card is gone", async () => {
            await monitoringClient.expectNotificationCard(
                RAISE_HAND_TEXT,
                false,
            );
        });
    });

    test("F quit sends the instruction and the client becomes closed", async ({
        monitoringClient,
    }) => {
        await monitoringClient.gotoClient(MONITORED_EXAM_ID, "token-3");
        const request = monitoringClient.page.waitForRequest(
            isPost(/\/instruction$/),
        );

        await test.step("quit the active client", async () => {
            await monitoringClient.quit();
        });

        await test.step("the request is SEB_QUIT", async () => {
            expect((await request).postDataJSON()).toMatchObject({
                type: CLIENT_INSTRUCTION_TYPE.SEB_QUIT,
                connectionToken: "token-3",
            });
        });

        await test.step("the status is Closed", async () => {
            await monitoringClient.expectStatus(en.CLOSED);
        });
    });

    test("G mark cancelled disables a missing client", async ({
        monitoringClient,
    }) => {
        await monitoringClient.gotoClient(MONITORED_EXAM_ID, "token-6");
        const request = monitoringClient.page.waitForRequest(
            isPost(/\/disable-connection$/),
        );

        await test.step("mark the missing client as cancelled", async () => {
            await monitoringClient.markCancelled();
        });

        await test.step("disable-connection is sent with its token", async () => {
            expect((await request).postDataJSON()).toEqual({
                connectionToken: "token-6",
            });
        });

        await test.step("the status is Canceled", async () => {
            await monitoringClient.expectStatus(en.DISABLED);
        });
    });

    test("H lists, filters, searches and pages the client logs", async ({
        monitoringClient,
    }) => {
        const page = monitoringClient.page;
        const firstRequest = page.waitForRequest(isLogSearch);
        await monitoringClient.gotoClient(MONITORED_EXAM_ID, "token-1");

        await test.step("the first page of logs is listed, newest first", async () => {
            expect(
                new URL((await firstRequest).url()).searchParams.get("sort"),
            ).toBe("-serverTime");
            await monitoringClient.expectLogRows(logTexts().slice(0, 10));
        });

        await test.step("the error tab sends type=ERROR_LOG", async () => {
            const request = page.waitForRequest(
                (r) => isLogSearch(r) && r.url().includes("type=ERROR_LOG"),
            );
            await monitoringClient.selectLogTab("error");
            await request;
            await monitoringClient.expectLogRows(logTexts("ERROR_LOG"));
        });

        await test.step("search sends the text", async () => {
            const searchText = "log entry 9";
            const request = page.waitForRequest(
                (r) =>
                    isLogSearch(r) &&
                    new URL(r.url()).searchParams.get("text") === searchText,
            );
            await monitoringClient.searchLogs(searchText);
            await request;
            await monitoringClient.expectLogRows([searchText]);
        });

        await test.step("page 2 is requested and shown", async () => {
            await monitoringClient.searchLogs("");
            await monitoringClient.selectLogTab("all");
            await monitoringClient.expectLogRows(logTexts().slice(0, 10));

            const request = page.waitForRequest(
                (r) => isLogSearch(r) && r.url().includes("page_number=2"),
            );
            await monitoringClient.goToLogPage(2);
            await request;
            await monitoringClient.expectLogRows(logTexts().slice(10));
        });
    });

    test("I with screen proctoring both tabs are shown and logs still work", async ({
        monitoringClient,
    }) => {
        await test.step("open a client of the exam with screen proctoring", async () => {
            await monitoringClient.gotoClient(
                MONITORED_EXAM_WITH_SPS_ID,
                "token-1",
            );
        });

        await test.step("screen proctoring and client logs tabs are shown", async () => {
            await monitoringClient.expectTabs([
                en.monitoringDetails.main.screenProctoring,
                en.monitoringDetails.main.clientLogs,
            ]);
        });

        await test.step("the client logs tab lists the logs", async () => {
            await monitoringClient.selectMainTab(
                en.monitoringDetails.main.clientLogs,
            );
            await monitoringClient.expectLogRows(logTexts().slice(0, 10));
        });
    });
    test("J a raised hand and a missing ping show after the next poll, also in a hidden tab", async ({
        monitoringClient,
        mockBackend,
    }) => {
        const client = MONITORING_CONNECTIONS.find(
            (c) => c.status === CLIENT_STATUS.ACTIVE && c.flags === 0,
        );
        const connection =
            client && mockBackend.connections.get(client.connectionToken);
        if (!client || !connection) {
            throw new Error(
                "the mock data needs an active client without notifications",
            );
        }
        await monitoringClient.gotoClient(
            MONITORED_EXAM_ID,
            client.connectionToken,
        );
        await monitoringClient.expectStatus(en.ACTIVE);

        await test.step("the tab goes to the background", async () => {
            await monitoringClient.hideTab();
        });

        await test.step("the client raises its hand, then its ping goes missing", async () => {
            connection.flags |=
                NOTIFICATION_FLAGS.RAISE_HAND | NOTIFICATION_FLAGS.MISSING;
            mockBackend.notifications.set(client.connectionToken, [
                notification(client.id, "RAISE_HAND", RAISE_HAND_TEXT),
            ]);
        });

        await test.step("the page shows both after the next poll", async () => {
            await expect(async () => {
                await monitoringClient.expectNotificationCard(
                    RAISE_HAND_TEXT,
                    true,
                );
                await monitoringClient.expectStatus(en.MISSING);
            }).toPass(NEXT_POLL);
        });
    });
});
