import en from "@/i18n/locales/en.json" with { type: "json" };

import { INSTITUTION_SAVE_REQUEST } from "../../shared/page-models/models/institution/institution-form.model.ts";
import { waitForRequest } from "../../utils/networkAssertions.ts";
import { expect, test } from "../fixtures/table-list-fixtures";
import {
    INSTITUTIONS,
    LOGO_PNG_BASE64,
    MOCK_CURRENT_USER,
} from "../mocks/mock-data";

// ETHZ has a logo in the mock data
const ethz = INSTITUTIONS[2];
const ownInstitution = INSTITUTIONS.find(
    (i) => i.id === MOCK_CURRENT_USER.institutionId,
);

test.describe("02 Institution - Edit", () => {
    test.use({ timezoneId: "UTC" });

    test("A the edit page shows the current name and logo", async ({
        institutionEdit,
    }) => {
        await test.step("open the edit page of an institution", async () => {
            await institutionEdit.gotoInstitution(ethz.id);
        });

        await test.step("the name field and the logo show the stored values", async () => {
            await institutionEdit.field("name").expectValue(ethz.name);
            await expect(institutionEdit.logoPreview()).toBeVisible();
            await expect(
                institutionEdit.logoPreview().locator("img"),
            ).toHaveAttribute("src", new RegExp(`${LOGO_PNG_BASE64}$`));
        });
    });

    test("B changing the name and saving updates the institution", async ({
        institutionEdit,
    }) => {
        const newName = "ETHZ renamed";
        await institutionEdit.gotoInstitution(ethz.id);

        await test.step("change the name", async () => {
            await institutionEdit.setName(newName);
        });

        await test.step("save sends the update with the new name", async () => {
            const request = waitForRequest(
                institutionEdit.page,
                "PUT",
                INSTITUTION_SAVE_REQUEST,
            );
            await institutionEdit.submit();
            expect((await request).postDataJSON()).toMatchObject({
                id: ethz.id,
                name: newName,
            });
        });

        await test.step("after a reload the new name is shown", async () => {
            await institutionEdit.gotoInstitution(ethz.id);
            await institutionEdit.field("name").expectValue(newName);
        });
    });

    test("C save is only enabled after a change", async ({
        institutionEdit,
    }) => {
        await institutionEdit.gotoInstitution(ethz.id);

        await test.step("save is disabled on the unchanged form", async () => {
            await institutionEdit.saveButton.expectDisabled();
        });

        await test.step("changing the name enables save", async () => {
            await institutionEdit.setName("ETHZ changed");
            await institutionEdit.saveButton.expectEnabled();
        });

        await test.step("changing it back disables save again", async () => {
            await institutionEdit.setName(ethz.name);
            await institutionEdit.saveButton.expectDisabled();
        });
    });

    test("D an unknown institution shows the not found page", async ({
        institutionEdit,
    }) => {
        await test.step("open the edit page of an id that does not exist", async () => {
            await institutionEdit.page.goto("/institution/9999");
        });

        await test.step("the not found page is shown", async () => {
            await expect(
                institutionEdit.page.getByText(
                    en.institutions.notFound.message,
                ),
            ).toBeVisible();
        });
    });

    test("E a new logo of the own institution is shown in the header", async ({
        institutionEdit,
    }) => {
        expect(ownInstitution).toBeDefined();
        await institutionEdit.gotoInstitution(MOCK_CURRENT_USER.institutionId);
        await expect(institutionEdit.headerLogo()).toHaveCount(0);

        await test.step("upload a new logo for the institution of the current user", async () => {
            await institutionEdit.setLogo(LOGO_PNG_BASE64);
        });

        await test.step("save sends the logo", async () => {
            const request = waitForRequest(
                institutionEdit.page,
                "PUT",
                INSTITUTION_SAVE_REQUEST,
            );
            await institutionEdit.submit();
            expect((await request).postDataJSON()).toMatchObject({
                id: MOCK_CURRENT_USER.institutionId,
                logoImage: LOGO_PNG_BASE64,
            });
        });

        await test.step("the header shows the new logo", async () => {
            await expect(institutionEdit.headerLogo()).toHaveAttribute(
                "src",
                new RegExp(`${LOGO_PNG_BASE64}$`),
            );
        });
    });
});
