import type { Page, Request } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import type { SEBSettingsPanelModel } from "../../shared/page-models/widgets/seb-settings-panel.model.ts";
import { formParams } from "../../utils/networkAssertions.ts";
import { expect, test } from "../fixtures/table-list-fixtures";
import {
    EXAM_TEMPLATE_1,
    EXAM_TEMPLATE_1_CONFIGURATION_NODE,
    UPCOMING_EXAM,
} from "../mocks/mock-data";
import {
    EXAM_SEB_SETTINGS_URL,
    EXISTING_URL_FILTER_RULE,
    installSEBSettingsMocks,
    TEMPLATE_SEB_SETTINGS_URL,
} from "../mocks/seb-settings-mock-backend.ts";

const ALLOW_QUIT = en.sebSettings.generalView.allowQuit;
const CONFIRM_QUIT = en.sebSettings.examView.quitLink.quitURLConfirm;
const RESTART_EXAM_TEXT = en.sebSettings.examView.back.restartExamText;
const NEW_RULE = "e2e-mock-new-rule";

type Method = "GET" | "POST" | "DELETE";

// a request of one action on the SEB settings of an exam or a template, e.g. "publish"
const isRequestTo = (
    request: Request,
    method: Method,
    settingsUrl: RegExp,
    action?: string,
) => {
    const match = settingsUrl.exec(request.url());
    return request.method() === method && match !== null && match[2] === action;
};

const requestTo = (
    page: Page,
    method: Method,
    settingsUrl: RegExp,
    action?: string,
) =>
    page.waitForRequest((request) =>
        isRequestTo(request, method, settingsUrl, action),
    );

const viewTypeOf = (request: Request) =>
    new URL(request.url()).searchParams.get("viewType") ?? undefined;

// holds the answer to the next request `matches` picks until the returned function is called
const holdNext = async (
    page: Page,
    settingsUrl: RegExp,
    matches: (request: Request) => boolean,
) => {
    let release = () => {};
    const released = new Promise<void>((resolve) => {
        release = resolve;
    });
    let held = false;
    await page.route(settingsUrl, async (route) => {
        if (held || !matches(route.request())) {
            return route.fallback();
        }
        held = true;
        await released;
        return route.fallback();
    });
    return release;
};

type Container = { valueIds: Record<string, number> };

// changes a checkbox on the general tab and a text on the exam tab; each is saved on its own
const changeTwoTabs = async (
    page: Page,
    settings: SEBSettingsPanelModel,
    settingsUrl: RegExp,
    container: Container,
) => {
    await test.step("the general tab saves the changed checkbox", async () => {
        await settings.openTab(en.sebSettings.views.general);
        await settings.expectCheckbox(ALLOW_QUIT, true);
        const saved = requestTo(page, "POST", settingsUrl);
        await settings.setCheckbox(ALLOW_QUIT, false);
        expect(formParams(await saved)).toEqual({
            id: String(container.valueIds.allowQuit),
            value: "false",
        });
    });

    await test.step("the exam tab saves the changed checkbox and text", async () => {
        await settings.openTab(en.sebSettings.views.exam);
        const savedCheckbox = requestTo(page, "POST", settingsUrl);
        await settings.setCheckbox(CONFIRM_QUIT, false);
        expect(formParams(await savedCheckbox)).toEqual({
            id: String(container.valueIds.quitURLConfirm),
            value: "false",
        });

        const savedText = requestTo(page, "POST", settingsUrl);
        await settings.setText(RESTART_EXAM_TEXT, "e2e back to the start");
        expect(formParams(await savedText)).toEqual({
            id: String(container.valueIds.restartExamText),
            value: "e2e back to the start",
        });
    });
};

const expectTwoTabsChanged = async (settings: SEBSettingsPanelModel) => {
    await settings.openTab(en.sebSettings.views.general);
    await settings.expectCheckbox(ALLOW_QUIT, false);
    await settings.openTab(en.sebSettings.views.exam);
    await settings.expectCheckbox(CONFIRM_QUIT, false);
    await settings.expectText(RESTART_EXAM_TEXT, "e2e back to the start");
};

