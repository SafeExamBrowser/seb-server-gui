import en from "@/i18n/locales/en.json" with { type: "json" };
import { ConnectionStatusEnum } from "@/models/seb-server/connectionStatusEnum.ts";
import { InstructionEnum } from "@/models/seb-server/instructionEnum.ts";
import { MonitoringBulkActionEnum } from "@/models/seb-server/monitoringEnums.ts";

import { MONITORING_CLIENTS_FILTER } from "../../shared/page-models/models/monitoring/monitoring-clients.model.ts";
import { expect, test } from "../fixtures/table-list-fixtures";
import { parseFilterHeaders } from "../mocks/monitoring-mock-backend.ts";
import {
    connectionsInState,
    MONITORED_EXAM_ID,
    MONITORING_CLIENT_GROUPS,
    MONITORING_CONNECTIONS,
    NOTIFICATION_FLAGS,
} from "../mocks/monitoring-mock-data.ts";

const ALL_CLIENTS = { "show-all": "true" };

const sessionNames = (...states: ConnectionStatusEnum[]) =>
    MONITORING_CONNECTIONS.filter((c) => states.includes(c.status)).map(
        (c) => c.examUserSessionId,
    );

const isMonitoringPost =
    (path: string) => (request: { method(): string; url(): string }) =>
        request.method() === "POST" &&
        request.url().endsWith(`/monitoring/${MONITORED_EXAM_ID}/${path}`);

