import { expect, type Locator, type Page } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import { selectVuetifyOptionByName } from "../../../../utils/helpers.ts";

const ROUTE = "/exam/create";
const ROUTE_WITH_URL = "/exam/create/withURL";
const URL_FIELDS = en.createExam.steps.withURL.fields;
const QUIZ_TABLE_BASE = "create-exam-quiz";
const QUIZ_TABLE = `${QUIZ_TABLE_BASE}-table`;
const QUIZ_SEARCH = `${QUIZ_TABLE_BASE}-search`;
const CLIENT_GROUP_LIST = "create-exam-client-groups";

// What both wizards ask after the exam itself: names as the steps list them, supervisors by username.
type ExamSetup = {
    examTemplate: string;
    // the step only shows for a template with client groups, and preselects all of them; pass the
    // ones to deselect ([] keeps all)
    deselectedClientGroups?: string[];
    // added to the supervisors the template preselects
    supervisors?: string[];
    quitPassword?: string;
};

export type ExamFromQuiz = ExamSetup & {
    assessmentTool: string;
    quiz: string;
};

// start and end keep their defaults (now and now + 1 hour), set the browser clock to choose them
export type ExamWithURL = ExamSetup & {
    name: string;
    description: string;
    url: string;
};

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

    // walks the import from the assessment tool step to the summary
    async fillExamFromQuiz(exam: ExamFromQuiz) {
        await this.expectStepVisible(en.createExam.steps.assessmentTool.title);
        await this.selectAssessmentTool(exam.assessmentTool);
        await this.goToNextStep();

        await this.expectStepVisible(en.createExam.steps.quiz.title);
        await this.searchQuiz(exam.quiz);
        await this.selectQuiz(exam.quiz);
        await this.goToNextStep();

        await this.fillExamSetup(exam);
    }

    // walks the exam with URL from its first step to the summary
    async fillExamWithURLWizard(exam: ExamWithURL) {
        await this.expectStepVisible(en.createExam.steps.withURL.title);
        await this.fillExamWithURL(exam);
        await this.goToNextStep();

        await this.fillExamSetup(exam);
    }

    private async fillExamSetup(setup: ExamSetup) {
        await this.expectStepVisible(en.createExam.steps.examTemplate.title);
        await this.selectExamTemplate(setup.examTemplate);
        await this.goToNextStep();

        if (setup.deselectedClientGroups) {
            await this.expectStepVisible(
                en.createExam.steps.clientGroups.title,
            );
            for (const group of setup.deselectedClientGroups) {
                await this.toggleClientGroup(group);
            }
            await this.goToNextStep();
        }

        await this.expectStepVisible(en.createExam.steps.supervisors.title);
        for (const username of setup.supervisors ?? []) {
            await this.selectSupervisor(username);
        }
        await this.goToNextStep();

        await this.expectStepVisible(en.createExam.steps.quitPassword.title);
        if (setup.quitPassword) {
            await this.setQuitPassword(setup.quitPassword);
        }
        await this.goToNextStep();

        await this.expectStepVisible(en.createExam.steps.summary.title);
    }

    //-----------exam with url-------------
    async fillExamWithURL(
        exam: Pick<ExamWithURL, "name" | "description" | "url">,
    ) {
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

    // The quiz table is paged, so a spec searches for the quiz it imports. The step starts a new
    // lookup when it opens, and a search sent while that one runs can come back empty, so this waits
    // for the first quizzes.
    async searchQuiz(name: string) {
        await expect(
            this.page
                .locator(`[data-testid^="${QUIZ_TABLE_BASE}-row-"]`)
                .first(),
        ).toBeVisible();
        const search = this.page.getByTestId(QUIZ_SEARCH).getByRole("textbox");
        await search.fill(name);
        await search.press("Enter");
    }

    //-----------exam template-------------
    examTemplateItem(name: string) {
        return this.page
            .getByRole("listitem")
            .filter({ hasText: name })
            .first();
    }

    async selectExamTemplate(name: string) {
        await this.examTemplateItem(name).click();
    }

    // A template whose exam type this GUI doesn't know is listed with the reason, but can't be
    // picked. The list item is only disabled by style: it has neither a disabled attribute nor
    // aria-disabled, so toBeDisabled() can not see it.
    async expectExamTemplateUnusable(name: string, examType: string) {
        const item = this.examTemplateItem(name);
        await expect(item).toContainText(
            en.createExam.steps.examTemplate.unknownExamType.replace(
                "{value}",
                examType,
            ),
        );
        await expect(item).toHaveClass(/v-list-item--disabled/);
    }

    //-----------client groups-------------
    // the step preselects every client group of the exam template; a click deselects or selects one
    async toggleClientGroup(name: string) {
        await this.page
            .getByTestId(CLIENT_GROUP_LIST)
            .getByRole("listitem")
            .filter({ hasText: name })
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
