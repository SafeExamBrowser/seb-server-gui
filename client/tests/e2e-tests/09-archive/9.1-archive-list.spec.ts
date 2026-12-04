import { ARCHIVE_COLUMN } from "../../shared/page-models/models/archive/archive-list.model.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// seeded by seb-server's V305_1__e2e_exams.sql; the search token matches only these exams
const SEARCH_TOKEN = "e2e-exam-list";
const EXAM = {
    upComing: 9501,
    testRun: 9503,
    runningByod: 9504,
    runningUndefined: 9505,
    finishedByod: 9506,
    finishedManaged: 9507,
    archivedByod: 9508,
    archivedVdi: 9509,
    inactive: 9510,
} as const;
// the archive lists running, finished and archived exams, inactive ones included
const ARCHIVE_ROWS_BY_START = [
    EXAM.runningByod,
    EXAM.runningUndefined,
    EXAM.finishedByod,
    EXAM.finishedManaged,
    EXAM.archivedByod,
    EXAM.archivedVdi,
    EXAM.inactive,
];

// The start-date filter sends the picked day's local midnight, and the backend resolves it in the
// user's time zone (UTC for testmain). The browser runs in UTC too, so the picked day is the day
// the backend filters on.
test.use({ timezoneId: "UTC" });

test.describe("09 Archive - list", () => {
    test("A lists the running, finished and archived exams", async ({
        archiveExams,
    }) => {
        await archiveExams.gotoAndSearch(SEARCH_TOKEN);
        await archiveExams.expectListRequestSucceeded(() =>
            archiveExams.table.sortByColumn(ARCHIVE_COLUMN.start),
        );
        await archiveExams.table.expectRows(ARCHIVE_ROWS_BY_START);

        await test.step("archived exams show whether they're excluded from deletion", async () => {
            await expect(
                archiveExams.excludeFromDeletionSwitch(EXAM.archivedByod),
            ).toBeChecked();
            await expect(
                archiveExams.excludeFromDeletionSwitch(EXAM.archivedVdi),
            ).not.toBeChecked();
            await expect(
                archiveExams.excludeFromDeletionSwitch(EXAM.finishedByod),
            ).toHaveCount(0);
        });
    });

    test("B filters by status, type and start date", async ({
        archiveExams,
    }) => {
        await archiveExams.gotoAndSearch(SEARCH_TOKEN);
        await archiveExams.table.expectRowVisible(EXAM.runningByod);

        await test.step("status Archived", async () => {
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.toggleStatusFilter("ARCHIVED"),
            );
            await archiveExams.table.expectRows([
                EXAM.archivedByod,
                EXAM.archivedVdi,
            ]);
        });

        await test.step("and type VDI", async () => {
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.toggleTypeFilter("VDI"),
            );
            await archiveExams.table.expectRows([EXAM.archivedVdi]);
        });

        await test.step("start date only", async () => {
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.clearSearchAndFilters(),
            );
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.search(SEARCH_TOKEN),
            );
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.searchBar.setDate("10.02.2020"),
            );
            await archiveExams.table.expectRows([EXAM.finishedByod]);
        });
    });

    test("C an up-coming status falls back to the archive's own statuses", async ({
        archiveExams,
    }) => {
        await archiveExams.page.goto(
            `${archiveExams.config.route}?search=${SEARCH_TOKEN}&status=UP_COMING`,
        );
        await archiveExams.table.expectRowVisible(EXAM.runningByod);
        await archiveExams.expectListRequestSucceeded(() =>
            archiveExams.table.sortByColumn(ARCHIVE_COLUMN.start),
        );
        await archiveExams.table.expectRows(ARCHIVE_ROWS_BY_START);
        await archiveExams.table.expectRowAbsent(EXAM.upComing);
        await archiveExams.table.expectRowAbsent(EXAM.testRun);
    });

    test("D pages through the exams", async ({ archiveExams }) => {
        await archiveExams.gotoAndSearch(SEARCH_TOKEN);
        await archiveExams.expectListRequestSucceeded(() =>
            archiveExams.table.sortByColumn(ARCHIVE_COLUMN.start),
        );
        await archiveExams.expectListRequestSucceeded(() =>
            archiveExams.table.setItemsPerPage(5),
        );
        await archiveExams.table.expectRows(ARCHIVE_ROWS_BY_START.slice(0, 5));

        await archiveExams.expectListRequestSucceeded(() =>
            archiveExams.table.goToPage(2),
        );
        await archiveExams.table.expectRows(ARCHIVE_ROWS_BY_START.slice(5));
    });
});
