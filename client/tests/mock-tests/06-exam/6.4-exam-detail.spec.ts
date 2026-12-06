import type { Request } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import {
    EXAM_TYPE_LABELS,
    formatDateTimeUTC,
    splitSupervisorName,
} from "../../utils/helpers";
import { expect, test } from "../fixtures/table-list-fixtures";
import {
    CLIENT_CONFIGURATIONS,
    DEFAULT_EXAM_CONFIGURATION_NODE,
    EXAM_TEMPLATE_NAMES,
    EXAMS,
    SUPERVISORS,
    UPCOMING_EXAM,
    URL_EXAM,
} from "../mocks/mock-data";
import {
    MONITORED_EXAM,
    MONITORING_CLIENT_GROUPS,
} from "../mocks/monitoring-mock-data.ts";

const ACTIONS = en.examDetail.sidePanel.actions;

const EXAM_CONFIG_MAPPING_URL =
    /\/api\/admin-api\/v1\/exam\/seb-settings\/\d+\/examConfigMapping(?:$|\?)/;
const CONFIGURATION_NODE_URL =
    /\/api\/admin-api\/v1\/configuration-node\/\d+(?:$|\?)/;
const FOLLOWUP_URL = /\/api\/admin-api\/v1\/exam\/\d+\/followup(?:$|\?)/;

// the exam configuration of MONITORED_EXAM, mapped to it by its exam configuration mapping
const EXAM_CONFIGURATION_NODE = {
    id: 9501,
    institutionId: MONITORED_EXAM.institutionId,
    name: "e2e-monitoring-exam-configuration",
    type: "EXAM_CONFIG",
    lastUpdateTime: "2026-11-20T14:05:00.000Z",
    lastUpdateUserName: "msmith (Smith Maria)",
};

const activeConfigurations = CLIENT_CONFIGURATIONS.filter((c) => c.active);

const isRequest = (method: string, path: RegExp) => (request: Request) =>
    request.method() === method && path.test(new URL(request.url()).pathname);

