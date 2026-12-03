import { INSTITUTION_SAVE_REQUEST } from "../../shared/page-models/models/institution/institution-form.model.ts";
import { waitForRequest } from "../../utils/networkAssertions.ts";
import { expect, test } from "../fixtures/table-list-fixtures";
import { INSTITUTIONS, LOGO_PNG_BASE64 } from "../mocks/mock-data";

const newName = "e2e-new-institution";
// the mock gives a new institution the next free id
const newId = Math.max(...INSTITUTIONS.map((i) => i.id)) + 1;

test.describe("02 Institution - Create", () => {
    test.use({ timezoneId: "UTC" });

    test("A creating an institution with a name adds it to the list", async ({
        institutionCreate,
        institutions,
    }) => {
        const page = institutionCreate.page;

        await test.step("open the create page and enter a name", async () => {
            await institutionCreate.goto();
            await institutionCreate.setName(newName);
        });

        await test.step("save sends POST with the name", async () => {
            const request = waitForRequest(
                page,
                "POST",
                INSTITUTION_SAVE_REQUEST,
            );
            await institutionCreate.submit();
            const body = new URLSearchParams((await request).postData() ?? "");
            expect(body.get("name")).toBe(newName);
        });

        await test.step("the list opens searched for the new name and shows it", async () => {
            await expect(page).toHaveURL(
                new RegExp(`/institution\\?search=${newName}`),
            );
            await institutions.table.expectRowVisible(newId);
        });
    });

    test("B the uploaded logo is sent with the create request", async ({
        institutionCreate,
    }) => {
        await test.step("enter a name and upload a logo", async () => {
            await institutionCreate.goto();
            await institutionCreate.setName(newName);
            await institutionCreate.setLogo(LOGO_PNG_BASE64);
            await expect(institutionCreate.logoPreview()).toBeVisible();
        });

        await test.step("save sends the logo with the request", async () => {
            const request = waitForRequest(
                institutionCreate.page,
                "POST",
                INSTITUTION_SAVE_REQUEST,
            );
            await institutionCreate.submit();
            const body = new URLSearchParams((await request).postData() ?? "");
            expect(body.get("logoImage")).toBe(LOGO_PNG_BASE64);
        });
    });

    test("C cancel returns to the list and creates nothing", async ({
        institutionCreate,
        institutions,
    }) => {
        const page = institutionCreate.page;
        let createRequests = 0;
        page.on("request", (request) => {
            if (
                request.method() === "POST" &&
                INSTITUTION_SAVE_REQUEST.test(request.url())
            ) {
                createRequests++;
            }
        });

        await test.step("enter a name and cancel", async () => {
            await institutionCreate.goto();
            await institutionCreate.setName(newName);
            await institutionCreate.cancel();
        });

        await test.step("the list is shown and no create request was sent", async () => {
            await expect(page).toHaveURL(/\/institution(?:\?|$)/);
            await institutions.table.expectRowVisible(INSTITUTIONS[0].id);
            await institutions.table.expectRowAbsent(newId);
            expect(createRequests).toBe(0);
        });
    });
});
