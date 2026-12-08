import { EXAM_COLUMN } from "../../shared/page-models/models/exam/exams-list.model.ts";
import {
    EXAM_SEED_SEARCH_TOKEN,
    SEEDED_EXAM,
    TESTMAIN_TIME_ZONE,
} from "../fixtures/exam-seed.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

test.use({ timezoneId: TESTMAIN_TIME_ZONE });

test.describe("06 Exams - list", () => {
    test("A searches by name, among the active exams only", async ({
        exams,
    }) => {
        await exams.gotoAndSearch(`${EXAM_SEED_SEARCH_TOKEN}-04`);
        await exams.table.expectRows([SEEDED_EXAM.runningByod]);
        await expect(
            exams.table.cell(SEEDED_EXAM.runningByod, EXAM_COLUMN.name),
        ).toHaveText(`${EXAM_SEED_SEARCH_TOKEN}-04`);
        await expect(
            exams.table.cell(SEEDED_EXAM.runningByod, EXAM_COLUMN.start),
        ).toHaveText("January 10, 2020 • 12:00");
        await expect(
            exams.table.cell(SEEDED_EXAM.runningByod, EXAM_COLUMN.end),
        ).toHaveText("December 31, 2099 • 12:00");
        await expect(
            exams.table.cell(SEEDED_EXAM.runningByod, EXAM_COLUMN.type),
        ).toHaveText("BYOD");
        await expect(
            exams.table.cell(SEEDED_EXAM.runningByod, EXAM_COLUMN.status),
        ).toHaveText("Running");

        await test.step("the inactive exam is not listed", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.search(`${EXAM_SEED_SEARCH_TOKEN}-10`),
            );
            await expect(
                exams.page.getByText("No Data Available"),
            ).toBeVisible();
            await exams.table.expectRowAbsent(SEEDED_EXAM.inactive);
        });
    });

    test("B filters by status and type", async ({ exams }) => {
        await exams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await exams.table.expectRowVisible(SEEDED_EXAM.upComing);

        await test.step("status Running", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.toggleStatusFilter("RUNNING"),
            );
            await exams.table.expectRows([
                SEEDED_EXAM.runningByod,
                SEEDED_EXAM.runningUndefined,
            ]);
        });

        await test.step("status Running or Finished", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.toggleStatusFilter("FINISHED"),
            );
            await exams.table.expectRows([
                SEEDED_EXAM.runningByod,
                SEEDED_EXAM.runningUndefined,
                SEEDED_EXAM.finishedByod,
                SEEDED_EXAM.finishedManaged,
            ]);
        });

        await test.step("and type BYOD", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.toggleTypeFilter("BYOD"),
            );
            await exams.table.expectRows([
                SEEDED_EXAM.runningByod,
                SEEDED_EXAM.finishedByod,
            ]);
        });
    });

    test("C filters by start date", async ({ exams }) => {
        await exams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await exams.expectListRequestSucceeded(() =>
            exams.searchBar.setDate("15.06.2099"),
        );
        await exams.table.expectRows([
            SEEDED_EXAM.upComing,
            SEEDED_EXAM.upComingSameDay,
        ]);
    });

    test("D sorts by name and by start time", async ({ exams }) => {
        await exams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await exams.table.expectRowVisible(SEEDED_EXAM.upComing);

        await test.step("name ascending", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.table.sortByColumn(EXAM_COLUMN.name),
            );
            await exams.table.expectRows([
                SEEDED_EXAM.upComing,
                SEEDED_EXAM.upComingNextDay,
                SEEDED_EXAM.testRun,
                SEEDED_EXAM.runningByod,
                SEEDED_EXAM.runningUndefined,
                SEEDED_EXAM.finishedByod,
                SEEDED_EXAM.finishedManaged,
                SEEDED_EXAM.archivedByod,
                SEEDED_EXAM.archivedVdi,
                SEEDED_EXAM.upComingSameDay,
            ]);
        });

        await test.step("name descending", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.table.sortByColumn(EXAM_COLUMN.name),
            );
            await exams.table.expectRows([
                SEEDED_EXAM.upComingSameDay,
                SEEDED_EXAM.archivedVdi,
                SEEDED_EXAM.archivedByod,
                SEEDED_EXAM.finishedManaged,
                SEEDED_EXAM.finishedByod,
                SEEDED_EXAM.runningUndefined,
                SEEDED_EXAM.runningByod,
                SEEDED_EXAM.testRun,
                SEEDED_EXAM.upComingNextDay,
                SEEDED_EXAM.upComing,
            ]);
        });

        await test.step("start time ascending", async () => {
            await exams.expectListRequestSucceeded(() =>
                exams.table.sortByColumn(EXAM_COLUMN.start),
            );
            await exams.table.expectRows([
                SEEDED_EXAM.runningByod,
                SEEDED_EXAM.runningUndefined,
                SEEDED_EXAM.finishedByod,
                SEEDED_EXAM.finishedManaged,
                SEEDED_EXAM.archivedByod,
                SEEDED_EXAM.archivedVdi,
                SEEDED_EXAM.upComing,
                SEEDED_EXAM.upComingSameDay,
                SEEDED_EXAM.upComingNextDay,
                SEEDED_EXAM.testRun,
            ]);
        });
    });

    test("E pages through the exams", async ({ exams }) => {
        await exams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await exams.expectListRequestSucceeded(() =>
            exams.table.sortByColumn(EXAM_COLUMN.name),
        );
        await exams.expectListRequestSucceeded(() =>
            exams.table.setItemsPerPage(5),
        );
        await exams.table.expectRows([
            SEEDED_EXAM.upComing,
            SEEDED_EXAM.upComingNextDay,
            SEEDED_EXAM.testRun,
            SEEDED_EXAM.runningByod,
            SEEDED_EXAM.runningUndefined,
        ]);
        expect(await exams.table.hasPage(3)).toBe(false);

        await exams.expectListRequestSucceeded(() => exams.table.goToPage(2));
        await exams.table.expectRows([
            SEEDED_EXAM.finishedByod,
            SEEDED_EXAM.finishedManaged,
            SEEDED_EXAM.archivedByod,
            SEEDED_EXAM.archivedVdi,
            SEEDED_EXAM.upComingSameDay,
        ]);
    });
});
