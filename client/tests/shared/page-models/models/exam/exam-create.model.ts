import { expect, type Locator, type Page } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import { selectVuetifyOptionByName } from "../../../../utils/helpers.ts";

const ROUTE = "/exam/create";
const ROUTE_WITH_URL = "/exam/create/withURL";
const URL_FIELDS = en.createExam.steps.withURL.fields;
const QUIZ_TABLE = "create-exam-quiz-table";

// "Prepare exam": the wizard that imports an exam from an assessment tool
export class ExamCreateModel {
    readonly page: Page;
    readonly stepperNextButton: Locator;
    readonly stepperSaveButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.stepperNextButton = page.getByTestId("stepper-next");
        this.stepperSaveButton = page.getByTestId("stepper-save");
    }

    //----------general----------
    async goto() {
        await this.page.goto(ROUTE);
    }

    // the wizard without assessment tool: the exam data is entered in an "Exam with URL" step
    async gotoWithURL() {
        await this.page.goto(ROUTE_WITH_URL);
    }

    // the steps have no test ids, so they are located by their heading
    async expectStepVisible(title: string) {
        await expect(
            this.page.getByRole("heading", { name: title, exact: true }),
        ).toBeVisible();
    }

    async goToNextStep() {
        await this.stepperNextButton.click();
    }

    async importExam() {
        await this.stepperSaveButton.click();
    }

    //-----------exam with url-------------
    // start and end keep their defaults (now and now + 1 hour), set the browser clock to choose them
    async fillExamWithURL(exam: {
        name: string;
        description: string;
        url: string;
    }) {
        await this.page.getByLabel(URL_FIELDS.examName.label).fill(exam.name);
        await this.page
            .getByLabel(URL_FIELDS.examDescription.label)
            .fill(exam.description);
        await this.page.getByLabel(URL_FIELDS.examURL.label).fill(exam.url);
    }

    //-----------assessment tool-------------
    async selectAssessmentTool(name: string) {
        await selectVuetifyOptionByName(
            this.page,
            this.page.getByRole("combobox", {
                name: en.createExam.steps.assessmentTool.fields.tool.label,
            }),
            name,
        );
    }

    //-----------exam (quiz) of the assessment tool-------------
    quizRow(name: string) {
        return this.page
            .getByTestId(QUIZ_TABLE)
            .locator("tbody")
            .getByRole("row")
            .filter({ hasText: name });
    }

    async expectQuizRowCount(count: number) {
        await expect(
            this.page.getByTestId(QUIZ_TABLE).locator("tbody").getByRole("row"),
        ).toHaveCount(count);
    }

    async selectQuiz(name: string) {
        await this.quizRow(name).click();
    }

    //-----------exam template-------------
    async selectExamTemplate(name: string) {
        await this.page
            .getByRole("listitem")
            .filter({ hasText: name })
            .first()
            .click();
    }

    //-----------supervisors-------------
    async selectSupervisor(username: string) {
        await this.page
            .getByRole("button")
            .filter({ hasText: username })
            .first()
            .click();
    }

    //-----------quit password-------------
    async setQuitPassword(password: string) {
        await this.page
            .getByLabel(
                en.createExam.steps.quitPassword.fields.quitPassword.label,
            )
            .fill(password);
    }
}
