import { readFile } from "node:fs/promises";

import en from "@/i18n/locales/en.json" with { type: "json" };

import {
    passwordProtected,
    SEB_SETTINGS_FILE,
} from "../../shared/fixtures/seb-settings-file.ts";
import type { ExamTemplateModel } from "../../shared/page-models/models/exam-template/exam-template.model.ts";
import { loginAsTestAdmin } from "../../utils/authenticate.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// Seeded by seb-server's V304_1__e2e_configuration_node.sql, one template per flow. The backend
// creates each template's configuration template, with SEB's default values, on the first GET.
const TEMPLATE_READ = { id: 9401, name: "e2e-template-seb-settings" };
const TEMPLATE_IMPORT = { id: 9402, name: "e2e-template-seb-settings-import" };
const TEMPLATE_IMPORT_PASSWORD = {
    id: 9403,
    name: "e2e-template-seb-settings-import-pw",
};

const FILE_PASSWORD = "e2e-file-password";
// SEB_SETTINGS_FILE turns this setting off
const ALLOW_QUIT = en.sebSettings.generalView.allowQuit;

type SeededTemplate = typeof TEMPLATE_READ;

test.describe("03 Exam Template - SEB Settings", () => {
    test.beforeEach(async ({ page }) => {
        await loginAsTestAdmin(page);
    });

    const open = async (
        examTemplate: ExamTemplateModel,
        template: SeededTemplate,
    ) => {
        await examTemplate.goto(template.id);
        await examTemplate.expectExamTemplateTitleVisible(template.name);
    };

    // the SEB settings dialog cancels (undoes unsaved changes) when it closes, so the specs leave it open
    const expectAllowQuit = async (
        examTemplate: ExamTemplateModel,
        allowed: boolean,
    ) => {
        const settings = await examTemplate.openSEBSettingsDialog();
        await settings.openTab(en.sebSettings.views.general);
        await settings.expectCheckbox(ALLOW_QUIT, allowed);
    };

    // reload, then look at the SEB settings the backend stored
    const expectStoredAllowQuit = async (
        examTemplate: ExamTemplateModel,
        template: SeededTemplate,
        allowed: boolean,
    ) => {
        await examTemplate.page.reload();
        await examTemplate.expectExamTemplateTitleVisible(template.name);
        await expectAllowQuit(examTemplate, allowed);
    };

    test("A the SEB settings box shows the configuration template", async ({
        examTemplate,
    }) => {
        await open(examTemplate, TEMPLATE_READ);

        //the backend created the configuration template on the first visit, for the visiting user
        await examTemplate.expectSEBSettingsLastModifiedBy(
            "testmain (Test Main)",
        );
        //a new configuration allows to quit SEB
        await expectAllowQuit(examTemplate, true);
    });

    test("B exporting the SEB settings downloads them as plain XML", async ({
        examTemplate,
    }) => {
        await open(examTemplate, TEMPLATE_READ);

        const download = await examTemplate.exportSEBSettings();

        expect(download.suggestedFilename()).toBe(
            `SEBSettings_${TEMPLATE_READ.name}.seb`,
        );
        const xml = (await readFile(await download.path())).toString("utf8");
        //an XML property list with the settings of the configuration template
        expect(xml).toMatch(
            /^<\?xml[^>]*\?>\s*(?:<!DOCTYPE[^>]*>\s*)?<plist version="1\.0">\s*<dict>/,
        );
        expect(xml).toMatch(/<\/plist>\s*$/);
        //a new configuration allows to quit SEB
        expect(xml).toMatch(/<key>allowQuit<\/key>\s*<true\s*\/>/);
    });

    test("C an imported SEB settings file changes the stored settings", async ({
        examTemplate,
    }) => {
        await open(examTemplate, TEMPLATE_IMPORT);

        await examTemplate.sebSettingsImportDialog.importFile({
            file: SEB_SETTINGS_FILE,
        });
        await examTemplate.sebSettingsImportDialog.expectHidden();

        await expectStoredAllowQuit(examTemplate, TEMPLATE_IMPORT, false);
    });

    test("D an imported password protected SEB settings file changes the stored settings", async ({
        examTemplate,
    }) => {
        await open(examTemplate, TEMPLATE_IMPORT_PASSWORD);

        await examTemplate.sebSettingsImportDialog.importFile({
            file: passwordProtected(SEB_SETTINGS_FILE, FILE_PASSWORD),
            password: FILE_PASSWORD,
        });
        await examTemplate.sebSettingsImportDialog.expectHidden();

        await expectStoredAllowQuit(
            examTemplate,
            TEMPLATE_IMPORT_PASSWORD,
            false,
        );
    });
});