// adds a URL filter rule after the existing one, then deletes it again
const addAndDeleteURLFilterRule = async (
    page: Page,
    settings: SEBSettingsPanelModel,
    settingsUrl: RegExp,
) => {
    await settings.openTab(en.sebSettings.views.network);
    await settings.expectURLFilterRule(EXISTING_URL_FILTER_RULE);

    await test.step("a new rule adds a row and saves its cells", async () => {
        const added = requestTo(page, "POST", settingsUrl, "table/row");
        const savedCells: Record<string, string>[] = [];
        const collectCell = (request: Request) => {
            if (isRequestTo(request, "POST", settingsUrl)) {
                savedCells.push(formParams(request));
            }
        };
        page.on("request", collectCell);
        await settings.addURLFilterRule(NEW_RULE);
        page.off("request", collectCell);

        expect(formParams(await added)).toEqual({ name: "URLFilterRules" });
        // active, regex, expression and action, each with the id the new row got
        expect(savedCells.map(({ value }) => value).sort()).toEqual(
            ["0", "false", NEW_RULE, "true"].sort(),
        );
        await settings.expectURLFilterRule(NEW_RULE);
    });

    await test.step("deleting it sends its list index", async () => {
        const deleted = requestTo(page, "DELETE", settingsUrl, "table/row");
        await settings.deleteURLFilterRule(NEW_RULE);
        expect(formParams(await deleted)).toEqual({
            name: "URLFilterRules",
            listIndex: "1",
        });
        await settings.expectNoURLFilterRule(NEW_RULE);
        await settings.expectURLFilterRule(EXISTING_URL_FILTER_RULE);
    });
};

