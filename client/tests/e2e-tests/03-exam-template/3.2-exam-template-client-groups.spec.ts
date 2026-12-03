import en from "@/i18n/locales/en.json" with { type: "json" };

import type { ExamTemplateModel } from "../../shared/page-models/models/exam-template/exam-template.model.ts";
import type { ClientGroupInput } from "../../shared/page-models/widgets/client-groups-table.model.ts";
import { loginAsTestAdmin } from "../../utils/authenticate.ts";
import { enableExamTemplateScreenProctoring } from "../fixtures/backend-api.ts";
import { test } from "../fixtures/table-list-fixtures";

// seeded by seb-server's V302_1__e2e_exam_template_client_groups.sql
const EXAM_TEMPLATE = { id: 9201, name: "e2e-template-client-groups" };

const GROUP_TO_EDIT = {
    type: "IP_V4_RANGE",
    name: "e2e-group-edit",
    ipRangeStart: "10.0.0.1",
    ipRangeEnd: "10.0.0.50",
    screenProctoringEnabled: false,
} satisfies ClientGroupInput;

const GROUP_TO_DELETE = {
    type: "NAME_ALPHABETICAL_RANGE",
    name: "e2e-group-delete",
    nameRangeStartLetter: "A",
    nameRangeEndLetter: "M",
    screenProctoringEnabled: false,
} satisfies ClientGroupInput;

const FALLBACK_GROUP_NAME = "e2e-client-groups-fallback";

const NEW_GROUPS = [
    {
        type: "IP_V4_RANGE",
        name: "e2e-group-ip-range",
        ipRangeStart: "192.168.10.1",
        ipRangeEnd: "192.168.10.200",
        screenProctoringEnabled: true,
    },
    {
        type: "CLIENT_OS",
        name: "e2e-group-client-os",
        clientOS: "MAC_OS",
        screenProctoringEnabled: false,
    },
    {
        type: "NAME_ALPHABETICAL_RANGE",
        name: "e2e-group-name-range",
        nameRangeStartLetter: "N",
        nameRangeEndLetter: "Z",
        screenProctoringEnabled: true,
    },
] satisfies ClientGroupInput[];

test.describe("03 Exam Template - Client Groups", () => {
    test.beforeAll(async ({ playwright }, testInfo) => {
        const request = await playwright.request.newContext({
            baseURL: testInfo.project.use.baseURL,
        });
        await enableExamTemplateScreenProctoring(
            request,
            EXAM_TEMPLATE.id,
            FALLBACK_GROUP_NAME,
        );
        await request.dispose();
    });

    test.beforeEach(async ({ page, examTemplate }) => {
        await loginAsTestAdmin(page);
        await examTemplate.goto(EXAM_TEMPLATE.id);
        await examTemplate.expectExamTemplateTitleVisible(EXAM_TEMPLATE.name);
    });

    // reload, so the page shows what the backend stored
    const reload = async (examTemplate: ExamTemplateModel) => {
        await examTemplate.page.reload();
        await examTemplate.expectExamTemplateTitleVisible(EXAM_TEMPLATE.name);
    };

    test("A adds a client group of each type", async ({ examTemplate }) => {
        for (const group of NEW_GROUPS) {
            await test.step(`add ${group.type} group "${group.name}"`, async () => {
                await examTemplate.clientGroups.add(group);
                await examTemplate.clientGroups.expectRow(group);
            });
        }

        await test.step("the groups are stored", async () => {
            await reload(examTemplate);

            for (const group of NEW_GROUPS) {
                await examTemplate.clientGroups.expectRow(group);
                await examTemplate.clientGroups.expectEditDialogValues(group);
            }
            //screen proctoring applies the groups, so the fallback group is listed as well
            await examTemplate.expectClientGroupRowVisible(
                FALLBACK_GROUP_NAME,
                en.clientGroups.fields.type.types.SCREEN_PROCTORING_FALLBACK,
            );
        });
    });

    test("B edits a client group", async ({ examTemplate }) => {
        const edited = {
            ...GROUP_TO_EDIT,
            ipRangeEnd: "10.0.0.99",
            screenProctoringEnabled: true,
        } satisfies ClientGroupInput;

        await examTemplate.clientGroups.edit(GROUP_TO_EDIT.name, edited);
        await examTemplate.clientGroups.expectRow(edited);

        await test.step("the changes are stored", async () => {
            await reload(examTemplate);

            await examTemplate.clientGroups.expectRow(edited);
            await examTemplate.clientGroups.expectEditDialogValues(edited);
        });
    });

    test("C deletes a client group", async ({ examTemplate }) => {
        await examTemplate.clientGroups.expectRow(GROUP_TO_DELETE);

        await examTemplate.clientGroups.delete(GROUP_TO_DELETE.name);
        await examTemplate.clientGroups.expectRowAbsent(GROUP_TO_DELETE.name);

        await test.step("the deletion is stored", async () => {
            await reload(examTemplate);

            await examTemplate.clientGroups.expectRowAbsent(
                GROUP_TO_DELETE.name,
            );
        });
    });
});
