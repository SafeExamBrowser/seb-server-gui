import { MONITORING_COLUMN } from "../../shared/page-models/models/monitoring/monitoring-list.model.ts";
import {
    EXAM_SEED_SEARCH_TOKEN,
    MONITORING_LIST_EXAM,
    SEEDED_EXAM,
    TESTMAIN_TIME_ZONE,
} from "../fixtures/exam-seed.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// The backend pages the monitoring list in memory and sorts it by type only: the name and start
// columns send sort keys it doesn't know, so they only reverse its order (descending). The spec
// therefore checks the rows in any order, and sorts by type.

// the monitoring list shows running and test-run exams only
const MONITORED_ROWS = [
    SEEDED_EXAM.testRun,
    SEEDED_EXAM.runningByod,
    SEEDED_EXAM.runningUndefined,
];

test.use({ timezoneId: TESTMAIN_TIME_ZONE });

test.describe("07 Monitoring - list", () => {
    test("A lists the running and test-run exams", async ({
        monitoringExams,
    }) => {
        await monitoringExams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await monitoringExams.table.expectRowsInAnyOrder(MONITORED_ROWS);

        await test.step("the cells show the exam", async () => {
            const exam = SEEDED_EXAM.runningByod;
            await expect(
                monitoringExams.table.cell(exam, MONITORING_COLUMN.name),
            ).toHaveText(`${EXAM_SEED_SEARCH_TOKEN}-04`);
            await expect(
                monitoringExams.table.cell(exam, MONITORING_COLUMN.start),
            ).toHaveText("January 10, 2020 • 12:00");
            await expect(
                monitoringExams.table.cell(exam, MONITORING_COLUMN.end),
            ).toHaveText("December 31, 2099 • 12:00");
            await expect(
                monitoringExams.table.cell(exam, MONITORING_COLUMN.type),
            ).toHaveText("BYOD");
            await expect(
                monitoringExams.table.cell(exam, MONITORING_COLUMN.status),
            ).toHaveText("Running");
            await expect(
                monitoringExams.table.cell(
                    SEEDED_EXAM.testRun,
                    MONITORING_COLUMN.status,
                ),
            ).toHaveText("Test Run");
        });
    });

    test("B filters by status, type and start date", async ({
        monitoringExams,
    }) => {
        await monitoringExams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await monitoringExams.table.expectRowVisible(SEEDED_EXAM.testRun);

        await test.step("status Test Run", async () => {
            await monitoringExams.expectListRequestSucceeded(() =>
                monitoringExams.toggleStatusFilter("TEST_RUN"),
            );
            await monitoringExams.table.expectRows([SEEDED_EXAM.testRun]);
        });

        await test.step("status Running", async () => {
            await monitoringExams.expectListRequestSucceeded(() =>
                monitoringExams.toggleStatusFilter("RUNNING"),
            );
            await monitoringExams.table.expectRowsInAnyOrder([
                SEEDED_EXAM.runningByod,
                SEEDED_EXAM.runningUndefined,
            ]);
        });

        await test.step("and type BYOD", async () => {
            await monitoringExams.expectListRequestSucceeded(() =>
                monitoringExams.toggleTypeFilter("BYOD"),
            );
            await monitoringExams.table.expectRows([SEEDED_EXAM.runningByod]);
        });

        await test.step("start date only", async () => {
            await monitoringExams.expectListRequestSucceeded(() =>
                monitoringExams.clearSearchAndFilters(),
            );
            await monitoringExams.expectListRequestSucceeded(() =>
                monitoringExams.search(EXAM_SEED_SEARCH_TOKEN),
            );
            await monitoringExams.expectListRequestSucceeded(() =>
                monitoringExams.searchBar.setDate("11.01.2020"),
            );
            await monitoringExams.table.expectRows([
                SEEDED_EXAM.runningUndefined,
            ]);
        });
    });

    test("C sorts by type", async ({ monitoringExams }) => {
        await monitoringExams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await monitoringExams.table.expectRowVisible(SEEDED_EXAM.testRun);

        // in the order of the backend's exam types: undefined, managed, BYOD, VDI
        const byType = [
            SEEDED_EXAM.runningUndefined,
            SEEDED_EXAM.runningByod,
            SEEDED_EXAM.testRun,
        ];

        await test.step("ascending", async () => {
            await monitoringExams.expectListRequestSucceeded(() =>
                monitoringExams.table.sortByColumn(MONITORING_COLUMN.type),
            );
            await monitoringExams.table.expectRows(byType);
        });

        await test.step("descending", async () => {
            await monitoringExams.expectListRequestSucceeded(() =>
                monitoringExams.table.sortByColumn(MONITORING_COLUMN.type),
            );
            await monitoringExams.table.expectRows([...byType].reverse());
        });
    });

    test("D pages through the exams", async ({ monitoringExams }) => {
        const { searchToken, ids } = MONITORING_LIST_EXAM;
        await monitoringExams.gotoAndSearch(searchToken);
        await monitoringExams.table.expectRowsInAnyOrder(ids);

        await monitoringExams.expectListRequestSucceeded(() =>
            monitoringExams.table.setItemsPerPage(5),
        );
        await expect.poll(() => monitoringExams.table.rowIds()).toHaveLength(5);
        const firstPage = await monitoringExams.table.rowIds();
        expect(await monitoringExams.table.hasPage(3)).toBe(false);

        await monitoringExams.expectListRequestSucceeded(() =>
            monitoringExams.table.goToPage(2),
        );
        await monitoringExams.table.expectRowsInAnyOrder(
            ids.filter((id) => !firstPage.includes(String(id))),
        );
    });
});
