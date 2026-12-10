import type { Locator, Page } from "@playwright/test";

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
import { EXAM_TYPE_LABELS } from "../../utils/helpers";
import { expectNoRequest } from "../../utils/networkAssertions";
import { expect, test } from "../fixtures/table-list-fixtures";
import { getOnly, json } from "../mocks/mock-backend";
import {
    EXAM_TEMPLATE_1_CONFIGURATION_NODE,
    EXAM_TEMPLATES,
    GUI_ABILITIES,
    UPCOMING_EXAM,
    VDI_TEMPLATE_IP_GROUP,
    VDI_TEMPLATE_OS_GROUP,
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
// what came in, warns which entries don't match the expected format, and never saves them.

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

const UNEXPECTED_FORMAT = en.errors.backend.unexpectedFormat;

// a toast of the notification queue, by a text it contains
const toast = (page: Page, text: string) =>
    page.locator(".v-snackbar__wrapper").filter({ hasText: text });

const entryWarning = (entry: string, fields: string) =>
    UNEXPECTED_FORMAT.entry
        .replace("{entry}", entry)
        .replace("{fields}", fields);

const rowLabel = (row: number) =>
    UNEXPECTED_FORMAT.row.replace("{row}", String(row));

const copyDetails = (warning: Locator) =>
    warning
        .getByRole("button", { name: en.errors.backend.unexpected.copyAction })
        .click();

test.describe("12 Tolerant reads", () => {
    // these specs serve such data on purpose
    test.use({
        allowWireWarnings: true,
        permissions: ["clipboard-read", "clipboard-write"],
        timezoneId: "UTC",
    });

    test("A a list shows its rows, skips one without an id, and names them in a warning", async ({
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

        await test.step("the row without an id is skipped", async () => {
            await expect(exams.table.root).not.toContainText(
                "e2e-tolerant-reads-no-id",
            );
        });

        await test.step("a warning names the entries, and copies the details to report", async () => {
            const warning = toast(exams.page, "e2e-tolerant-reads-no-id");
            await expect(warning).toContainText(UNEXPECTED_FORMAT.title);
            await expect(warning).toContainText(
                `"e2e-tolerant-reads-paused" (${UNKNOWN_STATUS_EXAM_ID})`,
            );
            await copyDetails(warning);
            await expect
                .poll(() => clipboardText(exams.page))
                .toContain("row 3, entry unknown (not shown)");
            await expect
                .poll(() => clipboardText(exams.page))
                .toContain("id: Exam response is missing its id");
        });
    });

    test("B an exam without a status is shown, and a warning names the field", async ({
        exam,
    }) => {
        await serve(exam.page, EXAM_REQUEST, {
            ...UPCOMING_EXAM,
            status: undefined,
        });

        await exam.goto(UPCOMING_EXAM.id);

        await test.step("the exam is shown", async () => {
            await exam.expectBasicSettingText(
                en.examDetail.info.type,
                EXAM_TYPE_LABELS.BYOD,
            );
        });

        await test.step("a warning names the field, and copies the request, the entry and the issue", async () => {
            const warning = toast(
                exam.page,
                entryWarning(
                    `"${UPCOMING_EXAM.quizName}" (${UPCOMING_EXAM.id})`,
                    "status",
                ),
            );
            await expect(warning).toBeVisible();
            await copyDetails(warning);
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain("status: Exam response is missing its status");
            const report = await clipboardText(exam.page);
            expect(report).toContain(`entry ${UPCOMING_EXAM.id}`);
            expect(report).toMatch(
                new RegExp(`Request: GET \\S*/exam/${UPCOMING_EXAM.id}`),
            );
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

        await test.step("the basic settings show the type as unknown, and a warning names it", async () => {
            await exam.expectBasicSettingText(
                en.examDetail.info.type,
                unknownValue("NEW_TYPE"),
            );
            await expect(
                toast(
                    exam.page,
                    entryWarning(
                        `"${UPCOMING_EXAM.quizName}" (${UPCOMING_EXAM.id})`,
                        "type",
                    ),
                ),
            ).toBeVisible();
        });

        await test.step("the supervisors can't be edited, their save would send the type back", async () => {
            await exam.expectEditButtonDisabled(en.boxSupervisors.dialogTitle);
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

    test("I the exam's client groups box shows the groups it can't handle read-only, and a warning names them", async ({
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

        await test.step("every group is listed, the ones without a type or a range without actions", async () => {
            await exam.clientGroups.expectRowCount(3);
            await exam.clientGroups.expectRow(readableGroup);
            await exam.clientGroups.expectReadOnlyRow(
                "e2e-tolerant-reads-no-type",
                en.general.unknown,
            );
            await exam.clientGroups.expectReadOnlyRow(
                "e2e-tolerant-reads-no-range",
                en.clientGroups.fields.type.types.IP_V4_RANGE,
            );
        });

        await test.step("a warning names them, and copies the issues", async () => {
            const warning = toast(exam.page, "e2e-tolerant-reads-no-type");
            await expect(warning).toContainText(
                `"e2e-tolerant-reads-no-range" (9963)`,
            );
            await copyDetails(warning);
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain("row 2, entry 9962\n");
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain(
                    "Client group e2e-tolerant-reads-no-type has no type",
                );
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain("row 3, entry 9963\n");
            await expect
                .poll(() => clipboardText(exam.page))
                .toContain(
                    "ipRangeEnd: Client group is missing its ipRangeEnd",
                );
        });
    });

    test("J the monitoring list shows its exams, skips one without an id, and names them in a warning", async ({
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

        await test.step("the exam without an id is skipped, and a warning names them all", async () => {
            await expect(monitoringExams.table.root).not.toContainText(
                "e2e-tolerant-reads-no-id",
            );
            const warning = toast(
                monitoringExams.page,
                "e2e-tolerant-reads-no-id",
            );
            await expect(warning).toContainText(
                `"e2e-tolerant-reads-new-type" (${newTypeExamId})`,
            );
        });
    });

    test("K the analyze list shows its exams, skips one without an id, and names them in a warning", async ({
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

        await test.step("the exam without an id is skipped, and a warning names them all", async () => {
            await expect(analyzeExams.table.root).not.toContainText(
                "e2e-tolerant-reads-no-id",
            );
            const warning = toast(
                analyzeExams.page,
                "e2e-tolerant-reads-no-id",
            );
            await expect(warning).toContainText(
                `"e2e-tolerant-reads-paused" (${UNKNOWN_STATUS_EXAM_ID})`,
            );
        });
    });

    test("L the clients table shows its clients, skips one without an id, and names them in a warning", async ({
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

        await test.step("the client without an id is skipped, and a warning names them all", async () => {
            const warning = toast(monitoringClients.page, rowLabel(3));
            await expect(warning).toContainText(String(client.id));
            await expect(warning).toContainText(String(missingClient.id));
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

        await test.step("the notification without a type is shown, can't be confirmed, and a warning names it", async () => {
            const card = monitoringClient.notificationCard(
                "e2e-tolerant-reads-no-type",
            );
            await expect(card).toBeVisible();
            await expect(card.getByRole("button")).toHaveCount(0);
            await expect(toast(monitoringClient.page, "9002")).toContainText(
                UNEXPECTED_FORMAT.title,
            );
        });

        await test.step("a log type this GUI doesn't know is shown as unknown", async () => {
            await monitoringClient.expectLogRows(["e2e-tolerant-reads-trace"]);
            await expect(
                monitoringClient.logTable.cell(9003, "type"),
            ).toHaveText(unknownValue("TRACE_LOG"));
        });

        await test.step("the log entry without an id is skipped, and a warning names it", async () => {
            await expect(monitoringClient.logTable.root).not.toContainText(
                "e2e-tolerant-reads-no-id",
            );
            await expect(
                toast(monitoringClient.page, rowLabel(2)),
            ).toContainText("9003");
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

    test("O an exam whose additional attributes don't match is shown, but a save sends nothing and asks for an administrator", async ({
        exam,
    }) => {
        await serve(exam.page, EXAM_REQUEST, {
            ...UPCOMING_EXAM,
            additionalAttributes: { e2e_tolerant_reads: 5 },
        });

        await exam.goto(UPCOMING_EXAM.id);

        await test.step("a warning names the attributes", async () => {
            await expect(
                toast(
                    exam.page,
                    entryWarning(
                        `"${UPCOMING_EXAM.quizName}" (${UPCOMING_EXAM.id})`,
                        "additionalAttributes",
                    ),
                ),
            ).toBeVisible();
        });

        await test.step("saving the basic settings sends nothing, and names the attributes", async () => {
            const dialog = await exam.openEditDialog(
                en.examDetail.boxes.basicSettings.title,
            );
            await expectNoRequest({
                page: exam.page,
                method: "PUT",
                urlRegex: EXAM_LIST_REQUEST,
                action: async () => {
                    await dialog
                        .getByLabel(en.examDetail.info.quitPassword)
                        .fill("e2e-tolerant-reads");
                    await dialog
                        .getByRole("button", { name: en.general.saveButton })
                        .click();
                    await expect(
                        toast(
                            exam.page,
                            en.errors.backend.unsavable.text.replace(
                                "{fields}",
                                "additionalAttributes",
                            ),
                        ),
                    ).toContainText(en.errors.backend.unsavable.titles.exam);
                },
            });
            await expect(dialog).toBeVisible();
        });
    });

    test("P an exam template shows a client group of a type this GUI doesn't know read-only, and a warning names it", async ({
        examTemplate,
    }) => {
        const template = EXAM_TEMPLATES[2];
        await serve(
            examTemplate.page,
            new RegExp(
                `/api/admin-api/v1/exam-template/${template.id}(?:$|\\?)`,
            ),
            {
                ...template,
                CLIENT_GROUP_TEMPLATES: [
                    ...template.CLIENT_GROUP_TEMPLATES,
                    {
                        id: 3,
                        examTemplateId: template.id,
                        name: "e2e-tolerant-reads-beacon-group",
                        type: "BLUETOOTH_BEACON",
                        screenProctoringEnabled: false,
                    },
                ],
            },
        );

        await examTemplate.goto(template.id);

        await test.step("the groups it handles are listed as usual, the other one without actions", async () => {
            // with the screen proctoring fallback group of the template
            await examTemplate.clientGroups.expectRowCount(4);
            await examTemplate.clientGroups.expectFallbackRow("Fallback Group");
            await examTemplate.clientGroups.expectRow({
                type: "CLIENT_OS",
                name: VDI_TEMPLATE_OS_GROUP.name,
                clientOS: "WINDOWS",
            });
            await examTemplate.clientGroups.expectRow({
                type: "IP_V4_RANGE",
                name: VDI_TEMPLATE_IP_GROUP.name,
                ipRangeStart: VDI_TEMPLATE_IP_GROUP.ipRangeStart,
                ipRangeEnd: VDI_TEMPLATE_IP_GROUP.ipRangeEnd,
            });
            await examTemplate.clientGroups.expectReadOnlyRow(
                "e2e-tolerant-reads-beacon-group",
                unknownValue("BLUETOOTH_BEACON"),
            );
        });

        await test.step("a warning names the template and the field", async () => {
            await expect(
                toast(
                    examTemplate.page,
                    entryWarning(
                        `"${template.name}" (${template.id})`,
                        "CLIENT_GROUP_TEMPLATES",
                    ),
                ),
            ).toBeVisible();
        });
    });
});
