import type { Page } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };
import { CONNECTION_CONFIG_FIELD } from "@/pages/(app)/connection-configuration/connectionConfigurationFormConfig.ts";
import { MonitoringBulkActionEnum } from "@/pages/(app)/monitoring/[examId]/client/types.ts";
import { USER_ACCOUNT_FIELD } from "@/pages/(app)/user-account/userAccountFormConfig.ts";

import {
    connectionConfigurationByIdRequest,
    EDIT_CONFIG_ID,
} from "../../shared/page-models/models/connection-configuration/connection-configuration-edit.model.ts";
import {
    EDIT_USER_UUID,
    USER_ACCOUNT_SAVE_REQUEST,
    userAccountByIdRequest,
} from "../../shared/page-models/models/user-account/user-account-edit.model.ts";
import type { ClientGroupInput } from "../../shared/page-models/widgets/client-groups-table.model.ts";
import { ErrorStateModel } from "../../shared/page-models/widgets/error-state.model.ts";
import { EXAM_TYPE_LABELS } from "../../utils/helpers";
import { expectNoRequest } from "../../utils/networkAssertions";
import { expect, test } from "../fixtures/table-list-fixtures";
import { getOnly, json } from "../mocks/mock-backend";
import {
    EXAM_TEMPLATE_1_CONFIGURATION_NODE,
    EXAM_TEMPLATES,
    GUI_ABILITIES,
    UPCOMING_EXAM,
} from "../mocks/mock-data";
import {
    toCompactConnection,
    toSingleConnection,
} from "../mocks/monitoring-mock-backend.ts";
import {
    CLIENT_STATUS,
    MONITORED_EXAM_ID,
    MONITORING_CONNECTIONS,
    NOTIFICATION_FLAGS,
} from "../mocks/monitoring-mock-data.ts";
import { installSEBSettingsMocks } from "../mocks/seb-settings-mock-backend.ts";

// SEB Server runs at many institutions, with data we can't see: some of it is older than
// today's validation, and a newer backend sends values this GUI doesn't know. The GUI shows
// what it can read, says what it can't, and never writes back what it couldn't read.

const EXAM_LIST_REQUEST = /\/api\/admin-api\/v1\/exam(?:$|\?)/;
const EXAM_REQUEST = new RegExp(
    `/api/admin-api/v1/exam/${UPCOMING_EXAM.id}(?:$|\\?)`,
);
const GUI_ABILITIES_REQUEST =
    /\/api\/admin-api\/v1\/useraccount\/me\/gui-abilities(?:$|\?)/;

const EXAM_TEMPLATE_LIST_REQUEST =
    /\/api\/admin-api\/v1\/exam-template(?:$|\?)/;

const CLIENT_GROUPS_REQUEST = /\/api\/admin-api\/v1\/client-group(?:$|\?)/;

const MONITORING_LIST_REQUEST = /\/api\/admin-api\/v1\/monitoring(?:$|\?)/;
const MONITORING_CLIENTS_REQUEST =
    /\/api\/admin-api\/v1\/monitoring\/connections\/\d+(?:$|\?)/;
const FINISHED_EXAMS_REQUEST =
    /\/api\/admin-api\/v1\/monitoring\/finishedexams(?:$|\?)/;
const singleConnectionRequest = (connectionToken: string) =>
    new RegExp(`/api/admin-api/v1/monitoring/\\d+/${connectionToken}(?:$|\\?)`);
const pendingNotificationsRequest = (connectionToken: string) =>
    new RegExp(
        `/api/admin-api/v1/monitoring/\\d+/notification/${connectionToken}(?:$|\\?)`,
    );
const CLIENT_LOGS_REQUEST =
    /\/api\/admin-api\/v1\/seb-client-event\/search(?:$|\?)/;

const UNKNOWN_STATUS_EXAM_ID = 9902;
const NEW_TYPE_TEMPLATE_ID = 9903;

const existingUser = {
    uuid: EDIT_USER_UUID,
    institutionId: 11,
    name: "Editme",
    surname: "e2e-tolerant-reads",
    username: "e2e-tolerant-reads",
    email: "e2e-tolerant-reads@example.com",
    active: true,
    language: "en",
    timezone: "UTC",
    userRoles: ["EXAM_ADMIN", "EXAM_SUPPORTER"],
};

