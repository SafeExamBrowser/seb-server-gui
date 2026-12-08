import en from "@/i18n/locales/en.json" with { type: "json" };

import { EXAM_TYPE_LABELS } from "../../utils/helpers.ts";
import { CREATE_EXAM, TESTMAIN_TIME_ZONE } from "../fixtures/exam-seed.ts";
import { test } from "../fixtures/table-list-fixtures";

// The exam with URL starts "now" and ends an hour later by default, so the fixed browser clock decides
// its times: far in the future, so the exam stays up-coming.
const EXAM = {
    name: "e2e-exam-create-url",
    description: "Exam with URL of the exam create e2e spec",
    url: "https://example.org/e2e-exam-create-url",
    start: "August 3, 2099 • 09:30",
    end: "August 3, 2099 • 10:30",
};

test.use({
    timezoneId: TESTMAIN_TIME_ZONE,
    browserTime: "2099-08-03T09:30:00.000Z",
});

test.describe("06 Exam - Prepare exam with URL", () => {
    test("A creates an exam with a URL and the template's client groups and supervisor", async ({
        examCreate,
        exam,
        exams,
    }) => {
        await test.step("create the exam, keeping the template's client groups and supervisor", async () => {
            await examCreate.gotoWithURL();
            await examCreate.fillExamWithURLWizard({
                ...EXAM,
                examTemplate: CREATE_EXAM.template,
                deselectedClientGroups: [],
            });
            await examCreate.importExam();
        });

        const examId = await exam.expectCreatedExamPage();

        await test.step("after a reload the detail page shows the created exam", async () => {
            await exam.page.reload();
            await exam.expectExamTitleVisible(EXAM.name);
            await exam.expectBasicSettings({
                name: EXAM.name,
                startUrl: EXAM.url,
                start: EXAM.start,
                end: EXAM.end,
                examType: EXAM_TYPE_LABELS[CREATE_EXAM.examType],
            });
            await exam.expectBasicSettingText(
                en.examDetail.info.description,
                EXAM.description,
            );
            await exam.expectSidePanelStatus(en.UP_COMING);

            await exam.expectSupervisorRowVisible(
                CREATE_EXAM.supervisor.username,
                CREATE_EXAM.supervisor.fullName,
            );
            await exam.expectClientGroupRowVisible(
                CREATE_EXAM.osGroup,
                en.clientGroups.fields.type.types.CLIENT_OS,
            );
            await exam.expectClientGroupRowVisible(
                CREATE_EXAM.ipGroup,
                en.clientGroups.fields.type.types.IP_V4_RANGE,
            );
        });

        await test.step("the exam list shows the created exam", async () => {
            await exams.gotoAndSearch(EXAM.name);
            await exams.table.expectRows([examId]);
        });
    });
});
