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
    SUPERVISORS,
} from "../mocks/mock-data";

const CREATE_EXAM_URL = /\/api\/admin-api\/v1\/exam(?:$|\?)/;
const ONE_HOUR = 60 * 60 * 1000;

// the same create, once per data set; the url step starts at "now" and ends an hour later,
// so the fixed browser clock decides the start and end of the exam
const scenarios = [
    {
        title: "A creates an exam with a URL",
        now: "2030-03-15T09:30:00.000Z",
        exam: {
            name: "e2e URL exam A",
            description: "",
            url: "https://example.org/exam-a",
        },
        examTemplate: EXAM_TEMPLATES[0],
        supervisors: [SUPERVISORS[3]],
        quitPassword: "e2e-url-quit-password",
    },
    {
        title: "B creates an exam with a URL, a description, a managed template and two supervisors",
        now: "2030-04-20T13:00:00.000Z",
        exam: {
            name: "e2e URL exam B",
            description: "Statistics exam without assessment tool",
            url: "https://example.org/exam-b",
        },
        examTemplate: EXAM_TEMPLATES[1],
        supervisors: [SUPERVISORS[0], SUPERVISORS[1]],
        quitPassword: "e2e-other-url-quit-password",
    },
];

test.describe("06 Exam - Prepare exam with URL", () => {
    test.use({ timezoneId: "UTC" });

    for (const {
        title,
        now,
        exam: examData,
        examTemplate,
        supervisors,
        quitPassword,
    } of scenarios) {
        test(title, async ({ examCreate, exam }) => {
            const start = new Date(now);
            const end = new Date(start.getTime() + ONE_HOUR);
            await examCreate.page.clock.setFixedTime(start);
            await examCreate.gotoWithURL();

            await test.step("enter the exam data instead of choosing an assessment tool", async () => {
                await examCreate.expectStepVisible(
                    en.createExam.steps.withURL.title,
                );
                await expect(
                    examCreate.page.getByRole("heading", {
                        name: en.createExam.steps.assessmentTool.title,
                        exact: true,
                    }),
                ).toHaveCount(0);
                await examCreate.fillExamWithURL(examData);
                await examCreate.goToNextStep();
            });

            await test.step("select the exam template", async () => {
                await examCreate.expectStepVisible(
                    en.createExam.steps.examTemplate.title,
                );
                await examCreate.selectExamTemplate(examTemplate.name);
                await examCreate.goToNextStep();
            });

            await test.step("select the supervisors", async () => {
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

            await test.step("create the exam", async () => {
                await examCreate.expectStepVisible(
                    en.createExam.steps.summary.title,
                );

                const createRequest = examCreate.page.waitForRequest(
                    (request) =>
                        CREATE_EXAM_URL.test(request.url()) &&
                        request.method() === "POST",
                );
                await examCreate.importExam();

                //the wizard sends the entered exam data instead of a quiz of an assessment tool
                const body = new URLSearchParams(
                    (await createRequest).postData() ?? "",
                );
                expect(body.get("quiz_id")).toBeNull();
                expect(body.get("quizName")).toBe(examData.name);
                expect(body.get("quiz_description")).toBe(examData.description);
                expect(body.get("quiz_start_url")).toBe(examData.url);
                expect(body.get("quizStartTime")).toBe(String(start.getTime()));
                expect(body.get("quizEndTime")).toBe(String(end.getTime()));
                expect(body.get("examTemplateId")).toBe(
                    String(examTemplate.id),
                );
                expect(body.get("type")).toBe(examTemplate.examType);
                expect(body.get("quitPassword")).toBe(quitPassword);
                expect([
                    ...body.getAll("supporter"),
                    ...body.getAll("supporter[]"),
                ]).toEqual(
                    expect.arrayContaining(supervisors.map((s) => s.modelId)),
                );
            });

            await test.step("detail page shows the created exam", async () => {
                await expect(exam.page).toHaveURL(
                    new RegExp(`/exam/${CREATED_EXAM_ID}$`),
                );

                //reload, so the page shows what the backend stored and not what is left in the wizard state
                await exam.page.reload();
                await exam.expectExamTitleVisible(examData.name);

                await exam.expectBasicSettings({
                    name: examData.name,
                    startUrl: examData.url,
                    start: formatDateTimeUTC(start.toISOString()),
                    end: formatDateTimeUTC(end.toISOString()),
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