const unknownValue = (value: string) =>
    en.general.unknownValue.replace("{value}", value);

const serve = (page: Page, url: RegExp, body: unknown) =>
    page.route(
        url,
        getOnly((route) => json(route, body)),
    );

const clipboardText = (page: Page) =>
    page.evaluate(() => navigator.clipboard.readText());

test.describe("12 Tolerant reads", () => {
    // these specs serve such data on purpose
    test.use({
        allowWireWarnings: true,
        permissions: ["clipboard-read", "clipboard-write"],
        timezoneId: "UTC",
    });

    test("A a list shows the rows it can read and says which it skipped", async ({
        exams,
    }) => {
        const overlongName = `e2e-tolerant-reads-${"x".repeat(260)}`;
        await serve(exams.page, EXAM_LIST_REQUEST, {
            number_of_pages: 1,
            page_number: 1,
            page_size: 10,
            complete: true,
            content: [
                { ...UPCOMING_EXAM, quizName: overlongName },
                {
                    ...UPCOMING_EXAM,
                    id: UNKNOWN_STATUS_EXAM_ID,
                    quizName: "e2e-tolerant-reads-paused",
                    status: "PAUSED",
                },
                {
                    ...UPCOMING_EXAM,
                    id: undefined,
                    quizName: "e2e-tolerant-reads-no-id",
                },
            ],
        });

        await exams.goto();

        await test.step("a name longer than today's limit is shown", async () => {
            await expect(
                exams.table.cell(UPCOMING_EXAM.id, "quizName"),
            ).toContainText(overlongName);
        });

        await test.step("a status this GUI doesn't know is shown as unknown", async () => {
            await expect(
                exams.table.cell(UNKNOWN_STATUS_EXAM_ID, "status"),
            ).toHaveText(unknownValue("PAUSED"));
        });

        await test.step("the row without an id is skipped, and the list says so", async () => {
            await expect(exams.table.skippedRowsNotice).toContainText(
                en.errors.backend.unreadable.skippedRows.split(" | ")[1],
            );
            await exams.table.skippedRowsCopyButton.click();
            await expect
                .poll(() => clipboardText(exams.page))
                .toContain("row 2, entry unknown");
            await expect
                .poll(() => clipboardText(exams.page))
                .toContain("id: Exam response is missing its id");
        });
    });

    test("B an exam without a status is shown with markers, announced once, and its saves are blocked", async ({
        exam,
    }) => {
        // the first read, then a refetch that names the exam differently, so the page shows when
        // it read the refetch
        const refetchedName = "e2e-tolerant-reads-refetched";
        let reads = 0;
        await exam.page.route(
            EXAM_REQUEST,
            getOnly((route) => {
                reads += 1;
                return json(route, {
                    ...UPCOMING_EXAM,
                    status: undefined,
                    quizName:
                        reads === 1 ? UPCOMING_EXAM.quizName : refetchedName,
                });
            }),
        );
        const contactAdministrator =
            en.invalidValues.tooltips.contactAdministrator
                .split(" | ")[0]
                .replace("{fields}", en.examDetail.info.status);

        await exam.goto(UPCOMING_EXAM.id);

        await test.step("the exam is shown, its status as missing with a marker", async () => {
            await exam.expectExamTitleVisible(UPCOMING_EXAM.quizName);
            await exam.expectBasicSettingText(
                en.examDetail.info.type,
                EXAM_TYPE_LABELS.BYOD,
            );
            await exam.expectInvalidSidePanelStatus(
                en.invalidValues.missing,
                en.invalidValues.marker.missing,
            );
        });

        await test.step("a toast names the invalid status", async () => {
            await expect(exam.invalidValuesToast()).toContainText(
                en.invalidValues.toast.text
                    .replace("{entity}", en.invalidValues.entities.exam)
                    .replace("{name}", UPCOMING_EXAM.quizName)
                    .replace("{fields}", en.examDetail.info.status),
            );
        });

        await test.step("a refetch doesn't announce the invalid values again", async () => {
            // what TanStack Query takes for the window regaining focus
            await exam.page.evaluate(() =>
                window.dispatchEvent(new Event("visibilitychange")),
            );
            await exam.expectExamTitleVisible(refetchedName);
            await expect(exam.invalidValuesToast()).toHaveCount(1);
        });

        await test.step("Copy details copies the request, the entry and the issue", async () => {
            await exam
                .invalidValuesToast()
                .getByRole("button", {
                    name: en.errors.backend.unexpected.copyAction,
                })
                .click();
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain("status: Exam response is missing its status");
            const report = await clipboardText(exam.page);
            expect(report).toContain(`Entity:  ${UPCOMING_EXAM.id}`);
            expect(report).toMatch(
                new RegExp(`Request: GET \\S*/exam/${UPCOMING_EXAM.id}`),
            );
        });

        await test.step("Basic Settings and Supervisors can't save, and say whom to ask", async () => {
            for (const label of [
                en.examDetail.boxes.basicSettings.title,
                en.boxSupervisors.dialogTitle,
            ]) {
                await exam.expectEditButtonDisabled(label);
                await exam.expectEditButtonTooltip(label, contactAdministrator);
            }
        });

        await test.step("no action that depends on the status is offered", async () => {
            for (const action of [
                en.examDetail.sidePanel.actions.applyTestRun,
                en.examDetail.sidePanel.actions.applySebLock,
                en.examDetail.sidePanel.actions.downloadExamConnection,
                en.examDetail.sidePanel.actions.deleteExam,
            ]) {
                await expect(exam.sidePanelAction(action)).toBeDisabled();
            }
            await expect(exam.monitorAction()).toHaveCount(0);
        });
    });

    test("C an exam type this GUI doesn't know is shown, and a save asks for a known one", async ({
        exam,
    }) => {
        await serve(exam.page, EXAM_REQUEST, {
            ...UPCOMING_EXAM,
            type: "NEW_TYPE",
        });

        await exam.goto(UPCOMING_EXAM.id);

        await test.step("the basic settings show the type as unknown, with a marker", async () => {
            await exam.expectInvalidBasicSetting(
                en.examDetail.info.type,
                unknownValue("NEW_TYPE"),
                en.invalidValues.marker.unknown,
            );
        });

        await test.step("the supervisors can't be edited, their save would send the type back", async () => {
            await exam.expectEditButtonDisabled(en.boxSupervisors.dialogTitle);
            await exam.expectEditButtonTooltip(
                en.boxSupervisors.dialogTitle,
                en.invalidValues.tooltips.fixElsewhere
                    .split(" | ")[0]
                    .replace("{fields}", en.examDetail.info.type)
                    .replace("{box}", en.examDetail.boxes.basicSettings.title),
            );
        });

        await test.step("the basic settings ask for a known type before saving", async () => {
            const dialog = await exam.openEditDialog(
                en.examDetail.boxes.basicSettings.title,
            );
            await expect(dialog).toContainText(
                en.general.unknownValueToReplace.replace("{value}", "NEW_TYPE"),
            );
            await dialog
                .getByRole("button", { name: en.general.cancelButton })
                .click();
            await expect(dialog).toBeHidden();
        });

        await test.step("with a known type, the exam saves", async () => {
            const request = exam.page.waitForRequest(
                (candidate) =>
                    candidate.method() === "PUT" &&
                    EXAM_LIST_REQUEST.test(candidate.url()),
            );
            await exam.changeExamType(EXAM_TYPE_LABELS.MANAGED);
            expect((await request).postDataJSON()).toMatchObject({
                id: UPCOMING_EXAM.id,
                type: "MANAGED",
            });
        });
    });

    test("D a user account with an old over-long name and invalid email loads, and the form flags them", async ({
        userAccountEdit,
    }) => {
        const page = userAccountEdit.page;
        const overlongName = "x".repeat(300);
        await serve(page, userAccountByIdRequest(EDIT_USER_UUID), {
            ...existingUser,
            name: overlongName,
            email: "not-an-email",
        });

        await userAccountEdit.goto();
        await userAccountEdit
            .field(USER_ACCOUNT_FIELD.name)
            .expectValue(overlongName);
        await userAccountEdit
            .field(USER_ACCOUNT_FIELD.email)
            .expectValue("not-an-email");

        await expectNoRequest({
            page,
            method: "PUT",
            urlRegex: USER_ACCOUNT_SAVE_REQUEST,
            action: async () => {
                await userAccountEdit
                    .field(USER_ACCOUNT_FIELD.surname)
                    .set("e2e-tolerant-reads-changed");
                await userAccountEdit.submit();
                await userAccountEdit
                    .field(USER_ACCOUNT_FIELD.name)
                    .expectError();
                await userAccountEdit
                    .field(USER_ACCOUNT_FIELD.email)
                    .expectError();
            },
        });
    });

    test("E a user account with a role this GUI doesn't know is read-only", async ({
        userAccountEdit,
    }) => {
        const page = userAccountEdit.page;
        await serve(page, userAccountByIdRequest(EDIT_USER_UUID), {
            ...existingUser,
            userRoles: [...existingUser.userRoles, "AUDITOR"],
        });

        await userAccountEdit.gotoReadOnly();

        await userAccountEdit.expectReadOnlyWithUnknownRole("AUDITOR");
        await userAccountEdit
            .field(USER_ACCOUNT_FIELD.surname)
            .expectValue(existingUser.surname);
    });

    test("F abilities this GUI doesn't know don't lock the user out", async ({
        exams,
    }) => {
        await serve(exams.page, GUI_ABILITIES_REQUEST, {
            ...GUI_ABILITIES,
            components: [...GUI_ABILITIES.components, "A_NEWER_COMPONENT"],
            actions: [...GUI_ABILITIES.actions, "A_NEWER_ACTION"],
        });

        await exams.goto();

        await exams.table.expectRowVisible(UPCOMING_EXAM.id);
    });

    test("G an exam template with an exam type this GUI doesn't know can't be used for a new exam", async ({
        examCreate,
    }) => {
        const [knownTemplate] = EXAM_TEMPLATES;
        const newTypeTemplate = {
            ...knownTemplate,
            id: NEW_TYPE_TEMPLATE_ID,
            name: "e2e-tolerant-reads-new-type-template",
            examType: "NEW_TYPE",
        };
        await serve(examCreate.page, EXAM_TEMPLATE_LIST_REQUEST, {
            number_of_pages: 1,
            page_number: 1,
            page_size: 500,
            content: [knownTemplate, newTypeTemplate],
        });

        await examCreate.gotoWithURL();
        await examCreate.fillExamWithURL({
            name: "e2e-tolerant-reads-exam",
            description: "",
            url: "https://example.org/e2e-tolerant-reads",
        });
        await examCreate.goToNextStep();
        await examCreate.expectStepVisible(
            en.createExam.steps.examTemplate.title,
        );

        await examCreate.expectExamTemplateUnusable(
            newTypeTemplate.name,
            newTypeTemplate.examType,
        );
        await examCreate.selectExamTemplate(knownTemplate.name);
    });

    test("H a connection configuration with a VDI setup this GUI doesn't know can't be saved", async ({
        connectionConfigurationEdit,
    }) => {
        await serve(
            connectionConfigurationEdit.page,
            connectionConfigurationByIdRequest(EDIT_CONFIG_ID),
            {
                id: EDIT_CONFIG_ID,
                institutionId: 11,
                name: "e2e-tolerant-reads-connection-config",
                sebConfigPurpose: "START_EXAM",
                sebServerPingTime: 1000,
                vdiSetup: "CITRIX",
                sebServerFallback: false,
                active: false,
            },
        );

        await connectionConfigurationEdit.goto();
        await connectionConfigurationEdit
            .field(CONNECTION_CONFIG_FIELD.name)
            .set("e2e-tolerant-reads-connection-config-changed");

        await connectionConfigurationEdit.expectSaveBlockedByUnknownVdiSetup(
            "CITRIX",
        );
    });

    test("I the exam's client groups box shows the groups it can read and says which it skipped", async ({
        exam,
    }) => {
        const readableGroup = {
            type: "IP_V4_RANGE",
            name: "e2e-tolerant-reads-room",
            ipRangeStart: "10.9.0.1",
            ipRangeEnd: "10.9.0.50",
        } satisfies ClientGroupInput;
        await serve(exam.page, CLIENT_GROUPS_REQUEST, {
            number_of_pages: 1,
            page_number: 1,
            page_size: 500,
            content: [
                { ...readableGroup, id: 9961, examId: UPCOMING_EXAM.id },
                {
                    id: 9962,
                    examId: UPCOMING_EXAM.id,
                    name: "e2e-tolerant-reads-no-type",
                    type: "NONE",
                },
                {
                    id: 9963,
                    examId: UPCOMING_EXAM.id,
                    name: "e2e-tolerant-reads-no-range",
                    type: "IP_V4_RANGE",
                    ipRangeStart: "10.9.1.1",
                },
            ],
        });

        await exam.goto(UPCOMING_EXAM.id);

        await test.step("the group it can read is listed", async () => {
            await exam.clientGroups.expectRow(readableGroup);
            await exam.clientGroups.expectRowCount(1);
        });

        await test.step("the groups without a type or a range are skipped, and the box says so", async () => {
            await expect(exam.clientGroups.skippedRowsNotice).toContainText(
                en.errors.backend.unreadable.skippedRows
                    .split(" | ")[2]
                    .replace("{count}", "2"),
            );
            await exam.clientGroups.skippedRowsCopyButton.click();
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain("row 1, entry 9962");
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain(
                    "Client group e2e-tolerant-reads-no-type has no type",
                );
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain("row 2, entry 9963");
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain(
                    "ipRangeEnd: Client group is missing its ipRangeEnd",
                );
        });
    });

    test("J the monitoring list shows the exams it can read and says which it skipped", async ({
        monitoringExams,
    }) => {
        const newTypeExamId = 9971;
        await serve(monitoringExams.page, MONITORING_LIST_REQUEST, {
            number_of_pages: 1,
            page_number: 1,
            page_size: 10,
            content: [
                {
                    ...UPCOMING_EXAM,
                    id: newTypeExamId,
                    quizName: "e2e-tolerant-reads-new-type",
                    type: "NEW_TYPE",
                    status: "RUNNING",
                },
                {
                    ...UPCOMING_EXAM,
                    id: UNKNOWN_STATUS_EXAM_ID,
                    quizName: "e2e-tolerant-reads-paused",
                    status: "PAUSED",
                },
                {
                    ...UPCOMING_EXAM,
                    id: undefined,
                    quizName: "e2e-tolerant-reads-no-id",
                },
            ],
        });

        await monitoringExams.goto();

        await test.step("a type and a status this GUI doesn't know are shown as unknown", async () => {
            await expect(
                monitoringExams.table.cell(newTypeExamId, "type"),
            ).toHaveText(unknownValue("NEW_TYPE"));
            await expect(
                monitoringExams.table.cell(UNKNOWN_STATUS_EXAM_ID, "status"),
            ).toHaveText(unknownValue("PAUSED"));
        });

        await test.step("the exam without an id is skipped, and the list says so", async () => {
            await expect(monitoringExams.table.skippedRowsNotice).toContainText(
                en.errors.backend.unreadable.skippedRows.split(" | ")[1],
            );
        });
    });

    test("K the analyze list shows the exams it can read and says which it skipped", async ({
        analyzeExams,
    }) => {
        const newTypeExamId = 9972;
        await serve(analyzeExams.page, FINISHED_EXAMS_REQUEST, {
            number_of_pages: 1,
            page_number: 1,
            page_size: 10,
            content: [
                {
                    ...UPCOMING_EXAM,
                    id: newTypeExamId,
                    quizName: "e2e-tolerant-reads-new-type",
                    type: "NEW_TYPE",
                    status: "FINISHED",
                    additionalAttributes: { enableScreenProctoring: "true" },
                },
                {
                    ...UPCOMING_EXAM,
                    id: UNKNOWN_STATUS_EXAM_ID,
                    quizName: "e2e-tolerant-reads-paused",
                    status: "PAUSED",
                },
                {
                    ...UPCOMING_EXAM,
                    id: undefined,
                    quizName: "e2e-tolerant-reads-no-id",
                },
            ],
        });

        await analyzeExams.goto();

        await test.step("a type and a status this GUI doesn't know are shown as unknown", async () => {
            await expect(
                analyzeExams.table.cell(newTypeExamId, "type"),
            ).toHaveText(unknownValue("NEW_TYPE"));
            await expect(
                analyzeExams.table.cell(UNKNOWN_STATUS_EXAM_ID, "status"),
            ).toHaveText(unknownValue("PAUSED"));
        });

        await test.step("the exam of an unknown type still offers its screen proctoring", async () => {
            await expect(
                analyzeExams.showScreenProctoringButton(newTypeExamId),
            ).toBeVisible();
            await expect(
                analyzeExams.showScreenProctoringButton(UNKNOWN_STATUS_EXAM_ID),
            ).toHaveCount(0);
        });

        await test.step("the exam without an id is skipped, and the list says so", async () => {
            await expect(analyzeExams.table.skippedRowsNotice).toContainText(
                en.errors.backend.unreadable.skippedRows.split(" | ")[1],
            );
        });
    });

    test("L the clients table shows the clients it can read and says which it skipped", async ({
        monitoringClients,
    }) => {
        // an active client without notifications, for which lock and quit would be offered, and a
        // ready one, for which cancel would be offered once its ping is missing
        const client = MONITORING_CONNECTIONS.find(
            (c) => c.status === CLIENT_STATUS.ACTIVE && c.flags === 0,
        );
        const missingClient = MONITORING_CONNECTIONS.find(
            (c) => c.status === CLIENT_STATUS.READY && c.flags === 0,
        );
        if (!client || !missingClient) {
            throw new Error(
                "the mock data needs an active and a ready client without notifications",
            );
        }
        await serve(monitoringClients.page, MONITORING_CLIENTS_REQUEST, {
            examId: MONITORED_EXAM_ID,
            monitoringConnectionData: {
                cons: [
                    { ...toCompactConnection(client), st: "SUSPENDED" },
                    {
                        ...toCompactConnection(missingClient),
                        st: "SUSPENDED",
                        nf: NOTIFICATION_FLAGS.MISSING,
                    },
                    { st: CLIENT_STATUS.ACTIVE, nf: 0 },
                ],
            },
        });

        await monitoringClients.gotoWithQuery(MONITORED_EXAM_ID, {
            "show-all": "true",
        });

        await test.step("a state this GUI doesn't know is shown as unknown", async () => {
            await monitoringClients.expectRowNames([
                client.examUserSessionId,
                missingClient.examUserSessionId,
            ]);
            await monitoringClients.expectRowStatus(
                client.examUserSessionId,
                unknownValue("SUSPENDED"),
            );
            await monitoringClients.expectRowStatus(
                missingClient.examUserSessionId,
                en.MISSING,
            );
        });

        await test.step("and no action is offered for them", async () => {
            for (const action of [
                MonitoringBulkActionEnum.LOCK,
                MonitoringBulkActionEnum.QUIT,
                MonitoringBulkActionEnum.CANCEL,
            ]) {
                await monitoringClients.expectActionButtonVisible(
                    action,
                    false,
                );
            }
        });

        await test.step("the client without an id is skipped, and the table says so", async () => {
            await expect(monitoringClients.skippedRowsNotice).toContainText(
                en.errors.backend.unreadable.skippedRows.split(" | ")[1],
            );
        });
    });
    test("M the client detail shows a state, notifications and logs it doesn't know, and offers no action for them", async ({
        monitoringClient,
    }) => {
        const client = MONITORING_CONNECTIONS.find(
            (c) => c.status === CLIENT_STATUS.ACTIVE && c.flags === 0,
        );
        if (!client) {
            throw new Error(
                "the mock data needs an active client without notifications",
            );
        }
        const singleConnection = toSingleConnection(client);
        await serve(
            monitoringClient.page,
            singleConnectionRequest(client.connectionToken),
            {
                ...singleConnection,
                cdat: { ...singleConnection.cdat, status: "SUSPENDED" },
            },
        );
        await serve(
            monitoringClient.page,
            pendingNotificationsRequest(client.connectionToken),
            [
                {
                    id: 9001,
                    clientConnectionId: client.id,
                    type: "NOTIFICATION",
                    notificationType: "VIBRATE",
                    text: "e2e-tolerant-reads-vibrate",
                },
                // without a type
                {
                    id: 9002,
                    clientConnectionId: client.id,
                    type: "NOTIFICATION",
                    text: "e2e-tolerant-reads-no-type",
                },
            ],
        );
        await serve(monitoringClient.page, CLIENT_LOGS_REQUEST, {
            number_of_pages: 1,
            page_number: 1,
            page_size: 10,
            content: [
                {
                    id: 9003,
                    clientConnectionId: client.id,
                    type: "TRACE_LOG",
                    serverTime: Date.UTC(2026, 0, 12, 8),
                    text: "e2e-tolerant-reads-trace",
                },
                // without an id
                {
                    clientConnectionId: client.id,
                    type: "INFO_LOG",
                    serverTime: Date.UTC(2026, 0, 12, 8),
                    text: "e2e-tolerant-reads-no-id",
                },
            ],
        });

        await monitoringClient.gotoClient(
            MONITORED_EXAM_ID,
            client.connectionToken,
        );

        await test.step("a state this GUI doesn't know is shown as unknown, and allows no action", async () => {
            await monitoringClient.expectStatus(unknownValue("SUSPENDED"));
            for (const action of ["lock", "quit", "markCancelled"] as const) {
                await monitoringClient.expectActionEnabled(action, false);
            }
        });

        await test.step("a notification type this GUI doesn't know is shown as unknown, and can't be confirmed", async () => {
            const card = monitoringClient.notificationCard(
                "e2e-tolerant-reads-vibrate",
            );
            await expect(card).toContainText(unknownValue("VIBRATE"));
            await expect(card.getByRole("button")).toHaveCount(0);
        });

        await test.step("the notification without a type is skipped, and the panel says so", async () => {
            await expect(
                monitoringClient.notificationsSkippedNotice,
            ).toContainText(
                en.errors.backend.unreadable.skippedRows.split(" | ")[1],
            );
        });

        await test.step("a log type this GUI doesn't know is shown as unknown", async () => {
            await monitoringClient.expectLogRows(["e2e-tolerant-reads-trace"]);
            await expect(
                monitoringClient.logTable.cell(9003, "type"),
            ).toHaveText(unknownValue("TRACE_LOG"));
        });

        await test.step("the log entry without an id is skipped, and the table says so", async () => {
            await expect(
                monitoringClient.logTable.skippedRowsNotice,
            ).toContainText(
                en.errors.backend.unreadable.skippedRows.split(" | ")[1],
            );
        });
    });

    test("N the SEB settings show a number they can't read as empty", async ({
        exam,
    }) => {
        await installSEBSettingsMocks(exam.page, {
            exam: UPCOMING_EXAM,
            configurationTemplateId: EXAM_TEMPLATE_1_CONFIGURATION_NODE.id,
            storedValues: { defaultPageZoomLevel: "e2e-not-a-number" },
        });
        await exam.goto(UPCOMING_EXAM.id);
        const settings = await exam.openSEBSettingsDialog();

        const warned = exam.page.waitForEvent("console", (message) =>
            message.text().includes("read a SEB setting its input can't show"),
        );
        await settings.openTab(en.sebSettings.views.userInterface);
        await settings.expectText(
            en.sebSettings.userView.zoom.defaultPageZoomLevel,
            "",
        );
        expect((await warned).text()).toContain("defaultPageZoomLevel");
    });

    test("O an exam response of the wrong shape can't be shown, and copies the details to report", async ({
        exam,
    }) => {
        await serve(exam.page, EXAM_REQUEST, [UPCOMING_EXAM]);
        const errorState = new ErrorStateModel(exam.page);

        await exam.goto(UPCOMING_EXAM.id);

        await test.step("the error says the response can't be read", async () => {
            await errorState.expectVisible();
            await expect(errorState.root).toContainText(
                en.errors.backend.unreadable.title,
            );
            await expect(errorState.root).toContainText(
                en.errors.backend.unreadable.text,
            );
        });

        await test.step("Copy details copies the request and what came in", async () => {
            await errorState.copyButton.click();
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain("(response): Expected an object, received an array");
            expect(await clipboardText(exam.page)).toMatch(
                new RegExp(`Request: GET \\S*/exam/${UPCOMING_EXAM.id}`),
            );
        });
    });
});
