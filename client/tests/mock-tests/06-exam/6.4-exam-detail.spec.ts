import type { Request } from "@playwright/test";

import { ErrorCode } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import en from "@/i18n/locales/en.json" with { type: "json" };

import type { ClientGroupInput } from "../../shared/page-models/widgets/client-groups-table.model.ts";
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
const SEB_SETTINGS = en.examDetail.boxes.sebSettings;

const EXAM_CONFIG_MAPPING_URL =
    /\/api\/admin-api\/v1\/exam\/seb-settings\/\d+\/examConfigMapping(?:$|\?)/;
const CONFIGURATION_NODE_URL =
    /\/api\/admin-api\/v1\/configuration-node\/\d+(?:$|\?)/;
const FOLLOWUP_URL = /\/api\/admin-api\/v1\/exam\/\d+\/followup(?:$|\?)/;
const ACTIVE_SEB_CLIENTS_URL =
    /\/api\/admin-api\/v1\/exam\/seb-settings\/\d+\/active-seb-clients(?:$|\?)/;
const ACTIVE_CONFIGURATIONS_URL =
    /\/api\/admin-api\/v1\/client_configuration\/active(?:$|\?)/;
const CONNECTION_DOWNLOAD_URL =
    /\/api\/admin-api\/v1\/client_configuration\/download\/\d+(?:$|\?)/;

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
            for (const { name, typeValue } of MONITORING_CLIENT_GROUPS) {
                const [ipRangeStart, ipRangeEnd] = typeValue.split(" - ");
                await exam.clientGroups.expectRow({
                    type: "IP_V4_RANGE",
                    name,
                    ipRangeStart,
                    ipRangeEnd,
                });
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
            type: "IP_V4_RANGE",
            name: "Room E 12",
            ipRangeStart: "10.1.12.1",
            ipRangeEnd: "10.1.12.200",
        } satisfies ClientGroupInput;
        await exam.goto(UPCOMING_EXAM.id);
        let request = exam.page.waitForRequest(
            isRequest("POST", /\/client-group$/),
        );

        await test.step("add an IP range group", async () => {
            await exam.clientGroups.add(group);
        });

        await test.step("the create request is sent and the group is listed", async () => {
            const body = new URLSearchParams((await request).postData() ?? "");
            expect(body.get("examId")).toBe(String(UPCOMING_EXAM.id));
            expect(body.get("name")).toBe(group.name);
            expect(body.get("ipRangeStart")).toBe(group.ipRangeStart);
            expect(body.get("ipRangeEnd")).toBe(group.ipRangeEnd);
            await exam.clientGroups.expectRow(group);
        });

        await test.step("delete the group and confirm", async () => {
            request = exam.page.waitForRequest(
                isRequest("DELETE", /\/client-group\/\d+$/),
            );
            await exam.clientGroups.delete(group.name);
        });

        await test.step("the delete request is sent and the group is gone", async () => {
            await request;
            await exam.clientGroups.expectRowAbsent(group.name);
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

    test("R a client group can be edited", async ({ exam }) => {
        const group = {
            type: "IP_V4_RANGE",
            name: "Room E 13",
            ipRangeStart: "10.1.13.1",
            ipRangeEnd: "10.1.13.100",
        } satisfies ClientGroupInput;
        const edited = {
            ...group,
            name: "Room F 14",
            ipRangeEnd: "10.1.14.100",
        } satisfies ClientGroupInput;
        await exam.goto(UPCOMING_EXAM.id);
        await exam.clientGroups.add(group);
        const request = exam.page.waitForRequest(
            isRequest("PUT", /\/client-group$/),
        );

        await test.step("change the name and the IP range of the group", async () => {
            await exam.clientGroups.edit(group.name, edited);
        });

        await test.step("the whole group is sent and the table shows the new values", async () => {
            expect((await request).postDataJSON()).toMatchObject({
                examId: UPCOMING_EXAM.id,
                name: edited.name,
                type: edited.type,
                ipRangeStart: edited.ipRangeStart,
                ipRangeEnd: edited.ipRangeEnd,
            });
            await exam.clientGroups.expectRow(edited);
            await exam.clientGroups.expectRowAbsent(group.name);
            await exam.clientGroups.expectEditDialogValues(edited);
        });
    });

    test("S with screen proctoring on, the screen-proctored groups are applied to the exam", async ({
        exam,
    }) => {
        const page = exam.page;
        const fallbackGroupName = "e2e mocked fallback room";
        const roomA = {
            type: "IP_V4_RANGE",
            name: "Room SP A",
            ipRangeStart: "10.1.20.1",
            ipRangeEnd: "10.1.20.50",
            screenProctoringEnabled: true,
        } satisfies ClientGroupInput;
        const macs = {
            type: "CLIENT_OS",
            name: "Screen-proctored Macs",
            clientOS: "MAC_OS",
            screenProctoringEnabled: true,
        } satisfies ClientGroupInput;
        const isApply = isRequest(
            "POST",
            new RegExp(
                `/exam/${UPCOMING_EXAM.id}/screen-proctoring/apply-groups$`,
            ),
        );
        // the ids of the screen-proctored groups an apply request sends
        const appliedGroupIds = (request: Request) =>
            (
                new URL(request.url()).searchParams.get(
                    "spsSEBGroupsSelection",
                ) ?? ""
            )
                .split(",")
                .filter((id) => id !== "")
                .map(Number)
                .sort((a, b) => a - b);
        const createdId = async (request: Request) => {
            const response = await request.response();
            if (!response) {
                throw new Error(`No response to ${request.url()}`);
            }
            return Number((await response.json()).id);
        };

        await page.route(
            new RegExp(`/api/admin-api/v1/exam/${UPCOMING_EXAM.id}(?:$|\\?)`),
            (route) =>
                route.request().method() === "GET"
                    ? route.fulfill({
                          json: {
                              ...UPCOMING_EXAM,
                              additionalAttributes: {
                                  enableScreenProctoring: "true",
                                  spsCollectingGroupName: fallbackGroupName,
                              },
                          },
                      })
                    : route.fallback(),
        );
        await exam.goto(UPCOMING_EXAM.id);

        await test.step("the table lists the fallback group of screen proctoring", async () => {
            await exam.clientGroups.expectFallbackRow(fallbackGroupName);
        });

        let roomAId = 0;
        let macsId = 0;

        await test.step("a new screen-proctored group is applied after its create", async () => {
            const create = page.waitForRequest(
                isRequest("POST", /\/client-group$/),
            );
            const apply = page.waitForRequest(isApply);
            await exam.clientGroups.add(roomA);
            roomAId = await createdId(await create);
            expect(appliedGroupIds(await apply)).toEqual([roomAId]);
            await exam.clientGroups.expectRow(roomA);
        });

        await test.step("a second one is applied together with the first", async () => {
            const create = page.waitForRequest(
                isRequest("POST", /\/client-group$/),
            );
            const apply = page.waitForRequest(isApply);
            await exam.clientGroups.add(macs);
            macsId = await createdId(await create);
            expect(appliedGroupIds(await apply)).toEqual(
                [roomAId, macsId].sort((a, b) => a - b),
            );
            await exam.clientGroups.expectRow(macs);
        });

        await test.step("switching a group off applies the others only", async () => {
            const edited = { ...roomA, screenProctoringEnabled: false };
            const apply = page.waitForRequest(isApply);
            await exam.clientGroups.edit(roomA.name, edited);
            expect(appliedGroupIds(await apply)).toEqual([macsId]);
            await exam.clientGroups.expectRow(edited);
        });

        await test.step("deleting a screen-proctored group applies the rest", async () => {
            const apply = page.waitForRequest(isApply);
            await exam.clientGroups.delete(macs.name);
            expect(appliedGroupIds(await apply)).toEqual([]);
            await exam.clientGroups.expectRowAbsent(macs.name);
            await exam.clientGroups.expectFallbackRow(fallbackGroupName);
        });
    });

    test("T the SEB settings can only be viewed while SEB clients are connected to the exam", async ({
        exam,
    }) => {
        const page = exam.page;
        const isActiveClientsLookup = isRequest(
            "GET",
            new RegExp(
                `/exam/seb-settings/${UPCOMING_EXAM.id}/active-seb-clients$`,
            ),
        );

        await test.step("without connected SEB clients, the SEB settings can be edited", async () => {
            const lookup = page.waitForRequest(isActiveClientsLookup);
            await exam.goto(UPCOMING_EXAM.id);
            await (await lookup).response();
            await exam.expectBoxButtonVisible(SEB_SETTINGS.edit);
        });

        // the dialog's notice is covered by the full 6.4 O: its SEB settings aren't mocked
        await test.step("with connected SEB clients, they can only be viewed", async () => {
            await page.route(ACTIVE_SEB_CLIENTS_URL, (route) =>
                route.fulfill({ json: 2 }),
            );
            await exam.goto(UPCOMING_EXAM.id);
            await exam.expectBoxButtonVisible(SEB_SETTINGS.view);
        });
    });

    test("U a failing connection download shows an error", async ({ exam }) => {
        const page = exam.page;
        await page.route(CONNECTION_DOWNLOAD_URL, (route) =>
            route.fulfill({
                status: 400,
                json: [
                    {
                        messageCode: ErrorCode.ILLEGAL_API_ARGUMENT,
                        systemMessage: "Download failed (forced by Playwright)",
                    },
                ],
            }),
        );
        await exam.goto(UPCOMING_EXAM.id);

        await exam.startConnectionDownload(activeConfigurations[0].name);

        await expect(
            page.locator(".v-snackbar__content").first(),
        ).toContainText(
            en.examDetail.sidePanel.errors.downloadExamConnectionFailed,
        );
    });

    test("V the download dialog offers the connection configurations beyond the backend's first page", async ({
        exam,
    }) => {
        const page = exam.page;
        // more than the backend's default page of 10
        const configurations = Array.from({ length: 12 }, (_, index) => ({
            ...activeConfigurations[0],
            id: 9101 + index,
            name: `e2e-download-configuration-${String(index + 1).padStart(2, "0")}`,
        }));
        const beyondFirstPage = configurations[configurations.length - 1];
        // pages like the backend: 10 rows unless the request asks for more
        await page.route(ACTIVE_CONFIGURATIONS_URL, (route) => {
            const pageSize = Number(
                new URL(route.request().url()).searchParams.get("page_size") ??
                    10,
            );
            return route.fulfill({
                json: {
                    number_of_pages: Math.ceil(
                        configurations.length / pageSize,
                    ),
                    page_number: 1,
                    page_size: pageSize,
                    content: configurations.slice(0, pageSize),
                },
            });
        });
        await exam.goto(UPCOMING_EXAM.id);

        const request = page.waitForRequest(
            isRequest(
                "GET",
                new RegExp(
                    `/client_configuration/download/${beyondFirstPage.id}$`,
                ),
            ),
        );
        await exam.startConnectionDownload(beyondFirstPage.name);

        await request;
    });

    test("W a failing active SEB client lookup shows an error instead of the SEB settings button", async ({
        exam,
    }) => {
        await exam.page.route(ACTIVE_SEB_CLIENTS_URL, (route) =>
            route.fulfill({
                status: 500,
                json: {
                    message: "Internal Server Error (forced by Playwright)",
                },
            }),
        );
        await exam.goto(UPCOMING_EXAM.id);

        // the query retries once before the error is shown
        await exam.expectBoxError(SEB_SETTINGS.title);
        await exam.expectBoxButtonHidden(SEB_SETTINGS.edit);
        await exam.expectBoxButtonHidden(SEB_SETTINGS.view);
    });
});
