import { readFile } from "node:fs/promises";

import { ErrorCode } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import en from "@/i18n/locales/en.json" with { type: "json" };

import { SEB_SETTINGS_FILE } from "../../shared/fixtures/seb-settings-file.ts";
import {
    expectVuetifySwitch,
    formatDateTimeUTC,
    splitSupervisorName,
} from "../../utils/helpers";
import { waitForRequest } from "../../utils/networkAssertions.ts";
import { expect, test } from "../fixtures/table-list-fixtures";
import {
    EXAM_TEMPLATE_1,
    EXAM_TEMPLATE_1_CLIENT_CONFIGURATION,
    EXAM_TEMPLATE_1_CONFIGURATION_NODE,
    EXAM_TEMPLATES,
    SUPERVISORS,
} from "../mocks/mock-data";

const EXAM_TEMPLATE_DETAIL_URL =
    /\/api\/admin-api\/v1\/exam-template\/\d+(?:$|\?)/i;
const EXAM_TEMPLATE_NAMES_URL =
    /\/api\/admin-api\/v1\/exam-template\/names(?:$|\?)/i;
const SEB_SETTINGS_EXPORT_URL =
    /\/api\/admin-api\/v1\/configuration-node\/\d+\/downloadSettings(?:$|\?)/;
const SEB_SETTINGS_IMPORT_URL =
    /\/api\/admin-api\/v1\/configuration-node\/\d+\/import(?:$|\?)/;

const CONFIGURATION_NODE_ID = EXAM_TEMPLATE_1_CONFIGURATION_NODE.id;

// what the backend answers an import with: the configuration the file was imported into
const IMPORTED_CONFIGURATION = {
    id: 19,
    institutionId: EXAM_TEMPLATE_1.institutionId,
    configurationNodeId: CONFIGURATION_NODE_ID,
    followup: true,
};