test.describe("06 Exam - Detail", () => {
    test.use({ timezoneId: "UTC" });

    test("A shows the basic settings and the side panel info of the exam", async ({
        exam,
    }) => {
        await test.step("open the detail page of an existing exam", async () => {
            await exam.goto(UPCOMING_EXAM.id);
        });

        await test.step("title and basic settings match the exam", async () => {
            await exam.expectExamTitleVisible(UPCOMING_EXAM.quizName);
            await exam.expectBasicSettings({
                name: UPCOMING_EXAM.quizName,
                startUrl: UPCOMING_EXAM.quiz_start_url,
                start: formatDateTimeUTC(UPCOMING_EXAM.quizStartTime),
                end: formatDateTimeUTC(UPCOMING_EXAM.quizEndTime),
                examType: EXAM_TYPE_LABELS[UPCOMING_EXAM.type],
            });
        });

        await test.step("the side panel shows the status and the template", async () => {
            await exam.expectSidePanelStatus(en.UP_COMING);
            await exam.expectSidePanelTemplate(EXAM_TEMPLATE_NAMES[0].name);
        });
    });

    test("B monitor is only offered for a running exam and opens its monitoring", async ({
        exam,
    }) => {
        await test.step("the up-coming exam has no monitor action", async () => {
            await exam.goto(UPCOMING_EXAM.id);
            await exam.expectSidePanelStatus(en.UP_COMING);
            await expect(exam.monitorAction()).toHaveCount(0);
        });

        await test.step("open the running exam", async () => {
            await exam.goto(MONITORED_EXAM.id);
            await exam.expectSidePanelStatus(en.RUNNING);
        });

        await test.step("monitor opens /monitoring/<id>", async () => {
            await exam.monitorAction().click();
            await expect(exam.page).toHaveURL(
                new RegExp(`/monitoring/${MONITORED_EXAM.id}$`),
            );
        });
    });

    test("C test run switches the exam into test run and back", async ({
        exam,
    }) => {
        const isTestRun = isRequest(
            "POST",
            new RegExp(`/monitoring/testrun/${UPCOMING_EXAM.id}$`),
        );
        await exam.goto(UPCOMING_EXAM.id);

        await test.step("apply test run on the up-coming exam", async () => {
            const request = exam.page.waitForRequest(isTestRun);
            await exam.sidePanelAction(ACTIONS.applyTestRun).click();
            await request;
        });

        await test.step("the request is sent and the status is Test Run", async () => {
            await exam.expectSidePanelStatus(en.TEST_RUN);
            await expect(
                exam.sidePanelAction(ACTIONS.testRunApplied),
            ).toBeVisible();
        });

        await test.step("disable test run sets the status back", async () => {
            const request = exam.page.waitForRequest(isTestRun);
            await exam.sidePanelAction(ACTIONS.testRunApplied).click();
            await request;
            await exam.expectSidePanelStatus(en.UP_COMING);
        });
    });

    test("D SEB lock toggles the SEB restriction", async ({ exam }) => {
        const sebRestriction = new RegExp(
            `/exam/${UPCOMING_EXAM.id}/seb-restriction$`,
        );
        await exam.goto(UPCOMING_EXAM.id);

        await test.step("apply the SEB lock", async () => {
            const request = exam.page.waitForRequest(
                isRequest("PUT", sebRestriction),
            );
            await exam.sidePanelAction(ACTIONS.applySebLock).click();
            await request;
        });

        await test.step("the request is sent and the action shows it as active", async () => {
            await expect(
                exam.sidePanelAction(ACTIONS.sebLockApplied),
            ).toBeVisible();
        });

        await test.step("release the SEB lock again", async () => {
            const request = exam.page.waitForRequest(
                isRequest("DELETE", sebRestriction),
            );
            await exam.sidePanelAction(ACTIONS.sebLockApplied).click();
            await request;
            await expect(
                exam.sidePanelAction(ACTIONS.applySebLock),
            ).toBeVisible();
        });
    });

    test("E delete asks for confirmation and returns to the exam list", async ({
        exam,
        exams,
    }) => {
        await exam.goto(UPCOMING_EXAM.id);

        await test.step("cancelling the delete dialog keeps the exam", async () => {
            await exam.sidePanelAction(ACTIONS.deleteExam).click();
            await exam
                .deleteDialog()
                .getByRole("button", { name: en.general.cancelButton })
                .click();
            await expect(exam.deleteDialog()).toBeHidden();
            await expect(exam.page).toHaveURL(
                new RegExp(`/exam/${UPCOMING_EXAM.id}$`),
            );
        });

        await test.step("confirming sends DELETE for the exam", async () => {
            const request = exam.page.waitForRequest(
                isRequest("DELETE", new RegExp(`/exam/${UPCOMING_EXAM.id}$`)),
            );
            await exam.sidePanelAction(ACTIONS.deleteExam).click();
            await exam
                .deleteDialog()
                .getByRole("button", {
                    name: en.examDetail.deleteDialog.action,
                    exact: true,
                })
                .click();
            await request;
        });

        await test.step("the exam list is shown without the exam", async () => {
            await expect(exam.page).toHaveURL(/\/exam(?:\?|$)/);
            // another up-coming exam is listed, so the list has loaded
            await exams.table.expectRowVisible(EXAMS[1].id);
            await exams.table.expectRowAbsent(UPCOMING_EXAM.id);
        });
    });

    test("F download connection asks for a configuration unless the exam has a default", async ({
        exam,
    }) => {
        const page = exam.page;
        const isDownload = (configurationId: number) =>
            isRequest(
                "GET",
                new RegExp(
                    `/client_configuration/download/${configurationId}$`,
                ),
            );
        // the options of the open select, rendered in an overlay outside the dialog
        const options = page.locator(".v-overlay--active [role='option']");
        await exam.goto(UPCOMING_EXAM.id);

        await test.step("without a default, the dialog lists the connection configurations", async () => {
            await exam.sidePanelAction(ACTIONS.downloadExamConnection).click();
            await exam.connectionDialog().locator(".v-select").click();
            await expect(options).toHaveText(
                activeConfigurations.map((c) => c.name),
            );
        });

        await test.step("confirming a configuration downloads its file", async () => {
            const chosen = activeConfigurations[1];
            await options.filter({ hasText: chosen.name }).click();
            const request = page.waitForRequest(isDownload(chosen.id));
            const download = page.waitForEvent("download");
            await exam
                .connectionDialog()
                .getByRole("button", { name: en.general.downloadButton })
                .click();
            expect(new URL((await request).url()).searchParams.get("id")).toBe(
                String(UPCOMING_EXAM.id),
            );
            expect((await download).suggestedFilename()).toMatch(/\.seb$/);
        });

        await test.step("with a default configuration, the file downloads without the dialog", async () => {
            const defaultConfiguration = activeConfigurations[2];
            await page.route(
                new RegExp(
                    `/api/admin-api/v1/exam/${UPCOMING_EXAM.id}(?:$|\\?)`,
                ),
                (route) =>
                    route.request().method() === "GET"
                        ? route.fulfill({
                              json: {
                                  ...UPCOMING_EXAM,
                                  additionalAttributes: {
                                      DEFAULT_CONNECTION_CONFIGURATION: String(
                                          defaultConfiguration.id,
                                      ),
                                  },
                              },
                          })
                        : route.fallback(),
            );
            await exam.goto(UPCOMING_EXAM.id);

            const request = page.waitForRequest(
                isDownload(defaultConfiguration.id),
            );
            const download = page.waitForEvent("download");
            await exam.sidePanelAction(ACTIONS.downloadExamConnection).click();
            await request;
            await download;
            await expect(exam.connectionDialog()).toBeHidden();
        });
    });

    test("G editing the basic settings saves them and shows the new values", async ({
        exam,
    }) => {
        await exam.goto(UPCOMING_EXAM.id);
        const request = exam.page.waitForRequest(isRequest("PUT", /\/exam$/));

        await test.step("open the basic settings edit dialog", async () => {
            await exam.expectBasicSettingText(
                en.examDetail.info.type,
                EXAM_TYPE_LABELS.BYOD,
            );
        });

        await test.step("change the type and save", async () => {
            await exam.changeExamType(EXAM_TYPE_LABELS.MANAGED);
        });

        await test.step("the request carries the new type and the box shows it", async () => {
            expect((await request).postDataJSON()).toMatchObject({
                id: UPCOMING_EXAM.id,
                type: "MANAGED",
            });
            await exam.expectBasicSettingText(
                en.examDetail.info.type,
                EXAM_TYPE_LABELS.MANAGED,
            );
        });
    });

    test("H client groups and SEB keys are shown and the SEB keys can be edited", async ({
        exam,
    }) => {
        const keys = en.examDetail.boxes.sebKeys;
        await exam.goto(MONITORED_EXAM.id);

        await test.step("the client groups table lists the groups of the exam", async () => {
            for (const group of MONITORING_CLIENT_GROUPS) {
                await exam.expectClientGroupRowVisible(
                    group.name,
                    en.clientGroups.fields.type.types.IP_V4_RANGE,
                );
            }
        });

        await test.step("the SEB keys box shows the keys", async () => {
            await exam.expectBasicSettingText(
                keys.configKey,
                `config-key-${MONITORED_EXAM.id}`,
            );
            await exam.expectBasicSettingText(
                keys.browserExamKey,
                `browser-exam-key-${MONITORED_EXAM.id}`,
            );
        });

        await test.step("editing the SEB keys saves them with the other properties, and the box shows the new values", async () => {
            const request = exam.page.waitForRequest(
                isRequest(
                    "POST",
                    new RegExp(`/exam/${MONITORED_EXAM.id}/seb-restriction$`),
                ),
            );
            await exam.setBrowserExamKeys("new-browser-exam-key");
            expect((await request).postDataJSON()).toMatchObject({
                browserExamKeys: ["new-browser-exam-key"],
                additionalProperties: { "mock-property": "kept" },
            });
            await exam.expectBasicSettingText(
                keys.browserExamKey,
                "new-browser-exam-key",
            );
        });
    });

    test("I editing the supervisors saves the new list", async ({ exam }) => {
        const [current, added] = [SUPERVISORS[0], SUPERVISORS[1]].map((s) => ({
            ...splitSupervisorName(s.name),
            modelId: s.modelId,
        }));
        await exam.goto(UPCOMING_EXAM.id);
        await exam.expectSupervisorRowVisible(
            current.username,
            current.fullName,
        );
        const request = exam.page.waitForRequest(isRequest("PUT", /\/exam$/));

        await test.step("open the supervisors edit dialog", async () => {
            await expect(
                exam.page.getByRole("button", {
                    name: en.boxSupervisors.dialogTitle,
                }),
            ).toBeEnabled();
        });

        await test.step("add a second supervisor and save", async () => {
            await exam.addSupervisors([added.username]);
        });

        await test.step("the request carries both supervisors and the table lists them", async () => {
            expect((await request).postDataJSON().supporter).toEqual([
                current.modelId,
                added.modelId,
            ]);
            await exam.expectSupervisorRowVisible(
                current.username,
                current.fullName,
            );
            await exam.expectSupervisorRowVisible(
                added.username,
                added.fullName,
            );
        });
    });

    test("J client groups can be added and deleted", async ({ exam }) => {
        const group = {
            name: "Room E 12",
            ipRangeStart: "10.1.12.1",
            ipRangeEnd: "10.1.12.200",
        };
        const groupType = en.clientGroups.fields.type.types.IP_V4_RANGE;
        await exam.goto(UPCOMING_EXAM.id);
        let request = exam.page.waitForRequest(
            isRequest("POST", /\/client-group$/),
        );

        await test.step("add an IP range group", async () => {
            await exam.addIPRangeGroup(group);
        });

        await test.step("the create request is sent and the group is listed", async () => {
            const body = new URLSearchParams((await request).postData() ?? "");
            expect(body.get("examId")).toBe(String(UPCOMING_EXAM.id));
            expect(body.get("name")).toBe(group.name);
            expect(body.get("ipRangeStart")).toBe(group.ipRangeStart);
            expect(body.get("ipRangeEnd")).toBe(group.ipRangeEnd);
            await exam.expectClientGroupRowVisible(group.name, groupType);
        });

        await test.step("delete the group and confirm", async () => {
            request = exam.page.waitForRequest(
                isRequest("DELETE", /\/client-group\/\d+$/),
            );
            await exam.deleteClientGroup(group.name);
        });

        await test.step("the delete request is sent and the group is gone", async () => {
            await request;
            await expect(
                exam.tableRow(
                    exam.crudTable(en.clientGroups.entityNamePlural),
                    group.name,
                ),
            ).toHaveCount(0);
        });
    });

    test("K an exam with a URL can change its name and URL in the basic settings", async ({
        exam,
    }) => {
        const newName = "e2e URL exam renamed";
        const newUrl = "https://example.org/e2e-renamed";
        const request = exam.page.waitForRequest(isRequest("PUT", /\/exam$/));

        await test.step("open the basic settings of an exam without assessment tool", async () => {
            await exam.goto(URL_EXAM.id);
            await exam.expectBasicSettingText(
                en.examDetail.info.url,
                URL_EXAM.quiz_start_url,
            );
        });

        await test.step("change name and URL and save", async () => {
            await exam.changeNameAndUrl(newName, newUrl);
        });

        await test.step("the request carries the new values and the box shows them", async () => {
            const body = (await request).postDataJSON();
            expect(body.quizName).toBe(newName);
            expect(body.additionalAttributes.quiz_start_url).toBe(newUrl);
            await exam.expectBasicSettingText(en.examDetail.info.name, newName);
            await exam.expectBasicSettingText(en.examDetail.info.url, newUrl);
        });
    });

    test("L a finished and an archived exam only offer the actions their status allows", async ({
        exam,
    }) => {
        const finished = EXAMS.find((e) => e.status === "FINISHED");
        const archived = EXAMS.find((e) => e.status === "ARCHIVED");
        if (!finished || !archived) {
            throw new Error(
                "the mock data needs a finished and an archived exam",
            );
        }

        await test.step("the finished exam cannot apply a test run and has no monitor action", async () => {
            await exam.goto(finished.id);
            await expect(
                exam.sidePanelAction(ACTIONS.applyTestRun),
            ).toBeDisabled();
            await expect(exam.monitorAction()).toHaveCount(0);
        });

        await test.step("the archived exam can not edit the basic settings", async () => {
            // the archived exam of the mock data is excluded from deletion, which M covers
            await exam.page.route(
                new RegExp(`/api/admin-api/v1/exam/${archived.id}(?:$|\\?)`),
                (route) =>
                    route.request().method() === "GET"
                        ? route.fulfill({
                              json: { ...archived, excludeFromDeletion: false },
                          })
                        : route.fallback(),
            );
            await exam.goto(archived.id);
            await exam.expectEditButtonDisabled(
                en.examDetail.boxes.basicSettings.title,
            );
        });

        await test.step("the archived exam can still be deleted", async () => {
            await expect(
                exam.sidePanelAction(ACTIONS.deleteExam),
            ).toBeEnabled();
        });
    });

    test("M an exam excluded from deletion can not be deleted", async ({
        exam,
    }) => {
        const excluded = EXAMS.find(
            (e) => "excludeFromDeletion" in e && e.excludeFromDeletion,
        );
        if (!excluded) {
            throw new Error(
                "the mock data needs an exam excluded from deletion",
            );
        }

        await test.step("open an exam excluded from deletion", async () => {
            await exam.goto(excluded.id);
        });

        await test.step("the delete action is disabled", async () => {
            await expect(
                exam.sidePanelAction(ACTIONS.deleteExam),
            ).toBeDisabled();
        });
    });

    test("N the SEB settings and SEB keys boxes show who last changed the exam configuration", async ({
        exam,
    }) => {
        const page = exam.page;
        await page.route(EXAM_CONFIG_MAPPING_URL, (route) =>
            route.fulfill({
                json: {
                    id: 1,
                    institutionId: MONITORED_EXAM.institutionId,
                    examId: MONITORED_EXAM.id,
                    configurationNodeId: EXAM_CONFIGURATION_NODE.id,
                },
            }),
        );
        await page.route(CONFIGURATION_NODE_URL, (route) =>
            route.fulfill({ json: EXAM_CONFIGURATION_NODE }),
        );

        const lookup = page.waitForRequest(
            isRequest(
                "GET",
                new RegExp(
                    `/configuration-node/${EXAM_CONFIGURATION_NODE.id}$`,
                ),
            ),
        );
        await exam.goto(MONITORED_EXAM.id);
        await lookup;

        const lastModified = `${EXAM_CONFIGURATION_NODE.lastUpdateUserName} - ${formatDateTimeUTC(EXAM_CONFIGURATION_NODE.lastUpdateTime)}`;
        await exam.expectLastModified(
            en.examDetail.boxes.sebSettings.title,
            lastModified,
        );
        await exam.expectLastModified(
            en.examDetail.boxes.sebKeys.title,
            lastModified,
        );
    });

    test("O a consecutive exam is chosen from the offered exams and shown", async ({
        exam,
    }) => {
        const followup = EXAMS[2];
        await exam.page.route(FOLLOWUP_URL, (route) =>
            route.fulfill({
                json: [
                    {
                        entityType: "EXAM",
                        modelId: String(followup.id),
                        name: followup.quizName,
                    },
                ],
            }),
        );
        await exam.goto(UPCOMING_EXAM.id);
        const request = exam.page.waitForRequest(isRequest("PUT", /\/exam$/));

        await test.step("choose the offered exam in the basic settings", async () => {
            await exam.editBasicSettings({
                consecutiveExamName: followup.quizName,
            });
        });

        await test.step("the request carries its id and the box shows its name", async () => {
            expect((await request).postDataJSON()).toMatchObject({
                id: UPCOMING_EXAM.id,
                followupId: followup.id,
            });
            await exam.expectBasicSettingText(
                en.examDetail.info.consecutiveExam,
                followup.quizName,
            );
        });
    });

    test("P the encryption password is saved on the exam configuration mapping", async ({
        exam,
    }) => {
        const encryptPassword = "e2e-encrypt";
        await exam.goto(UPCOMING_EXAM.id);
        const request = exam.page.waitForRequest(
            isRequest("PUT", /\/exam-configuration-map$/),
        );

        await test.step("set the password in the basic settings", async () => {
            await exam.editBasicSettings({ encryptPassword });
        });

        await test.step("the mapping is saved with the password twice and the box shows it", async () => {
            expect((await request).postDataJSON()).toMatchObject({
                examId: UPCOMING_EXAM.id,
                configurationNodeId: DEFAULT_EXAM_CONFIGURATION_NODE.id,
                encryptSecret: encryptPassword,
                confirm_encrypt_secret: encryptPassword,
            });
            await exam.expectPasswordSettingText(
                en.examDetail.info.encryptPassword,
                encryptPassword,
            );
        });
    });

    test("Q switching screen proctoring on activates it for the exam", async ({
        exam,
    }) => {
        const label = en.screenProctoring.enabled.label;
        await exam.goto(UPCOMING_EXAM.id);
        await exam.expectBasicSettingFlag(label, false);
        const request = exam.page.waitForRequest(
            isRequest(
                "POST",
                new RegExp(
                    `/exam/${UPCOMING_EXAM.id}/screen-proctoring/activation$`,
                ),
            ),
        );

        await test.step("switch screen proctoring on in the basic settings", async () => {
            await exam.editBasicSettings({ screenProctoring: true });
        });

        await test.step("the activation is requested and the box shows it on", async () => {
            expect(
                new URL((await request).url()).searchParams.get(
                    "enableScreenProctoring",
                ),
            ).toBe("true");
            await exam.expectBasicSettingFlag(label, true);
        });
    });
});
