import en from "@/i18n/locales/en.json" with { type: "json" };
import { MonitoringBulkActionEnum } from "@/pages/(app)/monitoring/[examId]/client/types.ts";

import { MONITORING_CLIENTS_FILTER } from "../../shared/page-models/models/monitoring/monitoring-clients.model.ts";
import {
    loggedInstructions,
    loggedInstructionsFor,
} from "../fixtures/backend-api.ts";
import {
    MONITORING_CLIENTS_EXAM,
    MONITORING_OVERVIEW_EXAM,
} from "../fixtures/exam-seed.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// The seeded SEB client connections have no live SEB client (V313_1). Their exams have a ping
// indicator without thresholds, so they keep the states they are seeded with, and the spec asserts
// what the backend shows stably:
// - lock and quit register an instruction no client picks up: the spec checks the instruction the
//   backend registered (user activity log, through the REST API);
// - unlock ends the seeded lock screen notifications and cancel disables the closed connections,
//   which the table shows after its next poll (the assertions retry across the 2 s polls).

const { clients, bulkActions } = MONITORING_CLIENTS_EXAM;
const { overview } = MONITORING_OVERVIEW_EXAM;

// a change shows up at most one poll after the backend made it; pending notifications are cached
// for 5 s in the backend
const SETTLED = { timeout: 15_000 };

const ALL_CLIENTS = { "show-all": "true" };

const names = (connections: readonly { name: string }[]) =>
    connections.map((connection) => connection.name);
const tokens = (connections: readonly { token: string }[]) =>
    connections.map((connection) => connection.token).sort();

test.describe("07 Monitoring - Client list", () => {
    test("A lists every client with its group, state and raised hand", async ({
        monitoringClients,
    }) => {
        const { connections, group } = clients;
        await monitoringClients.gotoWithQuery(clients.id, ALL_CLIENTS);
        await monitoringClients.expectTitle(clients.name);

        await test.step("every connection is listed by its session name", async () => {
            await monitoringClients.expectRowNames(
                names(Object.values(connections)),
            );
        });

        await test.step("each row shows its state", async () => {
            const states = [
                [connections.requested, en.CONNECTION_REQUESTED],
                [connections.ready, en.READY],
                [connections.active1, en.ACTIVE],
                [connections.active2, en.ACTIVE],
                [connections.closed, en.CLOSED],
                [connections.disabled, en.DISABLED],
            ] as const;
            for (const [connection, label] of states) {
                await monitoringClients.expectRowStatus(connection.name, label);
            }
        });

        await test.step("the clients in the IP range show the group", async () => {
            for (const connection of [
                connections.requested,
                connections.ready,
                connections.active1,
            ]) {
                await monitoringClients.expectRowGroups(connection.name, [
                    group.name,
                ]);
            }
            await monitoringClients.expectRowGroups(
                connections.active2.name,
                [],
            );
        });

        await test.step("the raised hand is shown", async () => {
            await monitoringClients.expectRaiseHandIcon(
                connections.active2.name,
                true,
            );
            await monitoringClients.expectRaiseHandIcon(
                connections.active1.name,
                false,
            );
        });
    });

    test("B a state filter in the url lists the clients in that state", async ({
        monitoringClients,
    }) => {
        await monitoringClients.gotoWithQuery(clients.id, {
            "show-states": "ACTIVE",
        });

        await monitoringClients.expectRowNames([
            clients.connections.active1.name,
            clients.connections.active2.name,
        ]);
    });

    test("C the filter panel filters by group and by notification", async ({
        monitoringClients,
    }) => {
        const { connections, group } = clients;
        await monitoringClients.gotoWithQuery(clients.id, ALL_CLIENTS);

        await test.step("the group filter lists the clients of the group", async () => {
            await monitoringClients.toggleFilter(
                MONITORING_CLIENTS_FILTER.groups,
                String(group.id),
            );
            await monitoringClients.expectQuery(clients.id, {
                "show-client-groups": String(group.id),
            });
            await monitoringClients.expectRowNames(
                names([
                    connections.requested,
                    connections.ready,
                    connections.active1,
                ]),
            );
        });

        await test.step("clear all lists every client", async () => {
            await monitoringClients.clearAllFilters();
            await monitoringClients.expectQuery(clients.id, ALL_CLIENTS);
            await monitoringClients.expectRowNames(
                names(Object.values(connections)),
            );
        });

        await test.step("the raise hand filter lists the client with a raised hand", async () => {
            await monitoringClients.toggleFilter(
                MONITORING_CLIENTS_FILTER.notifications,
                "RAISE_HAND",
            );
            await monitoringClients.expectQuery(clients.id, {
                "show-notifications": "RAISE_HAND",
            });
            await monitoringClients.expectRowNames([connections.active2.name]);
        });
    });

    test("D search lists the matching clients", async ({
        monitoringClients,
    }) => {
        await monitoringClients.gotoWithQuery(clients.id, ALL_CLIENTS);

        await monitoringClients.search("active");

        await monitoringClients.expectRowNames([
            clients.connections.active1.name,
            clients.connections.active2.name,
        ]);
    });

    test("E clients without pings are shown as missing", async ({
        monitoringClients,
    }) => {
        await monitoringClients.gotoWithQuery(overview.id, {
            "show-states": "MISSING",
        });

        await expect(async () => {
            await monitoringClients.expectRowNames([...overview.missing]);
            for (const name of overview.missing) {
                await monitoringClients.expectRowStatus(name, en.MISSING);
            }
        }).toPass(SETTLED);
    });
});

