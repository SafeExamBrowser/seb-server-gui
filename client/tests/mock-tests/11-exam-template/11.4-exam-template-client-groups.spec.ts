import type { Page, Request } from "@playwright/test";

import { ErrorCode } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import en from "@/i18n/locales/en.json" with { type: "json" };

import type { ClientGroupInput } from "../../shared/page-models/widgets/client-groups-table.model.ts";
import { expect, test } from "../fixtures/table-list-fixtures";
import { getOnly, json } from "../mocks/mock-backend.ts";
import { EXAM_TEMPLATE_1 } from "../mocks/mock-data";

const EXAM_TEMPLATE_DETAIL_URL =
    /\/api\/admin-api\/v1\/exam-template\/\d+(?:$|\?)/i;
const CLIENT_GROUP_URL =
    /\/api\/admin-api\/v1\/exam-template\/client-group(?:$|\?)/i;
const CLIENT_GROUP_DELETE_URL =
    /\/api\/admin-api\/v1\/exam-template\/\d+\/client-group\/\d+(?:$|\?)/i;

const isRequest = (method: string, url: RegExp) => (request: Request) =>
    request.method() === method && url.test(request.url());

// EXAM_TEMPLATE_1 has screen proctoring enabled with the APPLY_SEB_GROUPS strategy,
// so the group dialogs show the screen proctoring switch
const TEMPLATE_ID = EXAM_TEMPLATE_1.id;

const EXISTING_GROUPS = [
    {
        id: 1,
        examTemplateId: TEMPLATE_ID,
        name: "Room HG E 1",
        type: "IP_V4_RANGE",
        ipRangeStart: "192.168.1.1",
        ipRangeEnd: "192.168.1.100",
        screenProctoringEnabled: false,
    },
    {
        id: 2,
        examTemplateId: TEMPLATE_ID,
        name: "Windows Clients",
        type: "CLIENT_OS",
        clientOS: "WINDOWS",
        screenProctoringEnabled: true,
    },
    {
        id: 3,
        examTemplateId: TEMPLATE_ID,
        name: "Students A to M",
        type: "NAME_ALPHABETICAL_RANGE",
        nameRangeStartLetter: "A",
        nameRangeEndLetter: "M",
        screenProctoringEnabled: false,
    },
] as const;

const [EXISTING_IP_GROUP, EXISTING_OS_GROUP, EXISTING_NAME_GROUP] =
    EXISTING_GROUPS;

type Row = Record<string, unknown>;

// the template is served from this state, so the detail page shows what the mutations changed
async function mockClientGroups(page: Page) {
    const template = {
        ...EXAM_TEMPLATE_1,
        CLIENT_GROUP_TEMPLATES: EXISTING_GROUPS.map((group): Row => ({
            ...group,
        })),
    };
    let nextId = 100;

    await page.route(
        EXAM_TEMPLATE_DETAIL_URL,
        getOnly((route) => json(route, template)),
    );

    await page.route(CLIENT_GROUP_URL, (route) => {
        const request = route.request();

        if (request.method() === "POST") {
            // posted form-urlencoded
            const body = new URLSearchParams(request.postData() ?? "");
            const created = {
                ...Object.fromEntries(body),
                id: nextId++,
                examTemplateId: Number(body.get("examTemplateId")),
                screenProctoringEnabled:
                    body.get("screenProctoringEnabled") === "true",
            };
            template.CLIENT_GROUP_TEMPLATES.push(created);
            return json(route, created);
        }

        if (request.method() === "PUT") {
            const saved: Row = request.postDataJSON();
            template.CLIENT_GROUP_TEMPLATES =
                template.CLIENT_GROUP_TEMPLATES.map((group) =>
                    group.id === saved.id ? saved : group,
                );
            return json(route, saved);
        }

        return route.fallback();
    });

    await page.route(CLIENT_GROUP_DELETE_URL, (route) => {
        if (route.request().method() !== "DELETE") {
            return route.fallback();
        }
        const id = new URL(route.request().url()).pathname.split("/").pop();
        template.CLIENT_GROUP_TEMPLATES =
            template.CLIENT_GROUP_TEMPLATES.filter(
                (group) => String(group.id) !== id,
            );
        return json(route, { modelId: id, entityType: "CLIENT_GROUP" });
    });
}

