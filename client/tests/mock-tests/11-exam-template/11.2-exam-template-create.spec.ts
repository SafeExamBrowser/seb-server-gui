import en from "@/i18n/locales/en.json" with { type: "json" };

import { SEB_SETTINGS_FILE } from "../../shared/fixtures/seb-settings-file.ts";
import type { ClientGroupInput } from "../../shared/page-models/widgets/client-groups-table.model.ts";
import { waitForRequest } from "../../utils/networkAssertions.ts";
import { expect, test } from "../fixtures/table-list-fixtures";
import {
    CLIENT_CONFIGURATIONS,
    CREATED_CONFIGURATION_TEMPLATE,
} from "../mocks/mock-data";

const CREATE_CONFIG_TEMPLATE_URL =
    /\/api\/admin-api\/v1\/exam-template\/create-config-template(?:$|\?)/i;
const CONFIGURATION_TEMPLATE_URL = new RegExp(
    `/api/admin-api/v1/configuration-node/${CREATED_CONFIGURATION_TEMPLATE.id}(?:$|\\?)`,
);
const SEB_SETTINGS_IMPORT_URL = new RegExp(
    `/api/admin-api/v1/configuration-node/${CREATED_CONFIGURATION_TEMPLATE.id}/import(?:$|\\?)`,
);
const SEB_SETTINGS_URL = new RegExp(
    `/api/admin-api/v1/config-template/seb-settings/${CREATED_CONFIGURATION_TEMPLATE.id}(?:$|\\?)`,
);

const EXAM_TEMPLATE_NAME = "e2e-created-template-basic";

const examTemplateCreateNamingValid1 = {
    name: EXAM_TEMPLATE_NAME,
    description: "test",
    examType: en.BYOD,
    clientConfiguration: CLIENT_CONFIGURATIONS[0].name,
    lmsIntegration: true,
    institutionalDefault: true,
    screenProctoringEnabled: true,
};

const supervisor1 = { username: "jdoe", fullName: "Doe John" };
const supervisor2 = { username: "msmith", fullName: "Smith Maria" };

const EXAM_TEMPLATE_NAME_2 = "e2e-created-template-full";

const examTemplateCreateNamingValid2 = {
    name: EXAM_TEMPLATE_NAME_2,
    description: "template with indicators, groups and seb settings",
    examType: en.MANAGED,
    clientConfiguration: CLIENT_CONFIGURATIONS[0].name,
    lmsIntegration: false,
    institutionalDefault: false,
    screenProctoringEnabled: false,
};

const indicators = [
    {
        name: "Battery Low",
        type: en.indicators.fields.type.types.BATTERY_STATUS,
        thresholds: ["20% / #ffc20e", "10% / #ed1c24"],
    },
    {
        name: "Wifi Weak",
        type: en.indicators.fields.type.types.WLAN_STATUS,
        thresholds: ["40% / #ed1c24"],
    },
];

const ipRangeGroup = {
    type: "IP_V4_RANGE",
    name: "Room HG E 1",
    ipRangeStart: "192.168.1.1",
    ipRangeEnd: "192.168.1.254",
} satisfies ClientGroupInput;

const clientOSGroup = {
    type: "CLIENT_OS",
    name: "Windows Clients",
    clientOS: "WINDOWS",
} satisfies ClientGroupInput;

