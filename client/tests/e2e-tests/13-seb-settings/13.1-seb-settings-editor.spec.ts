import type { APIResponse, Response } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import type { ExamModel } from "../../shared/page-models/models/exam/exam.model.ts";
import type { ExamTemplateModel } from "../../shared/page-models/models/exam-template/exam-template.model.ts";
import type { SEBSettingsPanelModel } from "../../shared/page-models/widgets/seb-settings-panel.model.ts";
import { loginAsTestAdmin } from "../../utils/authenticate.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// Seeded by seb-server's V315_1__e2e_seb_settings_editor.sql, one template or exam per flow. The
// backend creates their SEB settings, with SEB's default values, on the first visit of the detail
// page.
const TEMPLATE = {
    publish: { id: 9293, name: "e2e-settings-editor-template-publish" },
    undo: { id: 9294, name: "e2e-settings-editor-template-undo" },
    publishThenUndo: {
        id: 9295,
        name: "e2e-settings-editor-template-publish-undo",
    },
    rules: { id: 9296, name: "e2e-settings-editor-template-rules" },
};
const EXAM = {
    publish: { id: 9297, name: "e2e-settings-editor-exam-publish" },
    undo: { id: 9298, name: "e2e-settings-editor-exam-undo" },
};

// SEB's defaults: quitting is allowed and asks for a confirmation, the button back to the start has
// no tooltip
const ALLOW_QUIT = en.sebSettings.generalView.allowQuit;
const CONFIRM_QUIT = en.sebSettings.examView.quitLink.quitURLConfirm;
const RESTART_EXAM_TEXT = en.sebSettings.examView.back.restartExamText;

type Seeded = { id: number; name: string };

const openTemplate = async (
    examTemplate: ExamTemplateModel,
    seeded: Seeded,
) => {
    await examTemplate.goto(seeded.id);
    await examTemplate.expectExamTemplateTitleVisible(seeded.name);
};

const openExam = async (exam: ExamModel, seeded: Seeded) => {
    await exam.goto(seeded.id);
    await exam.expectExamTitleVisible(seeded.name);
};

// a checkbox on the general tab and a checkbox and a text on the exam tab
const changeTwoTabs = async (
    settings: SEBSettingsPanelModel,
    restartExamText: string,
) => {
    await settings.openTab(en.sebSettings.views.general);
    await settings.setCheckbox(ALLOW_QUIT, false);
    await settings.openTab(en.sebSettings.views.exam);
    await settings.setCheckbox(CONFIRM_QUIT, false);
    await settings.setText(RESTART_EXAM_TEXT, restartExamText);
};

const expectTwoTabs = async (
    settings: SEBSettingsPanelModel,
    expected: { changed: boolean; restartExamText: string },
) => {
    await settings.openTab(en.sebSettings.views.general);
    await settings.expectCheckbox(ALLOW_QUIT, !expected.changed);
    await settings.openTab(en.sebSettings.views.exam);
    await settings.expectCheckbox(CONFIRM_QUIT, !expected.changed);
    await settings.expectText(RESTART_EXAM_TEXT, expected.restartExamText);
};

// the second of the backend's clock an answer was sent in
const backendSecond = (response: APIResponse | Response) =>
    Math.floor(Date.parse(response.headers()["date"] ?? "") / 1000);

// a backend read that needs no login, to read the backend's clock
const PUBLIC_INFO_URL = "/api/admin-api/v1/info/institution";
// a saved value of a template's SEB settings; leaves out the API prefix, which the legacy client
// doesn't share
const SAVE_VALUE_URL = /\/config-template\/seb-settings\/\d+$/;

const expectAllowQuit = async (
    settings: SEBSettingsPanelModel,
    allowed: boolean,
) => {
    await settings.openTab(en.sebSettings.views.general);
    await settings.expectCheckbox(ALLOW_QUIT, allowed);
};

