import en from "@/i18n/locales/en.json" with { type: "json" };

import { ARCHIVE_COLUMN } from "../../shared/page-models/models/archive/archive-list.model.ts";
import type { ClientGroupInput } from "../../shared/page-models/widgets/client-groups-table.model.ts";
import { EXAM_TYPE_LABELS } from "../../utils/helpers.ts";
import {
    createConnectionConfiguration,
    setExamDefaultConnectionConfiguration,
} from "../fixtures/backend-api.ts";
import { readConnectionConfigurationFile } from "../fixtures/connection-configuration-file.ts";
import {
    CLIENT_GROUPS_EXAM,
    CONNECTION_EXAM,
    DETAIL_EXAM,
    SEB_RESTRICTION_EXAM,
    SEEDED_EXAM,
    TESTMAIN_TIME_ZONE,
} from "../fixtures/exam-seed.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// Each test changes its own exam, or its own client groups, from V306_1, V308_1, V309_1, V310_1 or V316_1, or only
// reads a seeded one. Not covered here,
// because a real backend can't produce them: switching screen proctoring on and applying the
// screen-proctored client groups need the screen proctoring server, and the consecutive exam needs an
// assessment tool with full LMS integration (the MOCKUP one has none, so the backend offers no
// candidates). The mocked 6.4 covers them; M reads a screen-proctored group that V309_1 seeds.

const ACTIONS = en.examDetail.sidePanel.actions;
const SEB_SETTINGS = en.examDetail.boxes.sebSettings;

// "<user> - <date>" of the last change of the exam configuration
const LAST_MODIFIED = /^.+ - \w+ \d{1,2}, \d{4} • \d{2}:\d{2}$/;

// the client groups V309_1 seeds
const GROUP_TO_EDIT = {
    type: "IP_V4_RANGE",
    name: "e2e-exam-group-edit",
    ipRangeStart: "10.2.0.1",
    ipRangeEnd: "10.2.0.50",
} satisfies ClientGroupInput;

const GROUP_TO_DELETE = {
    type: "NAME_ALPHABETICAL_RANGE",
    name: "e2e-exam-group-delete",
    nameRangeStartLetter: "A",
    nameRangeEndLetter: "M",
} satisfies ClientGroupInput;

// no spec changes it, so once it is listed, the table has loaded
const KEPT_GROUP = {
    type: "CLIENT_OS",
    name: "e2e-exam-group-kept",
    clientOS: "I_OS",
} satisfies ClientGroupInput;

const SCREEN_PROCTORED_GROUP = {
    type: "CLIENT_OS",
    name: "e2e-exam-group-screen-proctored",
    clientOS: "WINDOWS",
    screenProctoringEnabled: true,
} satisfies ClientGroupInput;

const NOT_SCREEN_PROCTORED_GROUP = {
    type: "IP_V4_RANGE",
    name: "e2e-exam-group-not-screen-proctored",
    ipRangeStart: "10.3.0.1",
    ipRangeEnd: "10.3.0.50",
    screenProctoringEnabled: false,
} satisfies ClientGroupInput;

// names no seed uses
const NEW_GROUPS = [
    {
        type: "IP_V4_RANGE",
        name: "e2e-exam-group-ip-range",
        ipRangeStart: "192.168.20.1",
        ipRangeEnd: "192.168.20.200",
    },
    {
        type: "CLIENT_OS",
        name: "e2e-exam-group-client-os",
        clientOS: "MAC_OS",
    },
    {
        type: "NAME_ALPHABETICAL_RANGE",
        name: "e2e-exam-group-name-range",
        nameRangeStartLetter: "N",
        nameRangeEndLetter: "Z",
    },
] satisfies ClientGroupInput[];

// The connection configurations N and P download, created through the REST API (see
// createConnectionConfiguration); names no seed uses. The default one has a ping interval of its own,
// which its file names.
const DIALOG_CONFIGURATION = "e2e-exam-download-dialog-configuration";
const DEFAULT_CONFIGURATION = {
    name: "e2e-exam-download-default-configuration",
    pingInterval: 1500,
};

// an exam supporter of institution 11 (V200) who supervises no seeded exam
const ADDED_SUPERVISOR = { username: "createtests", fullName: "Tests Create" };