test.describe("11 Exam Template - Detail", () => {
    test.use({ timezoneId: "UTC" });

    test("A shows the basic settings of the exam template", async ({
        examTemplate,
    }) => {
        await test.step("open detail page", async () => {
            await examTemplate.goto(EXAM_TEMPLATE_1.id);
            await examTemplate.expectExamTemplateTitleVisible(
                EXAM_TEMPLATE_1.name,
            );
        });

        await test.step("text settings show the template values", async () => {
            await examTemplate.expectBasicSettingText(
                en.examTemplate.fields.name.label,
                EXAM_TEMPLATE_1.name,
            );
            await examTemplate.expectBasicSettingText(
                en.examTemplate.fields.description.label,
                EXAM_TEMPLATE_1.description,
            );
            await examTemplate.expectBasicSettingText(
                en.examTemplate.fields.examType.label,
                EXAM_TEMPLATE_1.examType,
            );
            await examTemplate.expectBasicSettingText(
                en.examTemplate.fields.clientConfiguration.label,
                EXAM_TEMPLATE_1_CLIENT_CONFIGURATION.name,
            );
        });

        await test.step("flags show the template values", async () => {
            await examTemplate.expectBasicSettingFlag(
                en.examTemplate.fields.lmsIntegration.label,
                EXAM_TEMPLATE_1.lmsIntegration,
            );
            await examTemplate.expectBasicSettingFlag(
                en.examTemplate.fields.institutionalDefault.label,
                EXAM_TEMPLATE_1.institutionalDefault,
            );
            await examTemplate.expectBasicSettingFlag(
                en.screenProctoring.enabled.label,
                EXAM_TEMPLATE_1.EXAM_ATTRIBUTES.enableScreenProctoring ===
                    "true",
            );
        });
    });

    test("B shows the SEB settings box with last modified by and date", async ({
        examTemplate,
    }) => {
        await examTemplate.goto(EXAM_TEMPLATE_1.id);

        //seb settings box is loaded separately after the page, so wait for it
        await examTemplate.expectSEBSettingsLastModified(
            `${EXAM_TEMPLATE_1_CONFIGURATION_NODE.lastUpdateUserName} - ${formatDateTimeUTC(EXAM_TEMPLATE_1_CONFIGURATION_NODE.lastUpdateTime)}`,
        );
    });

    test("C shows the indicators table with name, type and thresholds", async ({
        examTemplate,
    }) => {
        await examTemplate.goto(EXAM_TEMPLATE_1.id);

        //every indicator of the template is shown with its translated type and thresholds
        for (const indicator of EXAM_TEMPLATE_1.indicatorTemplates) {
            await examTemplate.expectIndicatorRowVisible(
                indicator.name,
                en.indicators.fields.type.types[indicator.type],
                //the api delivers colors without "#", the ui adds it (see colorCodec in src/models/seb-server/examTemplate.ts)
                indicator.thresholds.map(
                    (threshold) => `${threshold.value}% / #${threshold.color}`,
                ),
            );
        }
    });

    test("D shows the assigned exam supervisors", async ({ examTemplate }) => {
        await examTemplate.goto(EXAM_TEMPLATE_1.id);

        //only the supervisors in "supporter" are shown, split into username and full name
        const assignedSupervisors = SUPERVISORS.filter((supervisor) =>
            EXAM_TEMPLATE_1.supporter.includes(supervisor.modelId),
        );

        for (const supervisor of assignedSupervisors) {
            const { username, fullName } = splitSupervisorName(supervisor.name);
            await examTemplate.expectSupervisorRowVisible(username, fullName);
        }
    });

    test("E shows only the screen proctoring fallback group when there are no client groups", async ({
        examTemplate,
    }) => {
        await examTemplate.goto(EXAM_TEMPLATE_1.id);

        //EXAM_TEMPLATE_1 has no client groups, but screen proctoring is enabled,
        //so the table shows the fallback group (named after spsCollectingGroupName) as its only row
        await examTemplate.expectClientGroupRowVisible(
            EXAM_TEMPLATE_1.EXAM_ATTRIBUTES.spsCollectingGroupName,
            en.clientGroups.fields.type.types.SCREEN_PROCTORING_FALLBACK,
        );
        await examTemplate.expectClientGroupRowCount(
            EXAM_TEMPLATE_1.CLIENT_GROUP_TEMPLATES.length + 1,
        );
    });

    test("F breadcrumb navigates back to the exam template overview", async ({
        examTemplate,
    }) => {
        await examTemplate.goto(EXAM_TEMPLATE_1.id);

        await examTemplate.clickBreadCrumb(en.titles.examTemplateList);

        await expect(examTemplate.page).toHaveURL(/\/exam-template$/);
    });

    test("G shows the not-found page when the exam template does not exist (404)", async ({
        examTemplate,
    }) => {
        await examTemplate.page.route(EXAM_TEMPLATE_DETAIL_URL, (route) =>
            route.fulfill({
                status: 404,
                contentType: "application/json",
                //the ui only shows the not-found page for a real backend error (api message array)
                body: JSON.stringify([
                    {
                        messageCode: ErrorCode.RESOURCE_NOT_FOUND,
                        systemMessage: "Not Found (forced by Playwright)",
                    },
                ]),
            }),
        );

        await examTemplate.gotoWithoutWaiting(EXAM_TEMPLATE_1.id);

        //the page renders the 404 error state with a link back to the list
        await examTemplate.errorState.expectVisible();
        await expect(examTemplate.errorState.root).toContainText(
            en.examTemplateDetail.notFound.message,
        );

        await examTemplate.errorState.root
            .getByRole("link", {
                name: en.examTemplateDetail.notFound.backToList,
            })
            .click();
        await expect(examTemplate.page).toHaveURL(/\/exam-template$/);
    });

    test("H shows error UI when the detail request fails with 500", async ({
        examTemplate,
    }) => {
        await examTemplate.page.route(EXAM_TEMPLATE_DETAIL_URL, (route) =>
            route.fulfill({
                status: 500,
                contentType: "application/json",
                body: JSON.stringify({
                    message: "Internal Server Error (forced by Playwright)",
                }),
            }),
        );

        await examTemplate.gotoWithoutWaiting(EXAM_TEMPLATE_1.id);

        //the query retries once before the error is shown
        await examTemplate.errorState.expectVisible();
        await expect(examTemplate.errorState.root).toContainText(
            en.general.somethingWentWrong,
        );
    });

    test("K edit basic settings dialog opens with the current values prefilled", async ({
        examTemplate,
    }) => {
        //the dialog checks the name against all template names, the global mock has this route commented out
        await examTemplate.page.route(EXAM_TEMPLATE_NAMES_URL, (route) =>
            route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(
                    EXAM_TEMPLATES.map((template) => ({
                        modelId: String(template.id),
                        entityType: "EXAM_TEMPLATE",
                        name: template.name,
                    })),
                ),
            }),
        );

        await examTemplate.goto(EXAM_TEMPLATE_1.id);

        const dialog = await examTemplate.openBasicSettingsEditDialog();

        //text fields - not exact, because required fields have a " *" behind the label
        await expect(
            dialog.getByRole("textbox", {
                name: en.examTemplate.fields.name.label,
            }),
        ).toHaveValue(EXAM_TEMPLATE_1.name);
        await expect(
            dialog.getByRole("textbox", {
                name: en.examTemplate.fields.description.label,
            }),
        ).toHaveValue(EXAM_TEMPLATE_1.description);

        //select
        //the selected value is rendered in the outer combobox, the labelled one is only the input
        await expect(
            dialog.getByRole("combobox").filter({
                has: examTemplate.page.getByRole("combobox", {
                    name: en.examTemplate.fields.examType.label,
                }),
            }),
        ).toContainText(EXAM_TEMPLATE_1.examType);

        //switches
        await expectVuetifySwitch(
            dialog,
            en.examTemplate.fields.lmsIntegration.label,
            EXAM_TEMPLATE_1.lmsIntegration,
        );
        await expectVuetifySwitch(
            dialog,
            en.examTemplate.fields.institutionalDefault.label,
            EXAM_TEMPLATE_1.institutionalDefault,
        );
        await expectVuetifySwitch(
            dialog,
            en.screenProctoring.enabled.label,
            EXAM_TEMPLATE_1.EXAM_ATTRIBUTES.enableScreenProctoring === "true",
        );
    });

    test("I exporting the SEB settings downloads them as a .seb file", async ({
        examTemplate,
    }) => {
        await examTemplate.page.route(SEB_SETTINGS_EXPORT_URL, (route) =>
            route.fulfill({
                status: 200,
                contentType: "application/octet-stream",
                body: SEB_SETTINGS_FILE.buffer,
            }),
        );
        await examTemplate.goto(EXAM_TEMPLATE_1.id);

        const request = waitForRequest(
            examTemplate.page,
            "GET",
            SEB_SETTINGS_EXPORT_URL,
        );
        const download = await examTemplate.exportSEBSettings();

        expect(new URL((await request).url()).pathname).toMatch(
            new RegExp(`/${CONFIGURATION_NODE_ID}/downloadSettings$`),
        );
        expect(download.suggestedFilename()).toBe(
            `SEBSettings_${EXAM_TEMPLATE_1.name}.seb`,
        );
        expect(await readFile(await download.path())).toEqual(
            SEB_SETTINGS_FILE.buffer,
        );
    });

    test("J importing a SEB settings file sends it to the configuration template", async ({
        examTemplate,
    }) => {
        await examTemplate.page.route(SEB_SETTINGS_IMPORT_URL, (route) =>
            route.fulfill({ json: IMPORTED_CONFIGURATION }),
        );
        await examTemplate.goto(EXAM_TEMPLATE_1.id);

        const request = waitForRequest(
            examTemplate.page,
            "POST",
            SEB_SETTINGS_IMPORT_URL,
        );
        await examTemplate.sebSettingsImportDialog.importFile({
            file: SEB_SETTINGS_FILE,
        });

        //the file goes as the raw body, its name as a header, no password headers without passwords
        const sent = await request;
        expect(new URL(sent.url()).pathname).toMatch(
            new RegExp(`/${CONFIGURATION_NODE_ID}/import$`),
        );
        expect(sent.postDataBuffer()).toEqual(SEB_SETTINGS_FILE.buffer);
        const headers = await sent.allHeaders();
        expect(headers["content-type"]).toBe("application/octet-stream");
        expect(headers["importfile"]).toBe(SEB_SETTINGS_FILE.name);
        expect(headers).not.toHaveProperty("importfilepassword");
        expect(headers).not.toHaveProperty("quitpassword");

        await examTemplate.sebSettingsImportDialog.expectHidden();
    });

    test("L importing a password protected SEB settings file sends both passwords", async ({
        examTemplate,
    }) => {
        await examTemplate.page.route(SEB_SETTINGS_IMPORT_URL, (route) =>
            route.fulfill({ json: IMPORTED_CONFIGURATION }),
        );
        await examTemplate.goto(EXAM_TEMPLATE_1.id);

        const request = waitForRequest(
            examTemplate.page,
            "POST",
            SEB_SETTINGS_IMPORT_URL,
        );
        await examTemplate.sebSettingsImportDialog.importFile({
            file: SEB_SETTINGS_FILE,
            password: "e2e-file-password",
            quitPassword: "e2e-quit-password",
        });

        const headers = await (await request).allHeaders();
        expect(headers["importfile"]).toBe(SEB_SETTINGS_FILE.name);
        expect(headers["importfilepassword"]).toBe("e2e-file-password");
        expect(headers["quitpassword"]).toBe("e2e-quit-password");

        await examTemplate.sebSettingsImportDialog.expectHidden();
    });

    test("M a failing import keeps the dialog open and shows the error", async ({
        examTemplate,
    }) => {
        await examTemplate.page.route(SEB_SETTINGS_IMPORT_URL, (route) =>
            route.fulfill({
                status: 400,
                json: [
                    {
                        messageCode: ErrorCode.MISSING_PASSWORD,
                        systemMessage:
                            "Missing Password (forced by Playwright)",
                    },
                ],
            }),
        );
        await examTemplate.goto(EXAM_TEMPLATE_1.id);

        await examTemplate.sebSettingsImportDialog.importFile({
            file: SEB_SETTINGS_FILE,
        });

        await expect(examTemplate.sebSettingsImportDialog.error).toHaveText(
            en.sebSettings.importDialog.errors.generic,
        );
        await examTemplate.sebSettingsImportDialog.expectVisible();
    });
});