test.describe("07 Monitoring - Client list bulk actions", () => {
    test("F bulk lock registers the lock instruction with the message", async ({
        monitoringClients,
        request,
    }) => {
        const message = "e2e-monitoring-bulk-actions-lock-message";
        const lockTokens = tokens(bulkActions.lock);
        await monitoringClients.gotoWithQuery(bulkActions.id, ALL_CLIENTS);

        await test.step("no instruction for the clients yet", async () => {
            expect(
                await loggedInstructionsFor(
                    request,
                    bulkActions.id,
                    lockTokens,
                ),
            ).toEqual([]);
        });

        await test.step("lock two clients with a message", async () => {
            await monitoringClients.armAction(MonitoringBulkActionEnum.LOCK);
            for (const name of names(bulkActions.lock)) {
                await monitoringClients.selectRow(name);
            }
            await monitoringClients.setLockMessage(message);
            await monitoringClients.confirmAction();
        });

        await test.step("the backend registered the lock for both clients", async () => {
            await expect
                .poll(async () =>
                    (
                        await loggedInstructionsFor(
                            request,
                            bulkActions.id,
                            lockTokens,
                        )
                    ).map((instruction) => ({
                        type: instruction.type,
                        connectionTokens: instruction.connectionTokens.sort(),
                        attributes: instruction.attributes,
                    })),
                )
                .toEqual([
                    {
                        type: "SEB_FORCE_LOCK_SCREEN",
                        connectionTokens: lockTokens,
                        attributes: `{message=${message}}`,
                    },
                ]);
        });
    });

    test("G bulk quit registers the quit instruction", async ({
        monitoringClients,
        request,
    }) => {
        const quitTokens = tokens(bulkActions.quit);
        await monitoringClients.gotoWithQuery(bulkActions.id, ALL_CLIENTS);

        await test.step("no instruction for the clients yet", async () => {
            expect(
                await loggedInstructionsFor(
                    request,
                    bulkActions.id,
                    quitTokens,
                ),
            ).toEqual([]);
        });

        await test.step("quit an active and a ready client", async () => {
            await monitoringClients.armAction(MonitoringBulkActionEnum.QUIT);
            for (const name of names(bulkActions.quit)) {
                await monitoringClients.selectRow(name);
            }
            await monitoringClients.confirmAction();
        });

        await test.step("the backend registered the quit for both clients", async () => {
            await expect
                .poll(async () =>
                    (
                        await loggedInstructionsFor(
                            request,
                            bulkActions.id,
                            quitTokens,
                        )
                    ).map((instruction) => ({
                        type: instruction.type,
                        connectionTokens: instruction.connectionTokens.sort(),
                    })),
                )
                .toEqual([{ type: "SEB_QUIT", connectionTokens: quitTokens }]);
        });
    });

    test("H bulk unlock ends the pending lock screens", async ({
        monitoringClients,
    }) => {
        const lockedClients = names(bulkActions.unlock);
        await monitoringClients.gotoWithQuery(bulkActions.id, ALL_CLIENTS);
        for (const name of lockedClients) {
            await monitoringClients.expectLockPendingIcon(name, true);
        }

        await test.step("unlock both clients", async () => {
            await monitoringClients.armAction(MonitoringBulkActionEnum.UNLOCK);
            for (const name of lockedClients) {
                await monitoringClients.selectRow(name);
            }
            await monitoringClients.confirmAction();
        });

        await test.step("the lock icons are gone", async () => {
            await expect(async () => {
                for (const name of lockedClients) {
                    await monitoringClients.expectLockPendingIcon(name, false);
                }
            }).toPass(SETTLED);
        });

        await test.step("and stay gone after a reload", async () => {
            await monitoringClients.gotoWithQuery(bulkActions.id, ALL_CLIENTS);
            await monitoringClients.expectRowStatus(
                lockedClients[0],
                en.ACTIVE,
            );
            for (const name of lockedClients) {
                await monitoringClients.expectLockPendingIcon(name, false);
            }
        });
    });

    test("I bulk cancel marks the closed clients canceled", async ({
        monitoringClients,
    }) => {
        const closedClients = names(bulkActions.cancel);
        await monitoringClients.gotoWithQuery(bulkActions.id, ALL_CLIENTS);
        for (const name of closedClients) {
            await monitoringClients.expectRowStatus(name, en.CLOSED);
        }

        await test.step("cancel both clients", async () => {
            await monitoringClients.armAction(MonitoringBulkActionEnum.CANCEL);
            for (const name of closedClients) {
                await monitoringClients.selectRow(name);
            }
            await monitoringClients.confirmAction();
        });

        await test.step("both clients are shown as canceled", async () => {
            await expect(async () => {
                for (const name of closedClients) {
                    await monitoringClients.expectRowStatus(name, en.DISABLED);
                }
            }).toPass(SETTLED);
        });

        await test.step("and stay so after a reload", async () => {
            await monitoringClients.gotoWithQuery(bulkActions.id, ALL_CLIENTS);
            for (const name of closedClients) {
                await monitoringClients.expectRowStatus(name, en.DISABLED);
            }
        });
    });

    test("J cancelling an armed action sends nothing", async ({
        monitoringClients,
        request,
    }) => {
        // nothing is sent, so the read-only exam serves
        const { active1 } = clients.connections;
        await monitoringClients.gotoWithQuery(clients.id, ALL_CLIENTS);

        await test.step("arm Lock, select a client and cancel the action", async () => {
            await monitoringClients.armAction(MonitoringBulkActionEnum.LOCK);
            await monitoringClients.selectRow(active1.name);
            await monitoringClients.cancelAction();
        });

        await test.step("the action buttons are back and no instruction was registered", async () => {
            await monitoringClients.expectActionButtonVisible(
                MonitoringBulkActionEnum.LOCK,
                true,
            );
            expect(await loggedInstructions(request, clients.id)).toEqual([]);
        });
    });
});