// the downloaded SEB settings connect SEB to the given exam
const examEntry = (examId: number) =>
    new RegExp(`<key>exam</key>\\s*<string>${examId}</string>`);

test.use({ timezoneId: TESTMAIN_TIME_ZONE });

test.describe("06 Exam - Detail", () => {
    test("A shows the seeded exam and who last changed its SEB settings", async ({
        exam,
    }) => {
        const seeded = DETAIL_EXAM.read;
        await exam.goto(seeded.id);

        await test.step("title, basic settings and status match the seed", async () => {
            await exam.expectExamTitleVisible(seeded.name);
            await exam.expectBasicSettings({
                name: seeded.name,
                startUrl: seeded.startUrl,
                start: seeded.start,
                end: seeded.end,
                examType: EXAM_TYPE_LABELS.BYOD,
            });
            await exam.expectSidePanelStatus(en.UP_COMING);
        });

        // the backend creates the exam configuration on the first read of the exam's mapping, so
        // its time is the time of this visit
        await test.step("the SEB settings and SEB keys boxes name the last change of the exam configuration", async () => {
            await exam.expectLastModified(
                en.examDetail.boxes.sebSettings.title,
                LAST_MODIFIED,
            );
            await exam.expectLastModified(
                en.examDetail.boxes.sebKeys.title,
                LAST_MODIFIED,
            );
        });
    });

    test("B the basic settings of an exam with URL keep their changes", async ({
        exam,
    }) => {
        const changes = {
            name: "e2e-exam-detail-edited",
            url: "https://example.org/e2e-exam-detail-edited",
            typeLabel: EXAM_TYPE_LABELS.BYOD,
            quitPassword: "e2e-quit",
        };
        await exam.goto(DETAIL_EXAM.edit.id);

        await test.step("change name, URL, type and quit password", async () => {
            await exam.editBasicSettings(changes);
            await exam.expectBasicSettingText(
                en.examDetail.info.name,
                changes.name,
            );
        });

        await test.step("after a reload the box shows the saved values", async () => {
            await exam.goto(DETAIL_EXAM.edit.id);
            await exam.expectExamTitleVisible(changes.name);
            await exam.expectBasicSettingText(
                en.examDetail.info.url,
                changes.url,
            );
            await exam.expectBasicSettingText(
                en.examDetail.info.type,
                changes.typeLabel,
            );
            await exam.expectPasswordSettingText(
                en.examDetail.info.quitPassword,
                changes.quitPassword,
            );
        });
    });

    test("C the encryption password is saved with the exam configuration", async ({
        exam,
    }) => {
        const encryptPassword = "e2e-encrypt";
        await exam.goto(DETAIL_EXAM.encryptPassword.id);

        await test.step("set the password, and the box shows it once saved", async () => {
            await exam.editBasicSettings({ encryptPassword });
            await exam.expectPasswordSettingText(
                en.examDetail.info.encryptPassword,
                encryptPassword,
            );
        });

        await test.step("after a reload the box shows the password", async () => {
            await exam.goto(DETAIL_EXAM.encryptPassword.id);
            await exam.expectPasswordSettingText(
                en.examDetail.info.encryptPassword,
                encryptPassword,
            );
        });
    });

    test("D test run switches the exam into test run and back", async ({
        exam,
    }) => {
        await exam.goto(DETAIL_EXAM.testRun.id);

        await test.step("apply the test run", async () => {
            await exam.sidePanelAction(ACTIONS.applyTestRun).click();
            await exam.expectSidePanelStatus(en.TEST_RUN);
        });

        await test.step("after a reload the exam is still in test run", async () => {
            await exam.goto(DETAIL_EXAM.testRun.id);
            await exam.expectSidePanelStatus(en.TEST_RUN);
        });

        await test.step("disable the test run, and after a reload the exam is up-coming again", async () => {
            await exam.sidePanelAction(ACTIONS.testRunApplied).click();
            await exam.expectSidePanelStatus(en.UP_COMING);
            await exam.goto(DETAIL_EXAM.testRun.id);
            await exam.expectSidePanelStatus(en.UP_COMING);
        });
    });

    test("E delete removes the exam", async ({ exam, exams }) => {
        await exam.goto(DETAIL_EXAM.delete.id);

        await test.step("confirm the delete", async () => {
            await exam.sidePanelAction(ACTIONS.deleteExam).click();
            await exam
                .deleteDialog()
                .getByRole("button", {
                    name: en.examDetail.deleteDialog.action,
                    exact: true,
                })
                .click();
            await expect(exam.page).toHaveURL(/\/exam(?:\?|$)/);
        });

        await test.step("the exam list doesn't find the exam any more", async () => {
            await exams.gotoAndSearch(DETAIL_EXAM.delete.name);
            await expect(
                exams.page.getByText("No Data Available"),
            ).toBeVisible();
            await exams.table.expectRowAbsent(DETAIL_EXAM.delete.id);
        });
    });

    test("F archiving a finished exam from the archive list archives it", async ({
        archiveExams,
    }) => {
        const { id, name } = DETAIL_EXAM.archive;
        const status = () => archiveExams.table.cell(id, ARCHIVE_COLUMN.status);
        await archiveExams.gotoAndSearch(name);
        await expect(status()).toHaveText(en.FINISHED);

        await test.step("archive the exam", async () => {
            await archiveExams.archive(id);
            await expect(status()).toHaveText(en.ARCHIVED);
        });

        await test.step("after a reload the exam is archived and can't be archived again", async () => {
            await archiveExams.gotoAndSearch(name);
            await expect(status()).toHaveText(en.ARCHIVED);
            await expect(archiveExams.archiveButton(id)).toHaveCount(0);
        });
    });

    test("G an archived exam excluded from deletion keeps the flag, can't be deleted and can be included again", async ({
        archiveExams,
        exam,
    }) => {
        const { id, name } = DETAIL_EXAM.excludeFromDeletion;
        await archiveExams.gotoAndSearch(name);

        await test.step("exclude the exam from deletion", async () => {
            await expect(
                archiveExams.excludeFromDeletionSwitch(id),
            ).not.toBeChecked();
            // the list reloads once the backend saved the flag
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.excludeFromDeletionSwitch(id).click(),
            );
            await expect(
                archiveExams.excludeFromDeletionSwitch(id),
            ).toBeChecked();
        });

        await test.step("after a reload the switch is still on", async () => {
            await archiveExams.gotoAndSearch(name);
            await expect(
                archiveExams.excludeFromDeletionSwitch(id),
            ).toBeChecked();
        });

        await test.step("the exam detail doesn't offer the delete", async () => {
            await exam.goto(id);
            await exam.expectSidePanelStatus(en.ARCHIVED);
            await expect(
                exam.sidePanelAction(ACTIONS.deleteExam),
            ).toBeDisabled();
        });

        await test.step("switching it off is kept after a reload", async () => {
            await archiveExams.gotoAndSearch(name);
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.excludeFromDeletionSwitch(id).click(),
            );
            await expect(
                archiveExams.excludeFromDeletionSwitch(id),
            ).not.toBeChecked();
            await archiveExams.gotoAndSearch(name);
            await expect(
                archiveExams.excludeFromDeletionSwitch(id),
            ).not.toBeChecked();
        });
    });

    test("H the SEB lock is applied on the assessment tool and released again", async ({
        exam,
    }) => {
        const { id } = SEB_RESTRICTION_EXAM.sebLock;
        await exam.goto(id);

        // the lock applies the config key of the exam configuration, which the backend creates on the
        // first read of the exam's mapping
        await test.step("the exam has its SEB settings", async () => {
            await exam.expectLastModified(
                en.examDetail.boxes.sebSettings.title,
                LAST_MODIFIED,
            );
        });

        // The action reads the lock back from the backend after each change. Only the release is
        // checked after a reload too: the MOCKUP tool keeps the lock in memory, and the backend clears
        // that memory every minute once an active tool fails its connection check (ExamUpdateHandler),
        // which the exam that 6.2 creates on V307_1's tool does.
        await test.step("apply the SEB lock, and the action shows it as applied", async () => {
            await exam.sidePanelAction(ACTIONS.applySebLock).click();
            await expect(
                exam.sidePanelAction(ACTIONS.sebLockApplied),
            ).toBeVisible();
        });

        await test.step("release the SEB lock, and after a reload it is released", async () => {
            await exam.sidePanelAction(ACTIONS.sebLockApplied).click();
            await expect(
                exam.sidePanelAction(ACTIONS.applySebLock),
            ).toBeVisible();
            await exam.goto(id);
            await expect(
                exam.sidePanelAction(ACTIONS.applySebLock),
            ).toBeVisible();
        });
    });

    test("I the SEB keys box shows the browser exam key and keeps a new one", async ({
        exam,
    }) => {
        const keys = en.examDetail.boxes.sebKeys;
        const { id, browserExamKey } = SEB_RESTRICTION_EXAM.sebKeys;
        const newBrowserExamKey = "e2e-exam-seb-keys-new-browser-exam-key";
        await exam.goto(id);

        await test.step("the box shows the seeded browser exam key", async () => {
            await exam.expectBasicSettingText(
                keys.browserExamKey,
                browserExamKey,
            );
        });

        await test.step("replace the browser exam key, and the box shows the new one", async () => {
            await exam.setBrowserExamKeys(newBrowserExamKey);
            await exam.expectBasicSettingText(
                keys.browserExamKey,
                newBrowserExamKey,
            );
        });

        await test.step("after a reload the box shows the new browser exam key", async () => {
            await exam.goto(id);
            await exam.expectBasicSettingText(
                keys.browserExamKey,
                newBrowserExamKey,
            );
        });
    });

    test("J client groups of each type are added to the exam and kept", async ({
        exam,
    }) => {
        const { id } = CLIENT_GROUPS_EXAM.groups;
        await exam.goto(id);

        for (const group of NEW_GROUPS) {
            await test.step(`add the ${group.type} group "${group.name}"`, async () => {
                await exam.clientGroups.add(group);
                await exam.clientGroups.expectRow(group);
            });
        }

        await test.step("after a reload the table lists them with their values", async () => {
            await exam.goto(id);
            for (const group of NEW_GROUPS) {
                await exam.clientGroups.expectRow(group);
                await exam.clientGroups.expectEditDialogValues(group);
            }
        });
    });

    test("K an edited client group keeps its changes", async ({ exam }) => {
        const { id } = CLIENT_GROUPS_EXAM.groups;
        const edited = {
            ...GROUP_TO_EDIT,
            name: "e2e-exam-group-renamed",
            ipRangeEnd: "10.2.0.99",
        } satisfies ClientGroupInput;
        await exam.goto(id);

        await test.step("change the name and the IP range of the group", async () => {
            await exam.clientGroups.edit(GROUP_TO_EDIT.name, edited);
            await exam.clientGroups.expectRow(edited);
        });

        await test.step("after a reload the table shows the new values", async () => {
            await exam.goto(id);
            await exam.clientGroups.expectRow(edited);
            await exam.clientGroups.expectRowAbsent(GROUP_TO_EDIT.name);
            await exam.clientGroups.expectEditDialogValues(edited);
        });
    });

    test("L a deleted client group stays deleted", async ({ exam }) => {
        const { id } = CLIENT_GROUPS_EXAM.groups;
        await exam.goto(id);
        await exam.clientGroups.expectRow(GROUP_TO_DELETE);

        await test.step("delete the group", async () => {
            await exam.clientGroups.delete(GROUP_TO_DELETE.name);
            await exam.clientGroups.expectRowAbsent(GROUP_TO_DELETE.name);
        });

        await test.step("after a reload the table doesn't list it", async () => {
            await exam.goto(id);
            await exam.clientGroups.expectRow(KEPT_GROUP);
            await exam.clientGroups.expectRowAbsent(GROUP_TO_DELETE.name);
        });
    });

    test("M an exam with screen proctoring shows which client groups are screen-proctored", async ({
        exam,
    }) => {
        const { id, fallbackGroupName } = CLIENT_GROUPS_EXAM.screenProctoring;
        await exam.goto(id);

        await test.step("the table flags the screen-proctored group only", async () => {
            await exam.clientGroups.expectRow(SCREEN_PROCTORED_GROUP);
            await exam.clientGroups.expectRow(NOT_SCREEN_PROCTORED_GROUP);
        });

        await test.step("the edit dialog shows the flag on", async () => {
            await exam.clientGroups.expectEditDialogValues(
                SCREEN_PROCTORED_GROUP,
            );
        });

        await test.step("the fallback group of screen proctoring is listed", async () => {
            await exam.clientGroups.expectFallbackRow(fallbackGroupName);
        });
    });

    test("N an exam with a default connection configuration downloads it without asking", async ({
        exam,
        request,
    }) => {
        const { id } = CONNECTION_EXAM.downloadDefault;
        const configurationId = await createConnectionConfiguration(
            request,
            DEFAULT_CONFIGURATION.name,
            DEFAULT_CONFIGURATION.pingInterval,
        );
        await setExamDefaultConnectionConfiguration(
            request,
            id,
            configurationId,
        );
        await exam.goto(id);

        const download = await exam.downloadConnection();

        await expect(exam.connectionDialog()).toBeHidden();
        const settings = await readConnectionConfigurationFile(
            await download.path(),
        );
        expect(settings).toMatch(examEntry(id));
        expect(settings).toMatch(
            new RegExp(
                `<key>pingInterval</key>\\s*<integer>${DEFAULT_CONFIGURATION.pingInterval}</integer>`,
            ),
        );
    });

    test("O the SEB settings of an exam with connected SEB clients can only be viewed", async ({
        exam,
    }) => {
        await exam.goto(CONNECTION_EXAM.activeSebClients.id);

        const dialog = await exam.openEditDialog(SEB_SETTINGS.view);

        await expect(dialog).toContainText(
            en.examDetail.main.activeSEBClientsNote,
        );
        await expect(
            dialog.getByRole("button", { name: en.general.saveButton }),
        ).toBeDisabled();
    });

    // V200 seeds more active connection configurations than the backend's default page holds, and P's
    // is the newest, so the dialog must ask for all of them
    test("P the connection configuration picked in the dialog downloads for the exam", async ({
        exam,
        request,
    }) => {
        const { id, name } = CONNECTION_EXAM.downloadFromDialog;
        await createConnectionConfiguration(request, DIALOG_CONFIGURATION);
        await exam.goto(id);

        const download = await exam.downloadConnection(DIALOG_CONFIGURATION);

        expect(download.suggestedFilename()).toMatch(
            new RegExp(`^${name}_.+\\.seb$`),
        );
        expect(
            await readConnectionConfigurationFile(await download.path()),
        ).toMatch(examEntry(id));
    });

    test("Q monitor is only offered for a running exam and opens its monitoring", async ({
        exam,
        monitoringOverview,
    }) => {
        await test.step("the up-coming exam has no monitor action", async () => {
            await exam.goto(DETAIL_EXAM.read.id);
            await exam.expectSidePanelStatus(en.UP_COMING);
            await expect(exam.monitorAction()).toHaveCount(0);
        });

        await test.step("open a running exam", async () => {
            await exam.goto(SEEDED_EXAM.runningByod);
            await exam.expectSidePanelStatus(en.RUNNING);
        });

        await test.step("monitor opens the monitoring of that exam", async () => {
            await exam.monitorAction().click();
            await expect(exam.page).toHaveURL(
                new RegExp(`/monitoring/${SEEDED_EXAM.runningByod}$`),
            );
            await monitoringOverview.expectConnectionsTotal(0);
        });
    });

    test("R an added supervisor is kept", async ({ exam }) => {
        const { id, supervisor } = DETAIL_EXAM.supervisors;
        await exam.goto(id);

        await test.step("the box lists the seeded supervisor", async () => {
            await exam.expectSupervisorRowVisible(
                supervisor.username,
                supervisor.fullName,
            );
        });

        await test.step("add a second supervisor and save", async () => {
            await exam.addSupervisors([ADDED_SUPERVISOR.username]);
        });

        await test.step("after a reload the box lists both supervisors", async () => {
            await exam.goto(id);
            await exam.expectSupervisorRowVisible(
                supervisor.username,
                supervisor.fullName,
            );
            await exam.expectSupervisorRowVisible(
                ADDED_SUPERVISOR.username,
                ADDED_SUPERVISOR.fullName,
            );
        });
    });
});
