import en from "@/i18n/locales/en.json" with { type: "json" };

import { ARCHIVE_COLUMN } from "../../shared/page-models/models/archive/archive-list.model.ts";
import { EXAM_TYPE_LABELS } from "../../utils/helpers.ts";
import { DETAIL_EXAM, TESTMAIN_TIME_ZONE } from "../fixtures/exam-seed.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// Each test changes its own exam from V306_1. Not covered here, because a real backend can't produce
// them: switching screen proctoring on needs the screen proctoring server, and the consecutive exam
// needs an assessment tool with full LMS integration (the MOCKUP one has none, so the backend offers
// no candidates). The mocked 6.4 covers both.

const ACTIONS = en.examDetail.sidePanel.actions;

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
            const lastModified = /^.+ - \w+ \d{1,2}, \d{4} • \d{2}:\d{2}$/;
            await exam.expectLastModified(
                en.examDetail.boxes.sebSettings.title,
                lastModified,
            );
            await exam.expectLastModified(
                en.examDetail.boxes.sebKeys.title,
                lastModified,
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

    test("G an archived exam excluded from deletion keeps the flag and can't be deleted", async ({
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
    });
});
