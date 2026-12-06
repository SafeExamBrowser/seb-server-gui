import { readFile } from "node:fs/promises";

import { ErrorCode } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import en from "@/i18n/locales/en.json" with { type: "json" };

import { ANALYZE_COLUMN } from "../../shared/page-models/models/analyze/analyze-list.model.ts";
import { waitForRequest } from "../../utils/networkAssertions";
import { expect, test } from "../fixtures/table-list-fixtures";

// The finishedexams resource only ever contains finished/archived exams
// (see mock-backend.ts FINISHED_EXAMS), independent of any status filter.
const searchName = "e2e-getall-exam";
const finishedSpsId = 9204;
const archivedId = 9205;
const finishedUndefinedId = 9206;
const EXPORT_URL = /\/api\/admin-api\/v1\/seb-client-event\/export(?:$|\?)/i;

test.describe("08 Analyze - READ Get All", () => {
    test("A searches by name and shows the matching row", async ({
        analyzeExams,
    }) => {
        await test.step("open list page", async () => {
            await analyzeExams.goto();
            expect(analyzeExams.page.url()).toContain("/analyze");
        });

        await test.step("search by name triggers list request", async () => {
            await analyzeExams.expectListRequestSucceeded(
                () => analyzeExams.search(`${searchName}-04`),
                {
                    urlMustContain: [
                        /[?&]quizName=/i,
                        encodeURIComponent(`${searchName}-04`),
                    ],
                },
            );
        });

        await test.step("the seeded finished exam row is visible", async () => {
            await analyzeExams.table.expectRowVisible(finishedSpsId);
        });
    });

    test("B filters by status and type", async ({ analyzeExams }) => {
        await analyzeExams.goto();
        await analyzeExams.expectListRequestSucceeded(() =>
            analyzeExams.search(searchName),
        );
        await analyzeExams.table.expectRowVisible(finishedSpsId);
        await analyzeExams.table.expectRowVisible(archivedId);
        await analyzeExams.table.expectRowVisible(finishedUndefinedId);

        await test.step("status=ARCHIVED narrows to the archived exam", async () => {
            await analyzeExams.expectListRequestSucceeded(
                () => analyzeExams.toggleStatusFilter("ARCHIVED"),
                { urlMustContain: [/[?&]status=ARCHIVED/i] },
            );
            await analyzeExams.table.expectRowVisible(archivedId);
            await analyzeExams.table.expectRowAbsent(finishedSpsId);
        });

        await test.step("status=FINISHED shows both finished exams", async () => {
            await analyzeExams.expectListRequestSucceeded(
                () => analyzeExams.toggleStatusFilter("FINISHED"),
                { urlMustContain: [/[?&]status=FINISHED/i] },
            );
            await analyzeExams.table.expectRowVisible(finishedSpsId);
            await analyzeExams.table.expectRowVisible(finishedUndefinedId);
            await analyzeExams.table.expectRowAbsent(archivedId);
        });

        await test.step("type=UNDEFINED (multi-select) narrows within the status filter", async () => {
            await analyzeExams.expectListRequestSucceeded(
                () => analyzeExams.toggleTypeFilter("UNDEFINED"),
                { urlMustContain: [/[?&]type=UNDEFINED/i] },
            );
            await analyzeExams.table.expectRowVisible(finishedUndefinedId);
            await analyzeExams.table.expectRowAbsent(finishedSpsId);
        });

        await test.step("clearAll resets search and filters", async () => {
            await analyzeExams.clearSearchAndFilters();
            await analyzeExams.searchBar.expectInputEmpty();
            await expect(analyzeExams.searchBar.clearAllButton).toBeHidden();
        });
    });

    test("C sorts and paginates", async ({ analyzeExams }) => {
        await analyzeExams.goto();
        await analyzeExams.expectListRequestSucceeded(() =>
            analyzeExams.search(searchName),
        );
        await analyzeExams.table.expectRowVisible(finishedSpsId);

        await test.step("sort by Name ascending triggers sort=quizName", async () => {
            await analyzeExams.expectListRequestSucceeded(
                () => analyzeExams.table.sortByColumn(ANALYZE_COLUMN.name),
                { urlMustContain: [/[?&]sort=quizName(?:&|$)/i] },
            );
        });

        await test.step("sort by Name again triggers descending sort=-quizName", async () => {
            await analyzeExams.expectListRequestSucceeded(
                () => analyzeExams.table.sortByColumn(ANALYZE_COLUMN.name),
                { urlMustContain: [/[?&]sort=-quizName/i] },
            );
        });

        await test.step("items-per-page resizes the page request (when it is a change)", async () => {
            await analyzeExams.goto();
            if ((await analyzeExams.table.currentItemsPerPage()) !== 5) {
                await analyzeExams.expectListRequestSucceeded(
                    () => analyzeExams.table.setItemsPerPage(5),
                    { urlMustContain: [/[?&]page_size=5/i] },
                );
            }
        });

        await test.step("go to page 2 if available", async () => {
            if (await analyzeExams.table.hasPage(2)) {
                await analyzeExams.expectListRequestSucceeded(
                    () => analyzeExams.table.goToPage(2),
                    { urlMustContain: [/[?&]page_number=2/i] },
                );
            }
        });
    });

    test("D shows error UI when the list request fails with 500", async ({
        analyzeExams,
    }) => {
        await analyzeExams.page.route(
            /\/api\/admin-api\/v1\/monitoring\/finishedexams(?:$|\?)/i,
            (route) =>
                route.fulfill({
                    status: 500,
                    contentType: "application/json",
                    body: JSON.stringify({
                        message: "Internal Server Error (forced by Playwright)",
                    }),
                }),
        );

        await analyzeExams.page.goto(analyzeExams.config.route);
        await analyzeExams.errorState.expectVisible();
    });

    test("E row actions: showSPS is conditional, downloadSEBLogs always fires the export request", async ({
        analyzeExams,
    }) => {
        await analyzeExams.goto();
        await analyzeExams.expectListRequestSucceeded(() =>
            analyzeExams.search(searchName),
        );
        await analyzeExams.table.expectRowVisible(finishedSpsId);
        await analyzeExams.table.expectRowVisible(archivedId);

        await test.step("showSPS is only visible on the row with screen proctoring enabled", async () => {
            await expect(
                analyzeExams.showScreenProctoringButton(finishedSpsId),
            ).toBeVisible();
            await expect(
                analyzeExams.showScreenProctoringButton(archivedId),
            ).toHaveCount(0);
        });

        await test.step("showSPS navigates to the screen proctoring search", async () => {
            await analyzeExams
                .showScreenProctoringButton(finishedSpsId)
                .click();
            await expect(analyzeExams.page).toHaveURL(/\/sp-search\?/);
        });

        await test.step("downloadSEBLogs fires the CSV export request", async () => {
            await analyzeExams.page.goto(analyzeExams.config.route);
            await analyzeExams.expectListRequestSucceeded(() =>
                analyzeExams.search(searchName),
            );

            const requestPromise = waitForRequest(
                analyzeExams.page,
                "GET",
                EXPORT_URL,
            );
            await analyzeExams.downloadSebLogsButton(archivedId).click();
            const request = await requestPromise;
            expect(request.url()).toMatch(new RegExp(`examId=${archivedId}`));
        });
    });

    test("F restores search and filters from the URL", async ({
        analyzeExams,
    }) => {
        await analyzeExams.page.goto(
            `/analyze?search=${encodeURIComponent(searchName)}&status=ARCHIVED`,
        );

        await analyzeExams.searchBar.expectInputValue(searchName);
        await analyzeExams.table.expectRowVisible(archivedId);
        await analyzeExams.table.expectRowAbsent(finishedSpsId);
    });

    test("G shows the empty state when nothing matches", async ({
        analyzeExams,
    }) => {
        await analyzeExams.goto();
        await analyzeExams.expectListRequestSucceeded(() =>
            analyzeExams.search("zzz-no-such-exam-000"),
        );
        await expect(
            analyzeExams.page.getByText("No Data Available"),
        ).toBeVisible();
    });

    test("H exports the SEB logs of an exam as a CSV file named after it", async ({
        analyzeExams,
    }) => {
        await analyzeExams.goto();
        await analyzeExams.expectListRequestSucceeded(() =>
            analyzeExams.search(searchName),
        );
        await analyzeExams.table.expectRowVisible(archivedId);

        const requestPromise = waitForRequest(
            analyzeExams.page,
            "GET",
            EXPORT_URL,
        );
        const download = await analyzeExams.downloadSebLogs(archivedId);

        const params = new URL((await requestPromise).url()).searchParams;
        expect(Object.fromEntries(params)).toMatchObject({
            examId: String(archivedId),
            exportType: "CSV",
            includeExamDetails: "true",
            includeConnectionDetails: "true",
        });
        expect(download.suggestedFilename()).toMatch(
            new RegExp(`^SEBClientLogs_${searchName}-05_.+\\.csv$`),
        );
        expect(await readFile(await download.path(), "utf8")).toBe(
            "exam,client,event\n",
        );
    });

    test("I a failing SEB log export shows an error", async ({
        analyzeExams,
    }) => {
        await analyzeExams.page.route(EXPORT_URL, (route) =>
            route.fulfill({
                status: 400,
                json: [
                    {
                        messageCode: ErrorCode.ILLEGAL_API_ARGUMENT,
                        systemMessage: "Export failed (forced by Playwright)",
                    },
                ],
            }),
        );
        await analyzeExams.goto();
        await analyzeExams.expectListRequestSucceeded(() =>
            analyzeExams.search(searchName),
        );

        await analyzeExams.downloadSebLogsButton(archivedId).click();

        await expect(
            analyzeExams.page.locator(".v-snackbar__content").first(),
        ).toContainText(en.examList.errors.downloadSEBLogsFailed);
    });
});
