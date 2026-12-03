import { INSTITUTION_SAVE_REQUEST } from "../../shared/page-models/models/institution/institution-form.model.ts";
import { expect, test } from "../fixtures/table-list-fixtures";
import { INSTITUTIONS } from "../mocks/mock-data";

test.describe("02 Institution - Field validation", () => {
    test.use({ timezoneId: "UTC" });

    test("A the name is validated on create and edit", async ({
        institutionCreate,
        institutionEdit,
    }) => {
        const page = institutionCreate.page;
        let saveRequests = 0;
        page.on("request", (request) => {
            if (
                ["POST", "PUT"].includes(request.method()) &&
                INSTITUTION_SAVE_REQUEST.test(request.url())
            ) {
                saveRequests++;
            }
        });

        await test.step("an empty name shows the required error and nothing is sent", async () => {
            await institutionCreate.goto();
            await institutionCreate.submit();
            await institutionCreate.expectNameError();
        });

        // the schema allows 3 to 255 characters
        await test.step("a name that breaks the schema rules shows its error", async () => {
            await institutionEdit.gotoInstitution(INSTITUTIONS[2].id);
            await institutionEdit.setName("ab");
            await institutionEdit.submit();
            await institutionEdit.expectNameError();
        });

        await test.step("a valid name clears the error", async () => {
            await institutionEdit.setName("abc");
            await institutionEdit.expectNoNameError();
            expect(saveRequests).toBe(0);
        });
    });
});
