import en from "@/i18n/locales/en.json" with { type: "json" };

import { loginAsTestAdmin } from "../../utils/authenticate.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// seeded by seb-server's V317_1__e2e_tolerant_reads.sql: an exam template as an older GUI left it
const OLD_INDICATOR_NAME_TEMPLATE = {
    id: 9171,
    name: "e2e-tolerant-reads-old-indicator-name",
    indicatorName: "Wi",
};

test.describe("12 Tolerant reads", () => {
    // the template carries old data on purpose
    test.use({ allowWireWarnings: true });

    test("A an indicator name shorter than today's limit loads, and its edit form only saves a valid one", async ({
        examTemplate,
    }) => {
        await loginAsTestAdmin(examTemplate.page);
        await examTemplate.goto(OLD_INDICATOR_NAME_TEMPLATE.id);

        await test.step("the template opens and shows the indicator with its old name", async () => {
            await examTemplate.expectExamTemplateTitleVisible(
                OLD_INDICATOR_NAME_TEMPLATE.name,
            );
            await examTemplate.expectIndicatorRowVisible(
                OLD_INDICATOR_NAME_TEMPLATE.indicatorName,
                en.indicators.fields.type.types.WLAN_STATUS,
                [],
            );
        });

        await test.step("the edit form shows the old name and only saves a valid one", async () => {
            await examTemplate.openIndicatorEditDialog(
                OLD_INDICATOR_NAME_TEMPLATE.indicatorName,
            );
            await examTemplate.indicatorNameField.expectValue(
                OLD_INDICATOR_NAME_TEMPLATE.indicatorName,
            );
            await expect(
                examTemplate.indicatorEditDialog.submitButton,
            ).toBeDisabled();

            await examTemplate.indicatorNameField.set("Wifi");
            await expect(
                examTemplate.indicatorEditDialog.submitButton,
            ).toBeEnabled();

            // the template stays as seeded for the next run on this database
            await examTemplate.indicatorEditDialog.cancel();
            await examTemplate.indicatorEditDialog.expectHidden();
        });
    });
});
