import en from "@/i18n/locales/en.json" with { type: "json" };

import {
    EXAM_TYPE_LABELS,
    formatDateTimeUTC,
    splitSupervisorName,
} from "../../utils/helpers";
import { expect, test } from "../fixtures/table-list-fixtures";
import {
    CREATED_EXAM_ID,
    EXAM_TEMPLATES,
    LMS_QUIZZES,
    LMS_SETUPS,
    SUPERVISORS,
} from "../mocks/mock-data";

const IMPORT_EXAM_URL = /\/api\/exam(?:$|\?)/;

// the same import, once per data set
const scenarios = [
    {
        title: "A imports an exam from an assessment tool",
        assessmentTool: LMS_SETUPS[0],
        quiz: LMS_QUIZZES[0],
        examTemplate: EXAM_TEMPLATES[0],
        supervisors: [SUPERVISORS[3]],
        quitPassword: "e2e-quit-password",
    },
    {
        title: "B imports an exam of another assessment tool with a managed template and two supervisors",
        assessmentTool: LMS_SETUPS[5],
        quiz: LMS_QUIZZES[3],
        examTemplate: EXAM_TEMPLATES[1],
        supervisors: [SUPERVISORS[0], SUPERVISORS[1]],
        quitPassword: "e2e-other-quit-password",
    },
];

test.describe("06 Exam - Prepare exam", () => {
    test.use({ timezoneId: "UTC" });

    for (const {
        title,
        assessmentTool,
        quiz,
        examTemplate,
        supervisors,
        quitPassword,
    } of scenarios) {
        test(title, async ({ examCreate, exam }) => {
            await examCreate.goto();

            await test.step("select the assessment tool", async () => {
                await examCreate.expectStepVisible(
                    en.createExam.steps.assessmentTool.title,
                );
                await examCreate.selectAssessmentTool(assessmentTool.name);
                await examCreate.goToNextStep();
            });

            await test.step("select the exam of the assessment tool", async () => {
                await examCreate.expectStepVisible(
                    en.createExam.steps.quiz.title,
                );

                //only the exams of the selected assessment tool are offered
                await examCreate.expectQuizRowCount(
                    LMS_QUIZZES.filter(
                        (candidate) =>
                            candidate.lms_setup_id === assessmentTool.id,
                    ).length,
                );

                await examCreate.selectQuiz(quiz.quiz_name);
                await examCreate.goToNextStep();
            });

            await test.step("select the exam template", async () => {
                await examCreate.expectStepVisible(
                    en.createExam.steps.examTemplate.title,
                );
                await examCreate.selectExamTemplate(examTemplate.name);
                await examCreate.goToNextStep();
            });

            await test.step("select a supervisor", async () => {
                await examCreate.expectStepVisible(
                    en.createExam.steps.supervisors.title,
                );
                for (const supervisor of supervisors) {
                    await examCreate.selectSupervisor(
                        splitSupervisorName(supervisor.name).username,
                    );
                }
                await examCreate.goToNextStep();
            });

            await test.step("set the quit password", async () => {
                await examCreate.expectStepVisible(
                    en.createExam.steps.quitPassword.title,
                );
                await examCreate.setQuitPassword(quitPassword);
                await examCreate.goToNextStep();
            });

            await test.step("import the exam", async () => {
                await examCreate.expectStepVisible(
                    en.createExam.steps.summary.title,
                );

                const importRequest = examCreate.page.waitForRequest(
                    (request) =>
                        IMPORT_EXAM_URL.test(request.url()) &&
                        request.method() === "POST",
                );
                await examCreate.importExam();

                //the wizard sends the selected exam, template and quit password
                const body = new URLSearchParams(
                    (await importRequest).postData() ?? "",
                );
                expect(body.get("quiz_id")).toBe(quiz.quiz_id);
                expect(body.get("lms_setup_id")).toBe(
                    String(quiz.lms_setup_id),
                );
                expect(body.get("examTemplateId")).toBe(
                    String(examTemplate.id),
                );
                expect(body.get("quitPassword")).toBe(quitPassword);
                expect([
                    ...body.getAll("supporter"),
                    ...body.getAll("supporter[]"),
                ]).toEqual(
                    expect.arrayContaining(supervisors.map((s) => s.modelId)),
                );
            });

            await test.step("detail page shows the imported exam", async () => {
                await expect(exam.page).toHaveURL(
                    new RegExp(`/exam/${CREATED_EXAM_ID}$`),
                );

                //reload, so the page shows what the backend stored and not what is left in the wizard state
                await exam.page.reload();
                await exam.expectExamTitleVisible(quiz.quiz_name);

                //name, url and times come from the assessment tool, the type from the exam template
                await exam.expectBasicSettings({
                    name: quiz.quiz_name,
                    startUrl: quiz.quiz_start_url,
                    start: formatDateTimeUTC(quiz.quiz_start_time),
                    end: formatDateTimeUTC(quiz.quiz_end_time),
                    examType: EXAM_TYPE_LABELS[examTemplate.examType],
                });

                for (const supervisor of supervisors) {
                    const { username, fullName } = splitSupervisorName(
                        supervisor.name,
                    );
                    await exam.expectSupervisorRowVisible(username, fullName);
                }
            });
        });
    }
});
