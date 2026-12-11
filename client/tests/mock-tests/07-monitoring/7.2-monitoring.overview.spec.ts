import en from "@/i18n/locales/en.json" with { type: "json" };

import { expect, test } from "../fixtures/table-list-fixtures";
import { getOnly, json } from "../mocks/mock-backend.ts";
import { requestParam } from "../mocks/monitoring-mock-backend.ts";
import {
    ASK_KEY_GRANTED,
    ASK_KEY_NOT_GRANTED,
    buildMonitoringOverview,
    CLIENT_STATUS,
    connectionsInState,
    MONITORED_EXAM_ID,
    MONITORING_CLIENT_GROUPS,
    MONITORING_CONNECTIONS,
    MONITORING_INDICATORS,
    NOT_RUNNING_EXAM_ID,
    NOTIFICATION_FLAGS,
} from "../mocks/monitoring-mock-data.ts";

const roomA = MONITORING_CLIENT_GROUPS[0];

test.describe("07 Monitoring - Overview", () => {
    test.use({ timezoneId: "UTC" });

    test("A shows the total and the count per client state", async ({
        monitoringOverview,
    }) => {
        const overview = buildMonitoringOverview(MONITORING_CONNECTIONS);

        await test.step("open the overview of the monitored exam", async () => {
            await monitoringOverview.goto(MONITORED_EXAM_ID);
        });

        await test.step("total in the header matches buildMonitoringOverview", async () => {
            await monitoringOverview.expectConnectionsTotal(
                overview.clientStates.total,
            );
        });

        await test.step("every state row shows its count", async () => {
            const states = [
                CLIENT_STATUS.CONNECTION_REQUESTED,
                CLIENT_STATUS.READY,
                CLIENT_STATUS.ACTIVE,
                CLIENT_STATUS.CLOSED,
                CLIENT_STATUS.DISABLED,
                CLIENT_STATUS.MISSING,
            ] as const;
            for (const state of states) {
                await monitoringOverview.expectStateCount(
                    en[state],
                    overview.clientStates[state] ?? 0,
                );
            }
        });
    });

    test("B clicking a state opens the client list filtered by that state", async ({
        monitoringOverview,
        monitoringClients,
    }) => {
        await monitoringOverview.goto(MONITORED_EXAM_ID);

        await test.step("click the Active state", async () => {
            await monitoringOverview.clickState(en.ACTIVE);
        });

        await test.step("url has show-states=ACTIVE", async () => {
            await monitoringClients.expectQuery(MONITORED_EXAM_ID, {
                "show-states": "ACTIVE",
            });
        });

        await test.step("only the active clients are listed", async () => {
            await monitoringClients.expectRowNames(
                connectionsInState(
                    MONITORING_CONNECTIONS,
                    CLIENT_STATUS.ACTIVE,
                ).map((c) => c.examUserSessionId),
            );
        });
    });

    test("C clicking a notification opens the client list filtered by it", async ({
        monitoringOverview,
        monitoringClients,
    }) => {
        await monitoringOverview.goto(MONITORED_EXAM_ID);

        await test.step("click Raise hand", async () => {
            await monitoringOverview.clickNotification(en.RAISE_HAND);
        });

        await test.step("url has show-notifications=RAISE_HAND", async () => {
            await monitoringClients.expectQuery(MONITORED_EXAM_ID, {
                "show-notifications": "RAISE_HAND",
            });
        });

        await test.step("only the client with the raised hand is listed", async () => {
            await monitoringClients.expectRowNames(
                MONITORING_CONNECTIONS.filter(
                    (c) => c.flags & NOTIFICATION_FLAGS.RAISE_HAND,
                ).map((c) => c.examUserSessionId),
            );
        });
    });

    test("D the list button of a group opens the clients of that group", async ({
        monitoringOverview,
        monitoringClients,
    }) => {
        await monitoringOverview.goto(MONITORED_EXAM_ID);

        await test.step("group tile shows its active clients", async () => {
            await monitoringOverview.expectGroupClients(roomA.name, 2);
        });

        await test.step("click the list button of the group", async () => {
            await monitoringOverview.clickGroupList(roomA.name);
        });

        await test.step("url has show-client-groups=<id>&show-states=ACTIVE,MISSING", async () => {
            await monitoringClients.expectQuery(MONITORED_EXAM_ID, {
                "show-client-groups": String(roomA.id),
                "show-states": "ACTIVE,MISSING",
            });
        });
    });

    test("E quit all needs the typed confirmation and quits the clients", async ({
        monitoringOverview,
    }) => {
        const page = monitoringOverview.page;

        // counts every quit-all request the page sends, so the test can prove
        // that the click without YES sent none (checked once the YES request is through)
        const isQuitAll = (url: string) =>
            new RegExp(`/monitoring/${MONITORED_EXAM_ID}/quitAll$`).test(url);
        let quitAllRequests = 0;
        page.on("request", (request) => {
            if (isQuitAll(request.url())) {
                quitAllRequests++;
            }
        });

        await monitoringOverview.goto(MONITORED_EXAM_ID);

        const dialog = await test.step("open the quit all dialog", () =>
            monitoringOverview.openQuitAllDialog());

        await test.step("quit without YES keeps the dialog open", async () => {
            await monitoringOverview.confirmQuitAll("yes");
            await expect(dialog).toBeVisible();
        });

        await test.step("confirming sends POST quitAll, and only this once", async () => {
            const request = page.waitForRequest(
                (r) => r.method() === "POST" && isQuitAll(r.url()),
            );
            await monitoringOverview.confirmQuitAll("YES");
            await request;
            await expect(dialog).toBeHidden();
            expect(quitAllRequests).toBe(1);
        });

        await test.step("the state counts update after the next poll", async () => {
            // the overview polls every 5s
            await expect(async () => {
                await monitoringOverview.expectStateCount(en.ACTIVE, 0);
                await monitoringOverview.expectStateCount(en.CLOSED, 6);
            }).toPass({ timeout: 10_000 });
        });
    });

    test("F shows the not-running warning for an exam that is not running", async ({
        monitoringOverview,
    }) => {
        await test.step("open the overview of the finished exam", async () => {
            await monitoringOverview.page.goto(
                monitoringOverview.url(NOT_RUNNING_EXAM_ID),
            );
        });

        await test.step("the warning is shown instead of the overview", async () => {
            await monitoringOverview.expectMonitoringDisabledWarning(
                en.monitoringOverview.warning.notRunning,
            );
        });
    });
    test("G the app signature key dialog lists the keys and their connections", async ({
        monitoringOverview,
    }) => {
        await monitoringOverview.goto(MONITORED_EXAM_ID);

        await test.step("the overview counts the keys", async () => {
            await monitoringOverview.expectAskKeyCount(2);
        });

        await test.step("the dialog shows each key with its grant and connections", async () => {
            await monitoringOverview.openAskDialog();
            await monitoringOverview.expectAskKey(ASK_KEY_NOT_GRANTED, {
                granted: false,
                connections: 2,
            });
            await monitoringOverview.expectAskKey(ASK_KEY_GRANTED, {
                granted: true,
                connections: 1,
            });
        });

        await test.step("selecting a key lists its connections", async () => {
            await monitoringOverview.selectAskKey(ASK_KEY_NOT_GRANTED);
            await monitoringOverview.expectAskConnections([
                "student-1",
                "student-2",
            ]);
        });
    });

    test("H granting a key sends its tag and shows the key granted", async ({
        monitoringOverview,
    }) => {
        const page = monitoringOverview.page;
        await monitoringOverview.goto(MONITORED_EXAM_ID);
        await monitoringOverview.openAskDialog();
        await monitoringOverview.selectAskKey(ASK_KEY_NOT_GRANTED);

        await test.step("grant sends POST grant/<first connection> with the tag", async () => {
            const request = page.waitForRequest(
                (r) =>
                    r.method() === "POST" &&
                    new RegExp(
                        `/exam/${MONITORED_EXAM_ID}/grant/1(?:$|\\?)`,
                    ).test(r.url()),
            );
            await monitoringOverview.grantAskKey("Room B laptops");
            expect(requestParam(await request, "tag")).toBe("Room B laptops");
        });

        await test.step("the key shows granted", async () => {
            await monitoringOverview.expectAskKey(ASK_KEY_NOT_GRANTED, {
                granted: true,
                connections: 2,
            });
        });
    });

    test("I removing a grant sends DELETE and shows the key not granted", async ({
        monitoringOverview,
    }) => {
        const page = monitoringOverview.page;
        await monitoringOverview.goto(MONITORED_EXAM_ID);
        await monitoringOverview.openAskDialog();
        await monitoringOverview.selectAskKey(ASK_KEY_GRANTED);

        await test.step("remove sends DELETE grant/<grant id>", async () => {
            const request = page.waitForRequest(
                (r) =>
                    r.method() === "DELETE" &&
                    new RegExp(
                        `/exam/${MONITORED_EXAM_ID}/grant/1(?:$|\\?)`,
                    ).test(r.url()),
            );
            await monitoringOverview.removeAskGrant();
            await request;
        });

        await test.step("the key shows not granted", async () => {
            await monitoringOverview.expectAskKey(ASK_KEY_GRANTED, {
                granted: false,
                connections: 1,
            });
        });
    });

    test("J the indicators count their incidents and warnings and open the client list", async ({
        page,
        monitoringOverview,
        monitoringClients,
    }) => {
        await page.route(
            /\/api\/admin-api\/v1\/monitoring\/overview\/\d+(?:$|\?)/,
            getOnly((route) =>
                json(route, {
                    ...buildMonitoringOverview(MONITORING_CONNECTIONS),
                    indicators: {
                        BATTERY_STATUS: { incident: 2, warning: 1 },
                        WLAN_STATUS: { incident: 4 },
                    },
                }),
            ),
        );
        await monitoringOverview.goto(MONITORED_EXAM_ID);

        await test.step("each indicator shows its incidents plus its warnings", async () => {
            await monitoringOverview.expectIndicatorCount(en.BATTERY_STATUS, 3);
            await monitoringOverview.expectIndicatorCount(en.WLAN_STATUS, 4);
        });

        await test.step("clicking an indicator opens the client list filtered by it", async () => {
            await monitoringOverview.clickIndicator(en.BATTERY_STATUS);
            await monitoringClients.expectQuery(MONITORED_EXAM_ID, {
                "show-indicators": "BATTERY_STATUS",
            });
        });
    });

    test("K an indicator shows the color of its highest warning or incident, else its default color", async ({
        page,
        monitoringOverview,
    }) => {
        await page.route(
            /\/api\/admin-api\/v1\/indicator(?:$|\?)/,
            getOnly((route) =>
                json(route, {
                    number_of_pages: 1,
                    page_number: 1,
                    page_size: MONITORING_INDICATORS.length,
                    content: MONITORING_INDICATORS.map((indicator) => ({
                        ...indicator,
                        color:
                            indicator.type === "BATTERY_STATUS"
                                ? "4caf50"
                                : "2196f3",
                    })),
                }),
            ),
        );
        await page.route(
            /\/api\/admin-api\/v1\/monitoring\/overview\/\d+(?:$|\?)/,
            getOnly((route) =>
                json(route, {
                    ...buildMonitoringOverview(MONITORING_CONNECTIONS),
                    indicators: {
                        BATTERY_STATUS: {
                            color: "ff9800",
                            incident: 0,
                            warning: 1,
                        },
                        WLAN_STATUS: { incident: 0, warning: 0 },
                    },
                }),
            ),
        );
        await monitoringOverview.goto(MONITORED_EXAM_ID);

        await test.step("a reached threshold shows its color", async () => {
            await monitoringOverview.expectIndicatorColor(
                en.BATTERY_STATUS,
                "rgb(255, 152, 0)",
            );
        });

        await test.step("nothing indicated shows the indicator's default color", async () => {
            await monitoringOverview.expectIndicatorColor(
                en.WLAN_STATUS,
                "rgb(33, 150, 243)",
            );
        });
    });
});
