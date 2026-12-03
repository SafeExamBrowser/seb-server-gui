import { test } from "../fixtures/table-list-fixtures";

// seeded by seb-server's V303_1__e2e_cleanup.sql; the search token matches only these rows
const SEARCH_TOKEN = "e2e-cleanup-connection-config";
const CONFIG_TO_DELETE = {
    id: 9011,
    name: "e2e-cleanup-connection-config-delete",
};
const CONFIG_TO_DEACTIVATE = {
    id: 9012,
    name: "e2e-cleanup-connection-config-deactivate",
};
const CONFIG_TO_ACTIVATE = {
    id: 9013,
    name: "e2e-cleanup-connection-config-activate",
};

test.describe("04 Connection Configurations - ROW ACTIONS", () => {
    test("A deleting a configuration removes it for good", async ({
        connectionConfigurations,
    }) => {
        await connectionConfigurations.gotoAndSearch(SEARCH_TOKEN);
        await connectionConfigurations.deleteRow(CONFIG_TO_DELETE.id);
        await connectionConfigurations.table.expectRowAbsent(
            CONFIG_TO_DELETE.id,
        );

        await test.step("after a reload the configuration is still gone", async () => {
            await connectionConfigurations.gotoAndSearch(SEARCH_TOKEN);
            await connectionConfigurations.table.expectRowVisible(
                CONFIG_TO_DEACTIVATE.id,
            );
            await connectionConfigurations.table.expectRowAbsent(
                CONFIG_TO_DELETE.id,
            );
        });
    });

    test("B deactivating a configuration persists", async ({
        connectionConfigurations,
    }) => {
        await connectionConfigurations.gotoAndSearch(SEARCH_TOKEN);
        await connectionConfigurations.table.expectStatusText(
            CONFIG_TO_DEACTIVATE.id,
            "Active",
        );
        await connectionConfigurations.changeStatus(CONFIG_TO_DEACTIVATE.id);
        await connectionConfigurations.table.expectStatusText(
            CONFIG_TO_DEACTIVATE.id,
            "Inactive",
        );

        await test.step("after a reload the configuration is still inactive", async () => {
            await connectionConfigurations.gotoAndSearch(SEARCH_TOKEN);
            await connectionConfigurations.table.expectStatusText(
                CONFIG_TO_DEACTIVATE.id,
                "Inactive",
            );
        });
    });

    test("C activating a configuration persists", async ({
        connectionConfigurations,
    }) => {
        await connectionConfigurations.gotoAndSearch(SEARCH_TOKEN);
        await connectionConfigurations.table.expectStatusText(
            CONFIG_TO_ACTIVATE.id,
            "Inactive",
        );
        await connectionConfigurations.changeStatus(CONFIG_TO_ACTIVATE.id);
        await connectionConfigurations.table.expectStatusText(
            CONFIG_TO_ACTIVATE.id,
            "Active",
        );

        await test.step("after a reload the configuration is still active", async () => {
            await connectionConfigurations.gotoAndSearch(SEARCH_TOKEN);
            await connectionConfigurations.table.expectStatusText(
                CONFIG_TO_ACTIVATE.id,
                "Active",
            );
        });
    });
});
