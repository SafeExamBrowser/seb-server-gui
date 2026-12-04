import en from "@/i18n/locales/en.json" with { type: "json" };

import { EXAM_TYPE_LABELS } from "../../utils/helpers.ts";
import { CREATE_EXAM, TESTMAIN_TIME_ZONE } from "../fixtures/exam-seed.ts";
import { test } from "../fixtures/table-list-fixtures";

// Imports a quiz of V307_1's MOCKUP assessment tool. The quizzes come from the backend's
// MockCourseAccessAPI, and the tool's quiz list hides the ones it has already imported, so this spec
// needs a fresh database, like the whole full suite.
const QUIZ = {
    name: "Demo Quiz 4 (MOCKUP)",
    startUrl: "http://lms.address.alias/api/",
    start: "January 1, 2018 • 00:00",
    end: "January 1, 2028 • 00:00",
};
const SECOND_SUPERVISOR = { username: "createtests", fullName: "Tests Create" };
const QUIT_PASSWORD = "e2e-exam-create-quit";

test.use({ timezoneId: TESTMAIN_TIME_ZONE });

test.describe("06 Exam - Prepare exam", () => {
    test("A imports a quiz of an assessment tool with the chosen client groups and supervisors", async ({
        examCreate,
        exam,
        exams,
    }) => {
        await test.step("import the quiz, keeping one of the template's client groups", async () => {
            await examCreate.goto();
            await examCreate.fillExamFromQuiz({
                assessmentTool: CREATE_EXAM.assessmentTool,
                quiz: QUIZ.name,
                examTemplate: CREATE_EXAM.template,
                deselectedClientGroups: [CREATE_EXAM.ipGroup],
                supervisors: [SECOND_SUPERVISOR.username],
                quitPassword: QUIT_PASSWORD,
            });
            await examCreate.importExam();
        });

        const examId = await exam.expectCreatedExamPage();

        await test.step("after a reload the detail page shows the imported exam", async () => {
            await exam.page.reload();
            await exam.expectExamTitleVisible(QUIZ.name);

            // name, URL and times come from the quiz, the type from the template
            await exam.expectBasicSettings({
                name: QUIZ.name,
                startUrl: QUIZ.startUrl,
                start: QUIZ.start,
                end: QUIZ.end,
                examType: EXAM_TYPE_LABELS[CREATE_EXAM.examType],
            });
            await exam.expectPasswordSettingText(
                en.examDetail.info.quitPassword,
                QUIT_PASSWORD,
            );

            // the template's supervisor is preselected, the second one was added
            for (const supervisor of [
                CREATE_EXAM.supervisor,
                SECOND_SUPERVISOR,
            ]) {
                await exam.expectSupervisorRowVisible(
                    supervisor.username,
                    supervisor.fullName,
                );
            }

            await exam.expectClientGroupRowVisible(
                CREATE_EXAM.osGroup,
                en.clientGroups.fields.type.types.CLIENT_OS,
            );
            await exam.expectClientGroupRowAbsent(CREATE_EXAM.ipGroup);
        });

        await test.step("the exam list shows the imported exam", async () => {
            await exams.gotoAndSearch(QUIZ.name);
            await exams.table.expectRows([examId]);
        });
    });
});