test.describe("11 Exam Template - Create", () => {
    test.use({ timezoneId: "UTC" });

    test("A create basic exam template", async ({
        examTemplateCreate,
        examTemplate,
    }) => {
        await test.step("step 1 - naming", async () => {
            await examTemplateCreate.goto();

            await examTemplateCreate.expectStepVisible(1);
            await examTemplateCreate.expectStepperNextButtonVisible();

            await examTemplateCreate.fillFormNaming(
                examTemplateCreateNamingValid1,
            );
            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 2 - seb settings", async () => {
            await examTemplateCreate.expectStepVisible(2);
            await examTemplateCreate.expectStepperNextButtonVisible();

            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 3 - exam supervisors", async () => {
            await examTemplateCreate.expectStepVisible(3);
            await examTemplateCreate.expectStepperNextButtonVisible();

            await examTemplateCreate.expectSupervisorRowVisible(
                supervisor1.username,
            );
            await examTemplateCreate.selectSupervisorRow(supervisor1.username);

            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 4 - indicators", async () => {
            await examTemplateCreate.expectStepVisible(4);
            await examTemplateCreate.expectStepperNextButtonVisible();

            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 5 - groups", async () => {
            await examTemplateCreate.expectStepVisible(5);
            await examTemplateCreate.expectStepperNextButtonVisible();

            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 6 - overview", async () => {
            await examTemplateCreate.expectStepVisible(6);
            await examTemplateCreate.expectStepperSaveButtonVisible();

            await examTemplateCreate.saveExamTemplate();
        });

        await test.step("successful creation", async () => {
            await examTemplate.expectExamTemplateTitleVisible(
                EXAM_TEMPLATE_NAME,
            );
        });

        await test.step("detail page shows what was created", async () => {
            //reload, so the page shows what the backend stored and not what is left in the wizard state
            await examTemplate.page.reload();
            await examTemplate.expectExamTemplateTitleVisible(
                EXAM_TEMPLATE_NAME,
            );

            await examTemplate.expectBasicSettings(
                examTemplateCreateNamingValid1,
            );

            await examTemplate.expectSupervisorRowVisible(
                supervisor1.username,
                supervisor1.fullName,
            );

            //no groups were added, screen proctoring adds its fallback group as the only row
            await examTemplate.expectClientGroupRowVisible(
                en.clientGroups.fields.type.types.SCREEN_PROCTORING_FALLBACK,
                en.clientGroups.fields.type.types.SCREEN_PROCTORING_FALLBACK,
            );
            await examTemplate.expectClientGroupRowCount(1);
        });
    });

    test("B create exam template with indicators, groups and seb settings", async ({
        examTemplateCreate,
        examTemplate,
    }) => {
        await test.step("step 1 - naming", async () => {
            await examTemplateCreate.goto();

            await examTemplateCreate.expectStepVisible(1);
            await examTemplateCreate.expectStepperNextButtonVisible();

            await examTemplateCreate.fillFormNaming(
                examTemplateCreateNamingValid2,
            );
            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 2 - seb settings", async () => {
            await examTemplateCreate.expectStepVisible(2);
            await examTemplateCreate.expectStepperNextButtonVisible();

            await examTemplateCreate.sebSettings.openTab(
                en.sebSettings.views.general,
            );
            await examTemplateCreate.sebSettings.setCheckbox(
                en.sebSettings.generalView.allowQuit,
                false,
            );
            await examTemplateCreate.sebSettings.setCheckbox(
                en.sebSettings.generalView.configuration.allowPreferencesWindow,
                true,
            );

            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 3 - exam supervisors", async () => {
            await examTemplateCreate.expectStepVisible(3);
            await examTemplateCreate.expectStepperNextButtonVisible();

            await examTemplateCreate.expectSupervisorRowVisible(
                supervisor2.username,
            );
            await examTemplateCreate.selectSupervisorRow(supervisor2.username);

            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 4 - indicators", async () => {
            await examTemplateCreate.expectStepVisible(4);
            await examTemplateCreate.expectStepperNextButtonVisible();

            for (const indicator of indicators) {
                await examTemplateCreate.addIndicator(
                    indicator.name,
                    indicator.type,
                );
                await examTemplateCreate.expectIndicatorRowVisible(
                    indicator.name,
                    indicator.type,
                );
            }

            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 5 - groups", async () => {
            await examTemplateCreate.expectStepVisible(5);
            await examTemplateCreate.expectStepperNextButtonVisible();

            await examTemplateCreate.clientGroups.add(ipRangeGroup);
            await examTemplateCreate.clientGroups.expectRow(ipRangeGroup);

            await examTemplateCreate.clientGroups.add(clientOSGroup);
            await examTemplateCreate.clientGroups.expectRow(clientOSGroup);

            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 6 - overview", async () => {
            await examTemplateCreate.expectStepVisible(6);
            await examTemplateCreate.expectStepperSaveButtonVisible();

            await examTemplateCreate.expectSummaryContains([
                EXAM_TEMPLATE_NAME_2,
                ...indicators.map((indicator) => indicator.name),
                ipRangeGroup.name,
                clientOSGroup.name,
            ]);

            await examTemplateCreate.saveExamTemplate();
        });

        await test.step("successful creation", async () => {
            await examTemplate.expectExamTemplateTitleVisible(
                EXAM_TEMPLATE_NAME_2,
            );
        });

        await test.step("detail page shows what was created", async () => {
            //reload, so the page shows what the backend stored and not what is left in the wizard state
            await examTemplate.page.reload();
            await examTemplate.expectExamTemplateTitleVisible(
                EXAM_TEMPLATE_NAME_2,
            );

            await examTemplate.expectBasicSettings(
                examTemplateCreateNamingValid2,
            );
            await examTemplate.expectSupervisorRowVisible(
                supervisor2.username,
                supervisor2.fullName,
            );

            for (const indicator of indicators) {
                await examTemplate.expectIndicatorRowVisible(
                    indicator.name,
                    indicator.type,
                    indicator.thresholds,
                );
            }

            await examTemplate.expectClientGroupRowVisible(
                ipRangeGroup.name,
                en.clientGroups.fields.type.types.IP_V4_RANGE,
            );
            await examTemplate.expectClientGroupRowVisible(
                clientOSGroup.name,
                en.clientGroups.fields.type.types.CLIENT_OS,
            );
            await examTemplate.expectClientGroupRowCount(2);
        });
    });

    test("C step 2 imports a SEB settings file and keeps its configuration template when coming back", async ({
        examTemplateCreate,
    }) => {
        const page = examTemplateCreate.page;
        const createConfigTemplateRequests: string[] = [];
        page.on("request", (request) => {
            if (CREATE_CONFIG_TEMPLATE_URL.test(request.url())) {
                createConfigTemplateRequests.push(request.url());
            }
        });
        await page.route(SEB_SETTINGS_IMPORT_URL, (route) =>
            route.fulfill({
                json: {
                    id: 19,
                    institutionId: CREATED_CONFIGURATION_TEMPLATE.institutionId,
                    configurationNodeId: CREATED_CONFIGURATION_TEMPLATE.id,
                    followup: true,
                },
            }),
        );

        await test.step("step 1 - naming", async () => {
            await examTemplateCreate.goto();
            await examTemplateCreate.fillFormNaming(
                examTemplateCreateNamingValid1,
            );
            await examTemplateCreate.goToNextStep();
        });

        await test.step("step 2 - the import sends the file and its passwords, then the settings reload", async () => {
            await examTemplateCreate.expectStepVisible(2);
            //the settings are loaded, so the next settings request is the reload after the import
            await examTemplateCreate.sebSettings.openTab(
                en.sebSettings.views.general,
            );
            await expect(
                examTemplateCreate.sebSettings.checkbox(
                    en.sebSettings.generalView.allowQuit,
                ),
            ).toBeVisible();

            const request = waitForRequest(
                page,
                "POST",
                SEB_SETTINGS_IMPORT_URL,
            );
            const settingsReloaded = waitForRequest(
                page,
                "GET",
                SEB_SETTINGS_URL,
            );
            await examTemplateCreate.sebSettingsImportDialog.importFile({
                file: SEB_SETTINGS_FILE,
                password: "e2e-file-password",
                quitPassword: "e2e-quit-password",
            });

            const sent = await request;
            expect(sent.postDataBuffer()).toEqual(SEB_SETTINGS_FILE.buffer);
            const headers = await sent.allHeaders();
            expect(headers["content-type"]).toBe("application/octet-stream");
            expect(headers["importfile"]).toBe(SEB_SETTINGS_FILE.name);
            expect(headers["importfilepassword"]).toBe("e2e-file-password");
            expect(headers["quitpassword"]).toBe("e2e-quit-password");

            await examTemplateCreate.sebSettingsImportDialog.expectHidden();
            await settingsReloaded;
        });

        await test.step("back on step 2, the wizard looks up its configuration template instead of creating another", async () => {
            await examTemplateCreate.goToNextStep();
            await examTemplateCreate.expectStepVisible(3);

            const lookup = waitForRequest(
                page,
                "GET",
                CONFIGURATION_TEMPLATE_URL,
            );
            await examTemplateCreate.goToPreviousStep();
            await examTemplateCreate.expectStepVisible(2);
            await lookup;

            await examTemplateCreate.sebSettings.openTab(
                en.sebSettings.views.general,
            );
            expect(createConfigTemplateRequests).toHaveLength(1);
        });
    });
});
