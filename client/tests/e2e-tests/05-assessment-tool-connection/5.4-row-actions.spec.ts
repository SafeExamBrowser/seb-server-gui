import type { AssessmentToolsListModel } from "../../shared/page-models/models/assessment-tool/assessment-tools-list.model.ts";
import { createMockupAssessmentTool } from "../fixtures/backend-api.ts";
import { test } from "../fixtures/table-list-fixtures";

// seeded by seb-server's V303_1__e2e_cleanup.sql; the search token matches only these rows
const SEARCH_TOKEN = "e2e-cleanup-assessment-tool";
const TOOL_TO_DELETE = { id: 9111, name: "e2e-cleanup-assessment-tool-delete" };
const TOOL_TO_DEACTIVATE = {
    id: 9112,
    name: "e2e-cleanup-assessment-tool-deactivate",
};
// created by the activate test through the REST API (see createMockupAssessmentTool)
const TOOL_TO_ACTIVATE_NAME = "e2e-cleanup-assessment-tool-activate";

// opens the list fresh from the backend and narrows it to this spec's rows
const showSpecRows = async (assessmentTools: AssessmentToolsListModel) => {
    await assessmentTools.goto();
    await assessmentTools.expectListRequestSucceeded(() =>
        assessmentTools.search(SEARCH_TOKEN),
    );
};

test.describe("05 Assessment Tools - ROW ACTIONS", () => {
    test("A deleting a tool removes it for good", async ({
        assessmentTools,
    }) => {
        await showSpecRows(assessmentTools);
        await assessmentTools.deleteRow(TOOL_TO_DELETE.id);
        await assessmentTools.table.expectRowAbsent(TOOL_TO_DELETE.id);

        await test.step("after a reload the tool is still gone", async () => {
            await showSpecRows(assessmentTools);
            await assessmentTools.table.expectRowVisible(TOOL_TO_DEACTIVATE.id);
            await assessmentTools.table.expectRowAbsent(TOOL_TO_DELETE.id);
        });
    });

    test("B deactivating a tool persists", async ({ assessmentTools }) => {
        await showSpecRows(assessmentTools);
        await assessmentTools.table.expectStatusText(
            TOOL_TO_DEACTIVATE.id,
            "Active",
        );
        await assessmentTools.changeStatus(TOOL_TO_DEACTIVATE.id);
        await assessmentTools.table.expectStatusText(
            TOOL_TO_DEACTIVATE.id,
            "Inactive",
        );

        await test.step("after a reload the tool is still inactive", async () => {
            await showSpecRows(assessmentTools);
            await assessmentTools.table.expectStatusText(
                TOOL_TO_DEACTIVATE.id,
                "Inactive",
            );
        });
    });

    test("C activating a tool persists", async ({ assessmentTools }) => {
        const toolId = await createMockupAssessmentTool(
            assessmentTools.page.request,
            TOOL_TO_ACTIVATE_NAME,
        );

        await showSpecRows(assessmentTools);
        await assessmentTools.table.expectStatusText(toolId, "Inactive");
        await assessmentTools.changeStatus(toolId);
        await assessmentTools.table.expectStatusText(toolId, "Active");

        await test.step("after a reload the tool is still active", async () => {
            await showSpecRows(assessmentTools);
            await assessmentTools.table.expectStatusText(toolId, "Active");
        });
    });
});