test.describe("11 Exam Template - Client Groups", () => {
    test.use({ timezoneId: "UTC" });

    test.beforeEach(async ({ examTemplate }) => {
        await mockClientGroups(examTemplate.page);
        await examTemplate.goto(TEMPLATE_ID);
    });

    test("A shows the client groups with type and screen proctoring flag", async ({
        examTemplate,
    }) => {
        for (const group of EXISTING_GROUPS) {
            await examTemplate.clientGroups.expectRow(group);
        }

        //screen proctoring applies the groups, so the fallback group is listed as well
        await examTemplate.expectClientGroupRowVisible(
            EXAM_TEMPLATE_1.EXAM_ATTRIBUTES.spsCollectingGroupName,
            en.clientGroups.fields.type.types.SCREEN_PROCTORING_FALLBACK,
        );
        await examTemplate.clientGroups.expectRowCount(
            EXISTING_GROUPS.length + 1,
        );
    });

    test("B adds a client group of each type", async ({ examTemplate }) => {
        const page = examTemplate.page;
        const newGroups = [
            {
                group: {
                    type: "IP_V4_RANGE",
                    name: "Room HG F 2",
                    ipRangeStart: "10.0.0.1",
                    ipRangeEnd: "10.0.0.254",
                    screenProctoringEnabled: true,
                },
                body: {
                    name: "Room HG F 2",
                    type: "IP_V4_RANGE",
                    ipRangeStart: "10.0.0.1",
                    ipRangeEnd: "10.0.0.254",
                    screenProctoringEnabled: "true",
                    examTemplateId: String(TEMPLATE_ID),
                },
            },
            {
                group: {
                    type: "CLIENT_OS",
                    name: "Mac Clients",
                    clientOS: "MAC_OS",
                    screenProctoringEnabled: false,
                },
                body: {
                    name: "Mac Clients",
                    type: "CLIENT_OS",
                    clientOS: "MAC_OS",
                    screenProctoringEnabled: "false",
                    examTemplateId: String(TEMPLATE_ID),
                },
            },
            {
                group: {
                    type: "NAME_ALPHABETICAL_RANGE",
                    name: "Students N to Z",
                    nameRangeStartLetter: "N",
                    nameRangeEndLetter: "Z",
                    screenProctoringEnabled: true,
                },
                body: {
                    name: "Students N to Z",
                    type: "NAME_ALPHABETICAL_RANGE",
                    nameRangeStartLetter: "N",
                    nameRangeEndLetter: "Z",
                    screenProctoringEnabled: "true",
                    examTemplateId: String(TEMPLATE_ID),
                },
            },
        ] satisfies { group: ClientGroupInput; body: Record<string, string> }[];

        for (const { group, body } of newGroups) {
            await test.step(`add ${group.type} group "${group.name}"`, async () => {
                const request = page.waitForRequest(
                    isRequest("POST", CLIENT_GROUP_URL),
                );

                await examTemplate.clientGroups.add(group);

                //posted form-urlencoded, with the template it belongs to
                expect(
                    Object.fromEntries(
                        new URLSearchParams((await request).postData() ?? ""),
                    ),
                ).toEqual(body);
                await examTemplate.clientGroups.expectRow(group);
            });
        }

        await examTemplate.clientGroups.expectRowCount(
            EXISTING_GROUPS.length + newGroups.length + 1,
        );
    });

    test("C edits a client group of each type", async ({ examTemplate }) => {
        const page = examTemplate.page;
        const edits = [
            {
                group: {
                    type: "IP_V4_RANGE",
                    name: "Room HG E 2",
                    ipRangeStart: "192.168.2.1",
                    ipRangeEnd: "192.168.2.100",
                    screenProctoringEnabled: true,
                },
                body: {
                    id: EXISTING_IP_GROUP.id,
                    examTemplateId: TEMPLATE_ID,
                    name: "Room HG E 2",
                    type: "IP_V4_RANGE",
                    ipRangeStart: "192.168.2.1",
                    ipRangeEnd: "192.168.2.100",
                    screenProctoringEnabled: true,
                },
                before: EXISTING_IP_GROUP,
            },
            {
                group: {
                    type: "CLIENT_OS",
                    name: EXISTING_OS_GROUP.name,
                    clientOS: "I_OS_OR_IPAD_OS",
                    screenProctoringEnabled: false,
                },
                body: {
                    id: EXISTING_OS_GROUP.id,
                    examTemplateId: TEMPLATE_ID,
                    name: EXISTING_OS_GROUP.name,
                    type: "CLIENT_OS",
                    clientOS: "I_OS_OR_IPAD_OS",
                    screenProctoringEnabled: false,
                },
                before: EXISTING_OS_GROUP,
            },
            {
                group: {
                    type: "NAME_ALPHABETICAL_RANGE",
                    name: EXISTING_NAME_GROUP.name,
                    nameRangeStartLetter: "B",
                    nameRangeEndLetter: "K",
                    screenProctoringEnabled: true,
                },
                body: {
                    id: EXISTING_NAME_GROUP.id,
                    examTemplateId: TEMPLATE_ID,
                    name: EXISTING_NAME_GROUP.name,
                    type: "NAME_ALPHABETICAL_RANGE",
                    nameRangeStartLetter: "B",
                    nameRangeEndLetter: "K",
                    screenProctoringEnabled: true,
                },
                before: EXISTING_NAME_GROUP,
            },
        ] satisfies {
            group: ClientGroupInput;
            body: Row;
            before: (typeof EXISTING_GROUPS)[number];
        }[];

        for (const { group, body, before } of edits) {
            await test.step(`edit ${group.type} group "${before.name}"`, async () => {
                const request = page.waitForRequest(
                    isRequest("PUT", CLIENT_GROUP_URL),
                );

                await examTemplate.clientGroups.edit(before.name, group);

                //sent as JSON, with the id of the group and the template it belongs to
                expect((await request).postDataJSON()).toEqual(body);
                await examTemplate.clientGroups.expectRow(group);
                await examTemplate.clientGroups.expectEditDialogValues(group);
            });
        }

        //the renamed group replaced the old one
        await examTemplate.clientGroups.expectRowAbsent(EXISTING_IP_GROUP.name);
        await examTemplate.clientGroups.expectRowCount(
            EXISTING_GROUPS.length + 1,
        );
    });

    test("D deletes a client group of each type", async ({ examTemplate }) => {
        const page = examTemplate.page;

        for (const group of EXISTING_GROUPS) {
            await test.step(`delete ${group.type} group "${group.name}"`, async () => {
                const request = page.waitForRequest(
                    isRequest("DELETE", CLIENT_GROUP_DELETE_URL),
                );

                await examTemplate.clientGroups.delete(group.name);

                expect(new URL((await request).url()).pathname).toMatch(
                    new RegExp(
                        `/exam-template/${TEMPLATE_ID}/client-group/${group.id}$`,
                    ),
                );
                await examTemplate.clientGroups.expectRowAbsent(group.name);
            });
        }

        //only the screen proctoring fallback group is left
        await examTemplate.clientGroups.expectRowCount(1);
    });

    test("E a failing delete keeps the group and shows an error", async ({
        examTemplate,
    }) => {
        const page = examTemplate.page;
        await page.route(CLIENT_GROUP_DELETE_URL, (route) =>
            json(
                route,
                [
                    {
                        messageCode: ErrorCode.ILLEGAL_API_ARGUMENT,
                        systemMessage: "Delete failed (forced by Playwright)",
                    },
                ],
                400,
            ),
        );

        await examTemplate.clientGroups.delete(EXISTING_IP_GROUP.name);

        await expect(
            page.locator(".v-snackbar__content").first(),
        ).toContainText(en.examTemplateDetail.boxes.groups.errors.deleteFailed);
        await examTemplate.clientGroups.expectRow(EXISTING_IP_GROUP);
    });

    test("F a failing create keeps the dialog open with the error", async ({
        examTemplate,
    }) => {
        const page = examTemplate.page;
        const systemMessage = "Create failed (forced by Playwright)";
        await page.route(CLIENT_GROUP_URL, (route) => {
            if (route.request().method() !== "POST") {
                return route.fallback();
            }
            return json(
                route,
                [
                    {
                        messageCode: ErrorCode.ILLEGAL_API_ARGUMENT,
                        systemMessage,
                    },
                ],
                400,
            );
        });

        await examTemplate.clientGroups.addFailing(
            { type: "CLIENT_OS", name: "Linux Clients", clientOS: "WINDOWS" },
            systemMessage,
        );

        await examTemplate.clientGroups.expectRowAbsent("Linux Clients");
    });
});
