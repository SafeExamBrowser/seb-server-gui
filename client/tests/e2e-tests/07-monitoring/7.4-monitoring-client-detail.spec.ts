import en from "@/i18n/locales/en.json" with { type: "json" };

import { loggedInstructionsFor } from "../fixtures/backend-api.ts";
import { MONITORING_CLIENTS_EXAM } from "../fixtures/exam-seed.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// The actions of a single client (lock, quit, mark cancelled) on the seeded connections of V313_1,
// which have no live SEB client but keep their seeded states (a ping indicator without
// thresholds). Lock and quit register an instruction no client picks up: the spec checks the
// instruction the backend registered (user activity log, through the REST API). Mark cancelled
// disables a closed connection.

const { bulkActions } = MONITORING_CLIENTS_EXAM;

// the page refreshes the connection every 5 s
const SETTLED = { timeout: 15_000 };

const instructionsFor = (
    request: Parameters<typeof loggedInstructionsFor>[0],
    connectionToken: string,
) => loggedInstructionsFor(request, bulkActions.id, [connectionToken]);

test.describe("07 Monitoring - Client detail actions", () => {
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
});