test.describe("13 SEB Settings - Editor", () => {
    test.describe("of an exam template", () => {
        const containerId = EXAM_TEMPLATE_1_CONFIGURATION_NODE.id;
        const settingsUrl = TEMPLATE_SEB_SETTINGS_URL;

        test("A changes on two tabs are saved per value and published", async ({
            page,
            examTemplate,
        }) => {
            const { template } = await installSEBSettingsMocks(page, {
                exam: UPCOMING_EXAM,
                configurationTemplateId: containerId,
            });
            await examTemplate.goto(EXAM_TEMPLATE_1.id);
            await examTemplate.expectExamTemplateTitleVisible(
                EXAM_TEMPLATE_1.name,
            );

            const viewReads: (string | undefined)[] = [];
            const collectViewRead = (request: Request) => {
                if (isRequestTo(request, "GET", settingsUrl)) {
                    viewReads.push(viewTypeOf(request));
                }
            };
            page.on("request", collectViewRead);

            const viewLoaded = requestTo(page, "GET", settingsUrl);
            const settings = await examTemplate.openSEBSettingsDialog();
            expect(viewTypeOf(await viewLoaded)).toBe("GENERAL");
            expect((await viewLoaded).url()).toMatch(
                new RegExp(`/seb-settings/${containerId}\\?`),
            );

            await changeTwoTabs(page, settings, settingsUrl, template);

            // A template's general view read can publish the changes and renew the value ids, so
            // each tab reads its view once, when it opens, and not again after a save.
            page.off("request", collectViewRead);
            expect(viewReads).toEqual(["GENERAL", "EXAM"]);

            await test.step("Save publishes the template's settings", async () => {
                const published = requestTo(
                    page,
                    "POST",
                    settingsUrl,
                    "publish",
                );
                await settings.save();
                expect((await published).url()).toMatch(
                    new RegExp(`/seb-settings/${containerId}/publish$`),
                );
            });

            await test.step("opened again, the dialog shows the published values", async () => {
                await expectTwoTabsChanged(
                    await examTemplate.openSEBSettingsDialog(),
                );
            });
        });

        test("B Cancel undoes the template's changes", async ({
            page,
            examTemplate,
        }) => {
            await installSEBSettingsMocks(page, {
                exam: UPCOMING_EXAM,
                configurationTemplateId: containerId,
            });
            await examTemplate.goto(EXAM_TEMPLATE_1.id);
            const settings = await examTemplate.openSEBSettingsDialog();

            await settings.openTab(en.sebSettings.views.general);
            await settings.setCheckbox(ALLOW_QUIT, false);

            await test.step("Cancel undoes the changes of the template", async () => {
                const undone = requestTo(
                    page,
                    "POST",
                    settingsUrl,
                    "undo-changes",
                );
                await settings.cancel();
                expect((await undone).url()).toMatch(
                    new RegExp(`/seb-settings/${containerId}/undo-changes$`),
                );
            });

            await test.step("opened again, the dialog shows the value before the change", async () => {
                const reopened = await examTemplate.openSEBSettingsDialog();
                await reopened.openTab(en.sebSettings.views.general);
                await reopened.expectCheckbox(ALLOW_QUIT, true);
            });
        });

        test("C a URL filter rule is added and deleted", async ({
            page,
            examTemplate,
        }) => {
            await installSEBSettingsMocks(page, {
                exam: UPCOMING_EXAM,
                configurationTemplateId: containerId,
            });
            await examTemplate.goto(EXAM_TEMPLATE_1.id);
            const settings = await examTemplate.openSEBSettingsDialog();

            await addAndDeleteURLFilterRule(page, settings, settingsUrl);
        });
    });

    test.describe("of an exam", () => {
        const containerId = UPCOMING_EXAM.id;
        const settingsUrl = EXAM_SEB_SETTINGS_URL;

        test("D changes on two tabs and of the URL filter rules are saved and published", async ({
            page,
            exam,
        }) => {
            const { exam: examSettings } = await installSEBSettingsMocks(page, {
                exam: UPCOMING_EXAM,
                configurationTemplateId: EXAM_TEMPLATE_1_CONFIGURATION_NODE.id,
            });
            await exam.goto(containerId);
            await exam.expectExamTitleVisible(UPCOMING_EXAM.quizName);

            const viewLoaded = requestTo(page, "GET", settingsUrl);
            const settings = await exam.openSEBSettingsDialog();
            expect((await viewLoaded).url()).toMatch(
                new RegExp(`/seb-settings/${containerId}\\?viewType=GENERAL$`),
            );

            await changeTwoTabs(page, settings, settingsUrl, examSettings);
            await addAndDeleteURLFilterRule(page, settings, settingsUrl);

            await test.step("Save publishes the exam's settings", async () => {
                const published = requestTo(
                    page,
                    "POST",
                    settingsUrl,
                    "publish",
                );
                await settings.save();
                expect((await published).url()).toMatch(
                    new RegExp(`/seb-settings/${containerId}/publish$`),
                );
            });

            await test.step("opened again, the dialog shows the published values", async () => {
                await expectTwoTabsChanged(await exam.openSEBSettingsDialog());
            });
        });

        test("E Cancel undoes the exam's changes", async ({ page, exam }) => {
            await installSEBSettingsMocks(page, {
                exam: UPCOMING_EXAM,
                configurationTemplateId: EXAM_TEMPLATE_1_CONFIGURATION_NODE.id,
            });
            await exam.goto(containerId);
            const settings = await exam.openSEBSettingsDialog();

            await settings.openTab(en.sebSettings.views.general);
            await settings.setCheckbox(ALLOW_QUIT, false);

            await test.step("Cancel undoes the changes of the exam", async () => {
                const undone = requestTo(
                    page,
                    "POST",
                    settingsUrl,
                    "undo-changes",
                );
                await settings.cancel();
                expect((await undone).url()).toMatch(
                    new RegExp(`/seb-settings/${containerId}/undo-changes$`),
                );
            });

            await test.step("opened again, the dialog shows the value before the change", async () => {
                const reopened = await exam.openSEBSettingsDialog();
                await reopened.openTab(en.sebSettings.views.general);
                await reopened.expectCheckbox(ALLOW_QUIT, true);
            });
        });

        test("F a reopened dialog shows a tab once it read it again, not what an earlier one showed", async ({
            page,
            exam,
        }) => {
            await installSEBSettingsMocks(page, {
                exam: UPCOMING_EXAM,
                configurationTemplateId: EXAM_TEMPLATE_1_CONFIGURATION_NODE.id,
            });
            await exam.goto(containerId);

            await test.step("a text changed on the exam tab is undone by Cancel", async () => {
                const settings = await exam.openSEBSettingsDialog();
                await settings.openTab(en.sebSettings.views.exam);
                await settings.setText(RESTART_EXAM_TEXT, "e2e undone text");
                await settings.cancel();
            });

            await test.step("reopened, a save that ends while the exam tab reads doesn't show the undone text", async () => {
                const releaseSave = await holdNext(
                    page,
                    settingsUrl,
                    (request) => isRequestTo(request, "POST", settingsUrl),
                );
                const isExamViewRead = (request: Request) =>
                    isRequestTo(request, "GET", settingsUrl) &&
                    viewTypeOf(request) === "EXAM";
                const releaseExamRead = await holdNext(
                    page,
                    settingsUrl,
                    isExamViewRead,
                );

                const settings = await exam.openSEBSettingsDialog();
                await settings.openTab(en.sebSettings.views.general);
                const saveSent = requestTo(page, "POST", settingsUrl);
                await settings.changeCheckbox(ALLOW_QUIT, false);
                await saveSent;

                const examRead = page.waitForRequest(isExamViewRead);
                await settings.openTab(en.sebSettings.views.exam);
                await examRead;

                const saved = page.waitForResponse((response) =>
                    isRequestTo(response.request(), "POST", settingsUrl),
                );
                releaseSave();
                await saved;
                releaseExamRead();
                await settings.expectText(RESTART_EXAM_TEXT, "");
            });
        });
    });
});
