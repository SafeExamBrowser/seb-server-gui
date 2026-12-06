import { readFile } from "node:fs/promises";

import { ANALYZE_COLUMN } from "../../shared/page-models/models/analyze/analyze-list.model.ts";
import {
    ANALYZE_LIST_EXAM,
    EXAM_SEED_SEARCH_TOKEN,
    SEEDED_EXAM,
    TESTMAIN_TIME_ZONE,
} from "../fixtures/exam-seed.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

// The backend pages the analyze list in memory and sorts it by type only: the name and start columns
// send sort keys it doesn't know, so they only reverse its order (descending). The spec therefore
// checks the rows in any order, and sorts by type.

// the analyze list shows the active finished and archived exams
const ANALYZED_ROWS = [
    SEEDED_EXAM.finishedByod,
    SEEDED_EXAM.finishedManaged,
    SEEDED_EXAM.archivedByod,
    SEEDED_EXAM.archivedVdi,
];

test.use({ timezoneId: TESTMAIN_TIME_ZONE });

test.describe("08 Analyze - list", () => {
    test("A lists the finished and archived exams, active ones only", async ({
        analyzeExams,
    }) => {
        await analyzeExams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await analyzeExams.table.expectRowsInAnyOrder(ANALYZED_ROWS);
        await analyzeExams.table.expectRowAbsent(SEEDED_EXAM.inactive);

        await test.step("the cells show the exam", async () => {
            const exam = SEEDED_EXAM.archivedVdi;
            await expect(
                analyzeExams.table.cell(exam, ANALYZE_COLUMN.name),
            ).toHaveText(`${EXAM_SEED_SEARCH_TOKEN}-09`);
            await expect(
                analyzeExams.table.cell(exam, ANALYZE_COLUMN.start),
            ).toHaveText("March 11, 2020 • 12:00");
            await expect(
                analyzeExams.table.cell(exam, ANALYZE_COLUMN.end),
            ).toHaveText("March 11, 2020 • 14:00");
            await expect(
                analyzeExams.table.cell(exam, ANALYZE_COLUMN.type),
            ).toHaveText("VDI (Virtual Desktop Infrastructure)");
            await expect(
                analyzeExams.table.cell(exam, ANALYZE_COLUMN.status),
            ).toHaveText("Archived");
        });

        await test.step("only an exam with screen proctoring offers its screen proctoring search", async () => {
            await expect(
                analyzeExams.showScreenProctoringButton(
                    SEEDED_EXAM.archivedVdi,
                ),
            ).toHaveCount(0);
            await analyzeExams.expectListRequestSucceeded(() =>
                analyzeExams.search(ANALYZE_LIST_EXAM.withLogs.name),
            );
            await expect(
                analyzeExams.showScreenProctoringButton(
                    ANALYZE_LIST_EXAM.withLogs.id,
                ),
            ).toBeVisible();
        });
    });

    test("B filters by status, type and start date", async ({
        analyzeExams,
    }) => {
        await analyzeExams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await analyzeExams.table.expectRowVisible(SEEDED_EXAM.finishedByod);

        await test.step("status Archived", async () => {
            await analyzeExams.expectListRequestSucceeded(() =>
                analyzeExams.toggleStatusFilter("ARCHIVED"),
            );
            await analyzeExams.table.expectRowsInAnyOrder([
                SEEDED_EXAM.archivedByod,
                SEEDED_EXAM.archivedVdi,
            ]);
        });

        await test.step("status Finished", async () => {
            await analyzeExams.expectListRequestSucceeded(() =>
                analyzeExams.toggleStatusFilter("FINISHED"),
            );
            await analyzeExams.table.expectRowsInAnyOrder([
                SEEDED_EXAM.finishedByod,
                SEEDED_EXAM.finishedManaged,
            ]);
        });

        await test.step("and type Managed", async () => {
            await analyzeExams.expectListRequestSucceeded(() =>
                analyzeExams.toggleTypeFilter("MANAGED"),
            );
            await analyzeExams.table.expectRows([SEEDED_EXAM.finishedManaged]);
        });

        await test.step("start date only", async () => {
            await analyzeExams.expectListRequestSucceeded(() =>
                analyzeExams.clearSearchAndFilters(),
            );
            await analyzeExams.expectListRequestSucceeded(() =>
                analyzeExams.search(EXAM_SEED_SEARCH_TOKEN),
            );
            await analyzeExams.expectListRequestSucceeded(() =>
                analyzeExams.searchBar.setDate("10.03.2020"),
            );
            await analyzeExams.table.expectRows([SEEDED_EXAM.archivedByod]);
        });
    });

    test("C sorts by type", async ({ analyzeExams }) => {
        await analyzeExams.gotoAndSearch(EXAM_SEED_SEARCH_TOKEN);
        await analyzeExams.expectListRequestSucceeded(() =>
            analyzeExams.toggleStatusFilter("FINISHED"),
        );
        await analyzeExams.table.expectRowsInAnyOrder([
            SEEDED_EXAM.finishedByod,
            SEEDED_EXAM.finishedManaged,
        ]);

        // in the order of the backend's exam types: undefined, managed, BYOD, VDI
        const byType = [SEEDED_EXAM.finishedManaged, SEEDED_EXAM.finishedByod];

        await test.step("ascending", async () => {
            await analyzeExams.expectListRequestSucceeded(() =>
                analyzeExams.table.sortByColumn(ANALYZE_COLUMN.type),
            );
            await analyzeExams.table.expectRows(byType);
        });

        await test.step("descending", async () => {
            await analyzeExams.expectListRequestSucceeded(() =>
                analyzeExams.table.sortByColumn(ANALYZE_COLUMN.type),
            );
            await analyzeExams.table.expectRows([...byType].reverse());
        });
    });

    test("D pages through the exams", async ({ analyzeExams }) => {
        const { searchToken, ids } = ANALYZE_LIST_EXAM;
        await analyzeExams.gotoAndSearch(searchToken);
        await analyzeExams.table.expectRowsInAnyOrder(ids);

        await analyzeExams.expectListRequestSucceeded(() =>
            analyzeExams.table.setItemsPerPage(5),
        );
        await expect.poll(() => analyzeExams.table.rowIds()).toHaveLength(5);
        const firstPage = await analyzeExams.table.rowIds();
        expect(await analyzeExams.table.hasPage(3)).toBe(false);

        await analyzeExams.expectListRequestSucceeded(() =>
            analyzeExams.table.goToPage(2),
        );
        await analyzeExams.table.expectRowsInAnyOrder(
            ids.filter((id) => !firstPage.includes(String(id))),
        );
    });

    test("E exports the SEB logs of an exam as CSV", async ({
        analyzeExams,
    }) => {
        const { id, name, events } = ANALYZE_LIST_EXAM.withLogs;
        await analyzeExams.gotoAndSearch(name);
        await analyzeExams.table.expectRows([id]);

        const download = await analyzeExams.downloadSebLogs(id);

        expect(download.suggestedFilename()).toMatch(
            new RegExp(`^SEBClientLogs_${name}_.+\\.csv$`),
        );
        const logs = await readFile(await download.path(), "utf8");
        const [header, ...lines] = logs.split("\n").filter(Boolean);
        expect(header).toContain("Event Type,Message");
        expect(lines).toHaveLength(events.length);
        events.forEach((event, index) => {
            expect(lines[index]).toContain(`"${event}"`);
            expect(lines[index]).toContain(`"${name}"`);
        });
    });
});
