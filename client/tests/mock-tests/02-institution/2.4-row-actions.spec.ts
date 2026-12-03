import { waitForRequest } from "../../utils/networkAssertions.ts";
import { expect, test } from "../fixtures/table-list-fixtures";
import { INSTITUTIONS } from "../mocks/mock-data";

const active = INSTITUTIONS[2];
const inactive = INSTITUTIONS[1];

test.describe("02 Institution - Row actions", () => {
    test.use({ timezoneId: "UTC" });

    test("A deactivating an active institution marks it inactive", async ({
        institutions,
    }) => {
        await institutions.goto();

        await test.step("deactivate an active institution and confirm", async () => {
            await institutions.table.statusChip(active.id).click();
            await institutions.statusDialog.expectVisible();
        });

        await test.step("the deactivate request is sent", async () => {
            const request = waitForRequest(
                institutions.page,
                "POST",
                new RegExp(`/institution/${active.id}/inactive$`),
            );
            await institutions.statusDialog.confirm();
            await request;
        });

        await test.step("the row shows the inactive status", async () => {
            await institutions.table.expectStatusText(active.id, "Inactive");
        });
    });

    test("B activating an inactive institution marks it active", async ({
        institutions,
    }) => {
        await institutions.goto();

        await test.step("activate an inactive institution and confirm", async () => {
            await institutions.table.statusChip(inactive.id).click();
            await institutions.statusDialog.expectVisible();
        });

        await test.step("the activate request is sent", async () => {
            const request = waitForRequest(
                institutions.page,
                "POST",
                new RegExp(`/institution/${inactive.id}/active$`),
            );
            await institutions.statusDialog.confirm();
            await request;
        });

        await test.step("the row shows the active status", async () => {
            await institutions.table.expectStatusText(inactive.id, "Active");
        });
    });

    test("C confirming delete removes the institution", async ({
        institutions,
    }) => {
        await institutions.goto();

        await test.step("delete an institution and confirm", async () => {
            await institutions.table.deleteButton(active.id).click();
            await institutions.deleteDialog.expectVisible();
        });

        await test.step("DELETE is sent for the institution", async () => {
            const request = waitForRequest(
                institutions.page,
                "DELETE",
                new RegExp(`/institution/${active.id}$`),
            );
            await institutions.deleteDialog.confirm();
            await request;
        });

        await test.step("the row is gone from the list", async () => {
            await institutions.table.expectRowVisible(INSTITUTIONS[0].id);
            await institutions.table.expectRowAbsent(active.id);
        });
    });

    test("D the edit action opens the edit page", async ({
        institutions,
        institutionEdit,
    }) => {
        await institutions.goto();

        await test.step("click edit on a row", async () => {
            await institutions.table.editButton(active.id).click();
        });

        await test.step("the edit page of that institution is shown", async () => {
            await expect(institutions.page).toHaveURL(
                new RegExp(`/institution/${active.id}$`),
            );
            await institutionEdit.field("name").expectValue(active.name);
        });
    });
});
