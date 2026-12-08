import { ARCHIVE_COLUMN } from "../../shared/page-models/models/archive/archive-list.model.ts";
import {
    EXAM_SEED_SEARCH_TOKEN,
    SEEDED_EXAM,
    TESTMAIN_TIME_ZONE,
} from "../fixtures/exam-seed.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// the archive lists running, finished and archived exams, inactive ones included
const ARCHIVE_ROWS_BY_START = [
    SEEDED_EXAM.runningByod,
    SEEDED_EXAM.runningUndefined,
    SEEDED_EXAM.finishedByod,
    SEEDED_EXAM.finishedManaged,
    SEEDED_EXAM.archivedByod,
    SEEDED_EXAM.archivedVdi,
    SEEDED_EXAM.inactive,
];

test.use({ timezoneId: TESTMAIN_TIME_ZONE });

test.describe("09 Archive - list", () => {
    test("A lists the running, finished and archived exams", async ({
        archiveExams,
    }) => {
        await archiveExams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await archiveExams.expectListRequestSucceeded(() =>
            archiveExams.table.sortByColumn(ARCHIVE_COLUMN.start),
        );
        await archiveExams.table.expectRows(ARCHIVE_ROWS_BY_START);

        await test.step("archived exams show whether they're excluded from deletion", async () => {
            await expect(
                archiveExams.excludeFromDeletionSwitch(
                    SEEDED_EXAM.archivedByod,
                ),
            ).toBeChecked();
            await expect(
                archiveExams.excludeFromDeletionSwitch(SEEDED_EXAM.archivedVdi),
            ).not.toBeChecked();
            await expect(
                archiveExams.excludeFromDeletionSwitch(
                    SEEDED_EXAM.finishedByod,
                ),
            ).toHaveCount(0);
        });
    });

    test("B filters by status, type and start date", async ({
        archiveExams,
    }) => {
        await archiveExams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await archiveExams.table.expectRowVisible(SEEDED_EXAM.runningByod);

        await test.step("status Archived", async () => {
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.toggleStatusFilter("ARCHIVED"),
            );
            await archiveExams.table.expectRows([
                SEEDED_EXAM.archivedByod,
                SEEDED_EXAM.archivedVdi,
            ]);
        });

        await test.step("and type VDI", async () => {
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.toggleTypeFilter("VDI"),
            );
            await archiveExams.table.expectRows([SEEDED_EXAM.archivedVdi]);
        });

        await test.step("start date only", async () => {
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.clearSearchAndFilters(),
            );
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.search(EXAM_SEED_SEARCH_TOKEN),
            );
            await archiveExams.expectListRequestSucceeded(() =>
                archiveExams.searchBar.setDate("10.02.2020"),
            );
            await archiveExams.table.expectRows([SEEDED_EXAM.finishedByod]);
        });
    });

    test("C an up-coming status falls back to the archive's own statuses", async ({
        archiveExams,
    }) => {
        await archiveExams.page.goto(
            `${archiveExams.config.route}?search=${EXAM_SEED_SEARCH_TOKEN}&status=UP_COMING`,
        );
        await archiveExams.table.expectRowVisible(SEEDED_EXAM.runningByod);
        await archiveExams.expectListRequestSucceeded(() =>
            archiveExams.table.sortByColumn(ARCHIVE_COLUMN.start),
        );
        await archiveExams.table.expectRows(ARCHIVE_ROWS_BY_START);
        await archiveExams.table.expectRowAbsent(SEEDED_EXAM.upComing);
        await archiveExams.table.expectRowAbsent(SEEDED_EXAM.testRun);
    });

    test("D pages through the exams", async ({ archiveExams }) => {
        await archiveExams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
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