test.describe("07 Monitoring - Client list", () => {
    test.use({ timezoneId: "UTC" });

    test("A shows all clients with name, groups and status", async ({
        monitoringClients,
    }) => {
        const groupName = (id: number) =>
            MONITORING_CLIENT_GROUPS.find((group) => group.id === id)?.name ??
            "";

        await test.step("open the client list with show-all", async () => {
            await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, {
                "show-all": "true",
            });
        });

        await test.step("every connection is listed by its session name", async () => {
            await monitoringClients.expectRowNames(
                MONITORING_CONNECTIONS.map((c) => c.examUserSessionId),
            );
        });

        await test.step("each row shows its groups and status label", async () => {
            for (const c of MONITORING_CONNECTIONS) {
                await monitoringClients.expectRowGroups(
                    c.examUserSessionId,
                    c.groupIds.map(groupName),
                );
                await monitoringClients.expectRowStatus(
                    c.examUserSessionId,
                    en[c.status],
                );
            }
        });
    });

    test("B a state filter in the url is sent as header and filters the rows", async ({
        monitoringClients,
    }) => {
        const connectionsRequest = monitoringClients.page.waitForRequest((r) =>
            r.url().includes(`/monitoring/connections/${MONITORED_EXAM_ID}`),
        );

        await test.step("open the client list with show-states=ACTIVE,MISSING", async () => {
            await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, {
                "show-states": "ACTIVE,MISSING",
            });
        });

        await test.step("the connections request carries the show-states header", async () => {
            const headers = (await connectionsRequest).headers();
            expect(parseFilterHeaders(headers).states).toEqual([
                "ACTIVE",
                "MISSING",
            ]);
        });

        await test.step("only active and missing clients are listed", async () => {
            await monitoringClients.expectRowNames(
                sessionNames(
                    ConnectionStatusEnum.ACTIVE,
                    ConnectionStatusEnum.MISSING,
                ),
            );
        });
    });

    test("C the filter panel updates the url and clear all resets it", async ({
        monitoringClients,
    }) => {
        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, ALL_CLIENTS);

        await test.step("toggle the Ready state filter", async () => {
            await monitoringClients.toggleFilter(
                MONITORING_CLIENTS_FILTER.states,
                ConnectionStatusEnum.READY,
            );
        });

        await test.step("url and rows follow the filter", async () => {
            await monitoringClients.expectQuery(MONITORED_EXAM_ID, {
                "show-states": "READY",
            });
            await monitoringClients.expectRowNames(
                sessionNames(ConnectionStatusEnum.READY),
            );
        });

        await test.step("clear all sets show-all=true and lists every client", async () => {
            await monitoringClients.clearAllFilters();
            await monitoringClients.expectQuery(MONITORED_EXAM_ID, ALL_CLIENTS);
            await monitoringClients.expectRowNames(
                MONITORING_CONNECTIONS.map((c) => c.examUserSessionId),
            );
        });
    });

    test("D search filters the loaded rows", async ({ monitoringClients }) => {
        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, ALL_CLIENTS);

        await test.step("search for a session name", async () => {
            await monitoringClients.search("student-3");
        });

        await test.step("only the matching row is listed", async () => {
            await monitoringClients.expectRowNames(["student-3"]);
        });
    });

    test("E confirm is disabled until a row is selected", async ({
        monitoringClients,
    }) => {
        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, ALL_CLIENTS);

        await test.step("arm Lock", async () => {
            await monitoringClients.armAction(MonitoringBulkActionEnum.LOCK);
        });

        await test.step("confirm is disabled until a row is selected", async () => {
            await monitoringClients.expectConfirmActionEnabled(false);
            await monitoringClients.selectRow("student-2");
            await monitoringClients.expectConfirmActionEnabled(true);
        });
    });

    test("F bulk lock sends the lock instruction with the message", async ({
        monitoringClients,
    }) => {
        const message = "Please wait for the supervisor";
        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, ALL_CLIENTS);

        await test.step("arm Lock, select three clients and enter a message", async () => {
            await monitoringClients.armAction(MonitoringBulkActionEnum.LOCK);
            await monitoringClients.selectRow("student-2");
            await monitoringClients.selectRow("student-3");
            await monitoringClients.selectRow("student-8");
            await monitoringClients.setLockMessage(message);
        });

        await test.step("confirm sends SEB_FORCE_LOCK_SCREEN with all three tokens and the message", async () => {
            const request = monitoringClients.page.waitForRequest(
                isMonitoringPost("instruction"),
            );
            await monitoringClients.confirmAction();
            expect((await request).postDataJSON()).toMatchObject({
                type: InstructionEnum.SEB_FORCE_LOCK_SCREEN,
                connectionToken: "token-2,token-3,token-8",
                attributes: { message },
            });
        });

        await test.step("the lock icon is shown on all three rows", async () => {
            await monitoringClients.expectLockPendingIcon("student-2", true);
            await monitoringClients.expectLockPendingIcon("student-3", true);
            await monitoringClients.expectLockPendingIcon("student-8", true);
        });
    });

    test("G bulk quit sends the quit instruction", async ({
        monitoringClients,
    }) => {
        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, ALL_CLIENTS);

        await test.step("arm Quit and select three clients", async () => {
            await monitoringClients.armAction(MonitoringBulkActionEnum.QUIT);
            await monitoringClients.selectRow("student-1");
            await monitoringClients.selectRow("student-2");
            await monitoringClients.selectRow("student-3");
        });

        await test.step("confirm sends SEB_QUIT with their tokens", async () => {
            const request = monitoringClients.page.waitForRequest(
                isMonitoringPost("instruction"),
            );
            await monitoringClients.confirmAction();
            expect((await request).postDataJSON()).toMatchObject({
                type: InstructionEnum.SEB_QUIT,
                connectionToken: "token-1,token-2,token-3",
            });
        });

        await test.step("the clients are shown as Closed", async () => {
            for (const name of ["student-1", "student-2", "student-3"]) {
                await monitoringClients.expectRowStatus(name, en.CLOSED);
            }
        });
    });

    test("H bulk unlock unlocks the clients with a pending lock", async ({
        monitoringClients,
    }) => {
        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, ALL_CLIENTS);
        const lockedClients = ["student-7", "student-9", "student-10"];
        for (const name of lockedClients) {
            await monitoringClients.expectLockPendingIcon(name, true);
        }

        await test.step("arm Unlock and select the three locked clients", async () => {
            await monitoringClients.armAction(MonitoringBulkActionEnum.UNLOCK);
            for (const name of lockedClients) {
                await monitoringClients.selectRow(name);
            }
        });

        await test.step("confirm sends unlock-screens with their tokens", async () => {
            const request = monitoringClients.page.waitForRequest(
                isMonitoringPost("notification/unlock-screens"),
            );
            await monitoringClients.confirmAction();
            expect((await request).postDataJSON()).toEqual({
                connectionToken: "token-7,token-9,token-10",
            });
        });

        await test.step("the lock icons are gone", async () => {
            for (const name of lockedClients) {
                await monitoringClients.expectLockPendingIcon(name, false);
            }
        });
    });

    test("I bulk cancel marks missing and closed clients as canceled", async ({
        monitoringClients,
    }) => {
        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, ALL_CLIENTS);

        await test.step("arm Cancel and select the missing and the two closed clients", async () => {
            await monitoringClients.armAction(MonitoringBulkActionEnum.CANCEL);
            await monitoringClients.selectRow("student-4");
            await monitoringClients.selectRow("student-6");
            await monitoringClients.selectRow("student-11");
        });

        await test.step("confirm sends disable-connection with all three tokens", async () => {
            const request = monitoringClients.page.waitForRequest(
                isMonitoringPost("disable-connection"),
            );
            await monitoringClients.confirmAction();
            expect((await request).postDataJSON()).toEqual({
                connectionToken: "token-4,token-6,token-11",
            });
        });

        await test.step("all three clients are shown as Canceled", async () => {
            for (const name of ["student-4", "student-6", "student-11"]) {
                await monitoringClients.expectRowStatus(name, en.DISABLED);
            }
        });
    });

    test("J the chevron opens the client and back keeps the filters", async ({
        monitoringClients,
        monitoringClient,
    }) => {
        const activeQuery = { "show-states": "ACTIVE" };
        const activeNames = connectionsInState(
            MONITORING_CONNECTIONS,
            ConnectionStatusEnum.ACTIVE,
        ).map((c) => c.examUserSessionId);

        await test.step("open the client list with a state filter", async () => {
            await monitoringClients.gotoWithQuery(
                MONITORED_EXAM_ID,
                activeQuery,
            );
            await monitoringClients.expectRowNames(activeNames);
        });

        await test.step("open a client by its chevron", async () => {
            await monitoringClients.openClient("student-3");
            await expect(monitoringClients.page).toHaveURL(
                new RegExp(`/monitoring/${MONITORED_EXAM_ID}/client/token-3$`),
            );
        });

        await test.step("back to client list restores the filter", async () => {
            await monitoringClient.backToClientList();
            await monitoringClients.expectQuery(MONITORED_EXAM_ID, activeQuery);
            await monitoringClients.expectRowNames(activeNames);
        });
    });

    test("K a group chip opens the values of the group", async ({
        monitoringClients,
    }) => {
        const roomA = MONITORING_CLIENT_GROUPS[0];
        const [ipRangeStart, ipRangeEnd] = roomA.typeValue.split(" - ");
        const member = MONITORING_CONNECTIONS.find((c) =>
            c.groupIds.includes(roomA.id),
        );
        if (!member) {
            throw new Error("the mock data needs a client in Room A");
        }
        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, ALL_CLIENTS);

        await test.step("open the group of a client", async () => {
            await monitoringClients.openGroupDialog(
                member.examUserSessionId,
                roomA.name,
            );
        });

        await test.step("the dialog shows its name and IP range", async () => {
            await monitoringClients.expectGroupDialogValues({
                name: roomA.name,
                ipRangeStart,
                ipRangeEnd,
            });
        });
    });

    test("L a raised hand shows after the next poll, also in a hidden tab", async ({
        monitoringClients,
        mockBackend,
    }) => {
        const client = MONITORING_CONNECTIONS.find(
            (c) => c.status === ConnectionStatusEnum.ACTIVE && c.flags === 0,
        );
        const connection =
            client && mockBackend.connections.get(client.connectionToken);
        if (!client || !connection) {
            throw new Error(
                "the mock data needs an active client without notifications",
            );
        }
        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, ALL_CLIENTS);
        await monitoringClients.expectRaiseHandIcon(
            client.examUserSessionId,
            false,
        );

        await test.step("the tab goes to the background", async () => {
            await monitoringClients.hideTab();
        });

        await test.step("the client raises its hand", async () => {
            connection.flags |= NOTIFICATION_FLAGS.RAISE_HAND;
        });

        await test.step("the table shows it after the next poll (every 2 s)", async () => {
            await monitoringClients.expectRaiseHandIcon(
                client.examUserSessionId,
                true,
            );
        });
    });

    test("M sorting by name or connection info orders the rows", async ({
        monitoringClients,
    }) => {
        const byName = MONITORING_CONNECTIONS.map(
            (c) => c.examUserSessionId,
        ).sort((a, b) => a.localeCompare(b, "en"));
        // the sort is stable: clients with the same connection info keep their order
        const byConnectionInfo = [...MONITORING_CONNECTIONS]
            .sort((a, b) => a.sebInfo.localeCompare(b.sebInfo, "en"))
            .map((c) => c.examUserSessionId);
        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, ALL_CLIENTS);

        await test.step("a click on the name header sorts ascending", async () => {
            await monitoringClients.sortBy(
                en.monitoringClients.main.tableHeaderNameSession,
            );
            await monitoringClients.expectRowOrder(byName);
        });

        await test.step("a second click sorts descending", async () => {
            await monitoringClients.sortBy(
                en.monitoringClients.main.tableHeaderNameSession,
            );
            await monitoringClients.expectRowOrder([...byName].reverse());
        });

        await test.step("a click on the connection info header sorts by it", async () => {
            await monitoringClients.sortBy(
                en.monitoringClients.main.tableHeaderConnectionInfo,
            );
            await monitoringClients.expectRowOrder(byConnectionInfo);
        });
    });
});
