import { type Page } from "@playwright/test";

import type { TableListPageConfig } from "../../../types/table-list-page.types.ts";
import { TableListPageModel } from "../../generic-models/table-list-page.model.ts";

// Analyze has no analyze*ListConfig.ts: the list page hard-codes its route
// and testIdBase directly in index.vue, and reads headers from
// useExamTableHeaders.ts (shared with 06-exam and 07-monitoring).
export const ANALYZE_COLUMN = {
    name: "quizName",
    start: "quizStartTime",
    end: "quizEndTime",
    type: "type",
    status: "status",
} as const;

// useAnalyzeTableFilters.ts reuses the exam family's filter keys
// (EXAM_STATUS_FILTER_KEY / TYPE_FILTER_KEY) without a testIdSuffix, so
// FiltersBar.vue falls back to the section key itself.
export const ANALYZE_STATUS_FILTER_SUFFIX = "status";
export const ANALYZE_TYPE_FILTER_SUFFIX = "type";

const config: TableListPageConfig = {
    route: "/analyze",
    testIdBase: "analyze",
    listRequest: {
        method: "GET",
        urlRegex: /\/api\/admin-api\/v1\/monitoring\/finishedexams(?:$|\?)/i,
        expectedStatuses: [200, 304],
    },
};

export class AnalyzeListModel extends TableListPageModel {
    constructor(page: Page) {
        super(page, config);
    }

    async toggleStatusFilter(status: string) {
        await this.searchBar.filters.toggle(
            ANALYZE_STATUS_FILTER_SUFFIX,
            status,
        );
    }

    async toggleTypeFilter(type: string) {
        await this.searchBar.filters.toggle(ANALYZE_TYPE_FILTER_SUFFIX, type);
    }

    showScreenProctoringButton(id: string | number) {
        return this.table.rowAction(id, "showScreenProctoring");
    }

    downloadSebLogsButton(id: string | number) {
        return this.table.rowAction(id, "downloadSEBLogs");
    }

    // resolves with the download the SEB log export of the exam in the given row starts
    async downloadSebLogs(id: string | number) {
        const download = this.page.waitForEvent("download");
        await this.downloadSebLogsButton(id).click();
        return download;
    }
}
