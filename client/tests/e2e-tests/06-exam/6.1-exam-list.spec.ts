import { EXAM_COLUMN } from "../../shared/page-models/models/exam/exams-list.model.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// seeded by seb-server's V305_1__e2e_exams.sql; the search token matches only these exams
const SEARCH_TOKEN = "e2e-exam-list";
const EXAM = {
    upComing: 9501,
    upComingNextDay: 9502,
    testRun: 9503,
    runningByod: 9504,
    runningUndefined: 9505,
    finishedByod: 9506,
    finishedManaged: 9507,
    archivedByod: 9508,
    archivedVdi: 9509,
    inactive: 9510,
    upComingSameDay: 9511,
} as const;

// The start-date filter sends the picked day's local midnight, and the backend resolves it in the
// user's time zone (UTC for testmain). The browser runs in UTC too, so the picked day is the day
// the backend filters on.
test.use({ timezoneId: "UTC" });

test.describe("06 Exams - list", () => {
    test("A searches by name, among the active exams only", async ({
        exams,
    }) => {
        await exams.gotoAndSearch(`${SEARCH_TOKEN}-04`);
        await exams.table.expectRows([EXAM.runningByod]);
        await expect(
            exams.table.cell(EXAM.runningByod, EXAM_COLUMN.name),
        ).toHaveText(`${SEARCH_TOKEN}-04`);
        await expect(
            exams.table.cell(EXAM.runningByod, EXAM_COLUMN.start),
        ).toHaveText("January 10, 2020 • 12:00");
        await expect(
            exams.table.cell(EXAM.runningByod, EXAM_COLUMN.end),
        ).toHaveText("December 31, 2099 • 12:00");
        await expect(
            exams.table.cell(EXAM.runningByod, EXAM_COLUMN.type),
        ).toHaveText("BYOD");
        await expect(
            exams.table.cell(EXAM.runningByod, EXAM_COLUMN.status),
        ).toHaveText("Running");

        await test.step("the inactive exam is not listed", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.search(`${SEARCH_TOKEN}-10`),
            );
            await expect(
                exams.page.getByText("No Data Available"),
            ).toBeVisible();
            await exams.table.expectRowAbsent(EXAM.inactive);
        });
    });

    test("B filters by status and type", async ({ exams }) => {
        await exams.gotoAndSearch(SEARCH_TOKEN);
        await exams.table.expectRowVisible(EXAM.upComing);

        await test.step("status Running", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.toggleStatusFilter("RUNNING"),
            );
            await exams.table.expectRows([
                EXAM.runningByod,
                EXAM.runningUndefined,
            ]);
        });

        await test.step("status Running or Finished", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.toggleStatusFilter("FINISHED"),
            );
            await exams.table.expectRows([
                EXAM.runningByod,
                EXAM.runningUndefined,
                EXAM.finishedByod,
                EXAM.finishedManaged,
            ]);
        });

        await test.step("and type BYOD", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.toggleTypeFilter("BYOD"),
            );
            await exams.table.expectRows([EXAM.runningByod, EXAM.finishedByod]);
        });
    });

    test("C filters by start date", async ({ exams }) => {
        await exams.gotoAndSearch(SEARCH_TOKEN);
        await exams.expectListRequestSucceeded(() =>
            exams.searchBar.setDate("15.06.2099"),
        );
        await exams.table.expectRows([EXAM.upComing, EXAM.upComingSameDay]);
    });

    test("D sorts by name and by start time", async ({ exams }) => {
        await exams.gotoAndSearch(SEARCH_TOKEN);
        await exams.table.expectRowVisible(EXAM.upComing);

        await test.step("name ascending", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.table.sortByColumn(EXAM_COLUMN.name),
            );
            await exams.table.expectRows([
                EXAM.upComing,
                EXAM.upComingNextDay,
                EXAM.testRun,
                EXAM.runningByod,
                EXAM.runningUndefined,
                EXAM.finishedByod,
                EXAM.finishedManaged,
                EXAM.archivedByod,
                EXAM.archivedVdi,
                EXAM.upComingSameDay,
            ]);
        });

        await test.step("name descending", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.table.sortByColumn(EXAM_COLUMN.name),
            );
            await exams.table.expectRows([
                EXAM.upComingSameDay,
                EXAM.archivedVdi,
                EXAM.archivedByod,
                EXAM.finishedManaged,
                EXAM.finishedByod,
                EXAM.runningUndefined,
                EXAM.runningByod,
                EXAM.testRun,
                EXAM.upComingNextDay,
                EXAM.upComing,
            ]);
        });

        await test.step("start time ascending", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.table.sortByColumn(EXAM_COLUMN.start),
            );
            await exams.table.expectRows([
                EXAM.runningByod,
                EXAM.runningUndefined,
                EXAM.finishedByod,
                EXAM.finishedManaged,
                EXAM.archivedByod,
                EXAM.archivedVdi,
                EXAM.upComing,
                EXAM.upComingSameDay,
                EXAM.upComingNextDay,
                EXAM.testRun,
            ]);
        });
    });

    test("E pages through the exams", async ({ exams }) => {
        await exams.gotoAndSearch(SEARCH_TOKEN);
        await exams.expectListRequestSucceeded(() =>
            exams.table.sortByColumn(EXAM_COLUMN.name),
        );
        await exams.expectListRequestSucceeded(() =>
            exams.table.setItemsPerPage(5),
        );
        await exams.table.expectRows([
            EXAM.upComing,
            EXAM.upComingNextDay,
            EXAM.testRun,
            EXAM.runningByod,
            EXAM.runningUndefined,
        ]);
        expect(await exams.table.hasPage(3)).toBe(false);

        await exams.expectListRequestSucceeded(() => exams.table.goToPage(2));
        await exams.table.expectRows([
            EXAM.finishedByod,
            EXAM.finishedManaged,
            EXAM.archivedByod,
            EXAM.archivedVdi,
            EXAM.upComingSameDay,
        ]);
    });
});