test.describe("13 SEB Settings - Editor", () => {
    test.describe("of an exam template", () => {
        test.beforeEach(async ({ page }) => {
            await loginAsTestAdmin(page);
        });

        test("A changes on two tabs are published and stored", async ({
            examTemplate,
        }) => {
            const seeded = TEMPLATE.publish;
            await openTemplate(examTemplate, seeded);

            await test.step("change a setting on the general and two on the exam tab, then save", async () => {
                const settings = await examTemplate.openSEBSettingsDialog();
                await expectTwoTabs(settings, {
                    changed: false,
                    restartExamText: "",
                });
                await changeTwoTabs(settings, "e2e back to the start");
                await settings.save();
            });

            await test.step("after a reload, the dialog shows the changes", async () => {
                await examTemplate.page.reload();
                await openTemplate(examTemplate, seeded);
                await expectTwoTabs(
                    await examTemplate.openSEBSettingsDialog(),
                    {
                        changed: true,
                        restartExamText: "e2e back to the start",
                    },
                );
            });
        });

        test("B a change is undone by Cancel", async ({ examTemplate }) => {
            const seeded = TEMPLATE.undo;
            await openTemplate(examTemplate, seeded);

            await test.step("change a setting, then cancel", async () => {
                const settings = await examTemplate.openSEBSettingsDialog();
                await settings.openTab(en.sebSettings.views.general);
                await settings.setCheckbox(ALLOW_QUIT, false);
                await settings.cancel();
            });

            await test.step("after a reload, the dialog shows the setting unchanged", async () => {
                await examTemplate.page.reload();
                await openTemplate(examTemplate, seeded);
                await expectAllowQuit(
                    await examTemplate.openSEBSettingsDialog(),
                    true,
                );
            });
        });

        test("C Cancel undoes only the changes since the last publish", async ({
            examTemplate,
        }) => {
            const seeded = TEMPLATE.publishThenUndo;
            const page = examTemplate.page;
            await openTemplate(examTemplate, seeded);

            await test.step("change a setting and publish it", async () => {
                const settings = await examTemplate.openSEBSettingsDialog();
                await settings.openTab(en.sebSettings.views.general);
                const saved = page.waitForResponse(
                    (response) =>
                        response.request().method() === "POST" &&
                        SAVE_VALUE_URL.test(response.url()),
                );
                await settings.setCheckbox(ALLOW_QUIT, false);
                const savedAt = backendSecond(await saved);
                // The backend dates a configuration's versions in whole seconds and an undo
                // restores the latest one. The template's versions so far (the first visit creates
                // one, the dialog's first read can save another) were all created before the save
                // was answered. A publish in the same second could tie with one of them and the
                // undo restore that one, so the spec publishes once the backend's clock is past it.
                await expect
                    .poll(async () =>
                        backendSecond(await page.request.get(PUBLIC_INFO_URL)),
                    )
                    .toBeGreaterThan(savedAt + 1);
                await settings.save();
            });

            await test.step("change it back, then cancel", async () => {
                const settings = await examTemplate.openSEBSettingsDialog();
                await settings.openTab(en.sebSettings.views.general);
                await settings.setCheckbox(ALLOW_QUIT, true);
                await settings.cancel();
            });

            await test.step("after a reload, the dialog shows the published change", async () => {
                await examTemplate.page.reload();
                await openTemplate(examTemplate, seeded);
                await expectAllowQuit(
                    await examTemplate.openSEBSettingsDialog(),
                    false,
                );
            });
        });

        test("D a URL filter rule is added and deleted", async ({
            examTemplate,
        }) => {
            const seeded = TEMPLATE.rules;
            const rule = "e2e-settings-editor-rule";
            await openTemplate(examTemplate, seeded);

            await test.step("add a URL filter rule, then save", async () => {
                const settings = await examTemplate.openSEBSettingsDialog();
                await settings.openTab(en.sebSettings.views.network);
                await settings.expectNoURLFilterRule(rule);
                await settings.addURLFilterRule(rule);
                await settings.expectURLFilterRule(rule);
                await settings.save();
            });

            await test.step("after a reload, the rule is there; delete it, then save", async () => {
                await examTemplate.page.reload();
                await openTemplate(examTemplate, seeded);
                const settings = await examTemplate.openSEBSettingsDialog();
                await settings.openTab(en.sebSettings.views.network);
                await settings.expectURLFilterRule(rule);
                await settings.deleteURLFilterRule(rule);
                await settings.expectNoURLFilterRule(rule);
                await settings.save();
            });

            await test.step("after a reload, the rule is gone", async () => {
                await examTemplate.page.reload();
                await openTemplate(examTemplate, seeded);
                const settings = await examTemplate.openSEBSettingsDialog();
                await settings.openTab(en.sebSettings.views.network);
                await settings.expectNoURLFilterRule(rule);
            });
        });
    });

    test.describe("of an exam", () => {
        test("E changes on two tabs and a new URL filter rule are published and stored, and the rule is deleted again", async ({
            exam,
        }) => {
            const seeded = EXAM.publish;
            const rule = "e2e-settings-editor-exam-rule";
            await openExam(exam, seeded);

            await test.step("change settings on three tabs, then save", async () => {
                const settings = await exam.openSEBSettingsDialog();
                await expectTwoTabs(settings, {
                    changed: false,
                    restartExamText: "",
                });
                await changeTwoTabs(settings, "e2e back to the exam start");
                await settings.openTab(en.sebSettings.views.network);
                await settings.addURLFilterRule(rule);
                await settings.save();
            });

            await test.step("after a reload, the dialog shows the changes; delete the rule, then save", async () => {
                await exam.page.reload();
                await openExam(exam, seeded);
                const settings = await exam.openSEBSettingsDialog();
                await expectTwoTabs(settings, {
                    changed: true,
                    restartExamText: "e2e back to the exam start",
                });
                await settings.openTab(en.sebSettings.views.network);
                await settings.expectURLFilterRule(rule);
                await settings.deleteURLFilterRule(rule);
                await settings.expectNoURLFilterRule(rule);
                await settings.save();
            });

            await test.step("after a reload, the rule is gone", async () => {
                await exam.page.reload();
                await openExam(exam, seeded);
                const settings = await exam.openSEBSettingsDialog();
                await settings.openTab(en.sebSettings.views.network);
                await settings.expectNoURLFilterRule(rule);
            });
        });

        test("F a change is undone by Cancel", async ({ exam }) => {
            const seeded = EXAM.undo;
            await openExam(exam, seeded);

            await test.step("change a setting, then cancel", async () => {
                const settings = await exam.openSEBSettingsDialog();
                await settings.openTab(en.sebSettings.views.general);
                await settings.setCheckbox(ALLOW_QUIT, false);
                await settings.cancel();
            });

            await test.step("after a reload, the dialog shows the setting unchanged", async () => {
                await exam.page.reload();
                await openExam(exam, seeded);
                await expectAllowQuit(await exam.openSEBSettingsDialog(), true);
            });
        });
    });
});
