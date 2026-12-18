import type { Page, Route } from "@playwright/test";

import { ErrorCode } from "@/api/seb-server/generated/hey-api/types.gen.ts";

import {
    CLIENT_CONFIGURATIONS,
    CREATED_CONFIGURATION_TEMPLATE,
    CREATED_CONFIGURATION_TEMPLATE_SETTINGS,
    CREATED_EXAM_ID,
    CREATED_EXAM_TEMPLATE_ID,
    DEFAULT_EXAM_CONFIGURATION_NODE,
    EXAM_TEMPLATE_1,
    EXAM_TEMPLATE_1_CLIENT_CONFIGURATION,
    EXAM_TEMPLATE_1_CONFIGURATION_NODE,
    EXAM_TEMPLATE_NAMES,
    EXAM_TEMPLATES,
    EXAMS,
    FINISHED_EXAMS,
    GUI_ABILITIES,
    INSTITUTIONS,
    LMS_QUIZZES,
    LMS_SETUPS,
    MOCK_CURRENT_USER,
    MOCK_PASSWORD,
    MOCK_USERNAME,
    SUPERVISORS,
    TOKEN_RESPONSE,
    userAccountRows,
} from "./mock-data";

// A fully mocked SEB Server backend: auth, session bootstrap and the list /
// detail reads of every domain are served from in-memory data, so the suite
// runs hermetically against the dev server alone. Spec-level page.route
// handlers are registered AFTER these and therefore win (Playwright matches
// routes in reverse registration order); handlers that route.fallback() on
// non-matching methods drop through to the routes below.

// Re-exported so existing spec imports keep working.
export { MOCK_CURRENT_USER, MOCK_PASSWORD, MOCK_USERNAME };

type Row = Record<string, unknown>;

function textContains(row: Row, field: string, value: string | null) {
    if (!value) {
        return true;
    }
    const cell = row[field];
    return (
        typeof cell === "string" &&
        cell.toLowerCase().includes(value.toLowerCase())
    );
}

function matchesActive(row: Row, value: string | null) {
    if (value !== "true" && value !== "false") {
        return true;
    }
    return row.active === (value === "true");
}

function matchesInstitution(row: Row, value: string | null) {
    if (!value) {
        return true;
    }
    return String(row.institutionId) === value;
}

// Reproduces the backend's paged-list semantics: text params are
// case-insensitive contains-filters, `active` and `institutionId` are exact,
// `sort`/`-sort` order by field, `page_number`/`page_size` slice the result.
function pagedEnvelope(
    rows: Row[],
    url: URL,
    textFilterFields: string[],
): Row[] | object {
    const params = url.searchParams;

    let filtered = rows.filter(
        (row) =>
            textFilterFields.every((field) =>
                textContains(row, field, params.get(field)),
            ) &&
            matchesActive(row, params.get("active")) &&
            matchesInstitution(row, params.get("institutionId")),
    );

    const sort = params.get("sort");
    if (sort) {
        const key = sort.startsWith("-") ? sort.slice(1) : sort;
        filtered = [...filtered].sort((a, b) =>
            String(a[key] ?? "").localeCompare(String(b[key] ?? "")),
        );
        if (sort.startsWith("-")) {
            filtered.reverse();
        }
    }

    const pageSize = Number(params.get("page_size") ?? 10);
    const pageNumber = Number(params.get("page_number") ?? 1);
    const start = (pageNumber - 1) * pageSize;

    return {
        number_of_pages: Math.max(1, Math.ceil(filtered.length / pageSize)),
        page_number: pageNumber,
        page_size: pageSize,
        sort: sort ?? undefined,
        complete: true,
        content: filtered.slice(start, start + pageSize),
    };
}

// The exam family (exam/monitoring/analyze/archive) filters on a comma-list
// param (e.g. `status=RUNNING,TEST_RUN` from a multi-select or the callers'
// hard-coded defaults), so a row matches if its field is any of the values.
function matchesCommaList(row: Row, field: string, value: string | null) {
    if (!value) {
        return true;
    }
    return value.split(",").includes(String(row[field]));
}

function examRows(rows: Row[], params: URLSearchParams): Row[] {
    return rows.filter(
        (row) =>
            textContains(row, "quizName", params.get("quizName")) &&
            matchesCommaList(row, "status", params.get("status")) &&
            matchesCommaList(row, "type", params.get("type")),
    );
}

function examTemplateRows(rows: Row[], params: URLSearchParams): Row[] {
    return rows.filter(
        (row) =>
            textContains(row, "name", params.get("name")) &&
            matchesCommaList(row, "description", params.get("description")) &&
            matchesCommaList(row, "examType", params.get("examType")),
    );
}

// Same shape as pagedEnvelope but for the exam & exam-template family: the text filter is
// always `quizName`, and `status`/`type` are comma-list filters instead of
// the institution family's exact `active`/`institutionId` filters.
// or name`, and `description`, `exam-type`
function pagedSpecificEnvelope(
    rows: Row[],
    url: URL,
    type: string,
): Row[] | object {
    const params = url.searchParams;

    let filtered: Row[] = [];
    if (type == "exam") {
        filtered = examRows(rows, params);
    }

    if (type == "examTemplate") {
        filtered = examTemplateRows(rows, params);
    }

    const sort = params.get("sort");
    if (sort) {
        const key = sort.startsWith("-") ? sort.slice(1) : sort;
        filtered = [...filtered].sort((a, b) =>
            String(a[key] ?? "").localeCompare(String(b[key] ?? "")),
        );
        if (sort.startsWith("-")) {
            filtered.reverse();
        }
    }

    const pageSize = Number(params.get("page_size") ?? 10);
    const pageNumber = Number(params.get("page_number") ?? 1);
    const start = (pageNumber - 1) * pageSize;

    return {
        number_of_pages: Math.max(1, Math.ceil(filtered.length / pageSize)),
        page_number: pageNumber,
        page_size: pageSize,
        sort: sort ?? undefined,
        complete: true,
        content: filtered.slice(start, start + pageSize),
    };
}

export function json(route: Route, body: unknown, status = 200) {
    return route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
    });
}

export function getOnly(
    handler: (route: Route, url: URL) => Promise<void> | void,
): (route: Route) => Promise<void> | void {
    return (route) => {
        if (route.request().method() !== "GET") {
            return route.fallback();
        }
        return handler(route, new URL(route.request().url()));
    };
}

export async function installMockBackend(page: Page, browser: string) {
    // Registered first, so it is the LAST resort after every other route:
    // anything under /api/ that nothing else served fails the test instead of
    // reaching a real backend.
    await page.route(/:\/\/[^/]+\/api\//, (route) => {
        const request = route.request();
        throw new Error(
            `No mock for ${request.method()} ${new URL(request.url()).pathname}. Add it to the mock backend or to the spec.`,
        );
    });

    // --- auth ---------------------------------------------------------------
    await page.route(/\/api(?:\/sps)?\/oauth\/token(?:$|\?)/, (route) => {
        const body = new URLSearchParams(route.request().postData() ?? "");
        const grantType = body.get("grant_type");
        if (grantType === "refresh_token") {
            return json(route, TOKEN_RESPONSE);
        }
        if (
            grantType === "password" &&
            body.get("username") === MOCK_USERNAME &&
            body.get("password") === MOCK_PASSWORD
        ) {
            return json(route, TOKEN_RESPONSE);
        }
        return json(route, { error: "invalid_grant" }, 401);
    });

    await page.route(
        /\/api(?:\/sps|\/admin-api\/v1)\/useraccount\/logout(?:$|\?)/,
        (route) => json(route, {}),
    );

    // --- session bootstrap ---------------------------------------------------
    await page.route(
        /\/api\/admin-api\/v1\/useraccount\/me\/gui-abilities(?:$|\?)/,
        getOnly((route) => json(route, GUI_ABILITIES)),
    );

    await page.route(
        /\/api\/admin-api\/v1\/useraccount\/me(?:$|\?)/,
        getOnly((route) => json(route, MOCK_CURRENT_USER)),
    );

    // --- institutions ---------------------------------------------------------
    // a copy per test, changed by create, edit, status and delete (02-institution)
    const institutions: {
        id: number;
        name: string;
        active: boolean;
        logoImage?: string;
    }[] = structuredClone(INSTITUTIONS);
    const institutionById = (id: number) =>
        institutions.find((candidate) => candidate.id === id);
    // like the backend: a 404 with an api message, which the edit page shows as "not found"
    const institutionNotFound = (route: Route) =>
        json(
            route,
            [
                {
                    messageCode: ErrorCode.RESOURCE_NOT_FOUND,
                    systemMessage: "institution not found (mock)",
                },
            ],
            404,
        );
    const institutionReport = (
        id: number,
        bulkActionType: "HARD_DELETE" | "ACTIVATE" | "DEACTIVATE",
    ) => {
        const key = { modelId: String(id), entityType: "INSTITUTION" };
        return { source: [key], results: [key], errors: [], bulkActionType };
    };

    await page.route(
        /\/api\/admin-api\/v1\/info\/institution(?:$|\?)/,
        (route) =>
            json(
                route,
                institutions.map(({ id, name }) => ({
                    modelId: String(id),
                    name,
                })),
            ),
    );

    await page.route(
        /\/api\/admin-api\/v1\/institution\/\d+\/(active|inactive)(?:$|\?)/,
        (route) => {
            if (route.request().method() !== "POST") {
                return route.fallback();
            }
            const [status, id] = new URL(route.request().url()).pathname
                .split("/")
                .reverse();
            const institution = institutionById(Number(id));
            if (!institution) {
                return institutionNotFound(route);
            }
            institution.active = status === "active";
            return json(
                route,
                institutionReport(
                    institution.id,
                    institution.active ? "ACTIVATE" : "DEACTIVATE",
                ),
            );
        },
    );

    await page.route(
        /\/api\/admin-api\/v1\/institution\/\d+(?:$|\?)/,
        (route) => {
            const request = route.request();
            const id = Number(new URL(request.url()).pathname.split("/").pop());
            const institution = institutionById(id);
            if (!institution) {
                return institutionNotFound(route);
            }
            if (request.method() === "DELETE") {
                institutions.splice(institutions.indexOf(institution), 1);
                return json(route, institutionReport(id, "HARD_DELETE"));
            }
            if (request.method() !== "GET") {
                return route.fallback();
            }
            return json(route, institution);
        },
    );

    await page.route(/\/api\/admin-api\/v1\/institution(?:$|\?)/, (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (request.method() === "GET") {
            return json(route, pagedEnvelope(institutions, url, ["name"]));
        }
        // create is posted form-urlencoded
        if (request.method() === "POST") {
            const body = new URLSearchParams(request.postData() ?? "");
            const created = {
                id: Math.max(...institutions.map((i) => i.id)) + 1,
                name: body.get("name") ?? "",
                active: false,
                logoImage: body.get("logoImage") ?? undefined,
            };
            institutions.push(created);
            return json(route, created);
        }
        // edit is sent as json
        if (request.method() === "PUT") {
            const body = request.postDataJSON();
            const institution = institutionById(Number(body.id));
            if (!institution) {
                return institutionNotFound(route);
            }
            institution.name = body.name;
            institution.logoImage = body.logoImage;
            return json(route, institution);
        }
        return route.fallback();
    });

    // --- user accounts ---------------------------------------------------------
    const users = userAccountRows(browser);

    await page.route(
        /\/api\/admin-api\/v1\/useraccount(?:$|\?)/,
        getOnly((route, url) =>
            json(
                route,
                pagedEnvelope(users, url, ["surname", "name", "username"]),
            ),
        ),
    );

    await page.route(
        /\/api\/admin-api\/v1\/useraccount\/supervisors(?:$|\?)/,
        getOnly((route) => json(route, SUPERVISORS)),
    );

    await page.route(
        /\/api\/admin-api\/v1\/useraccount\/(?!me(?:$|\/|\?)|password(?:$|\?)|supervisors(?:$|\?)|register(?:$|\?))[^/?]+(?:$|\?)/,
        getOnly((route, url) => {
            const uuid = decodeURIComponent(
                url.pathname.split("/").pop() ?? "",
            );
            const user = users.find((candidate) => candidate.uuid === uuid);
            if (!user) {
                return json(route, {}, 404);
            }
            return json(route, user);
        }),
    );

    // --- assessment tools (lms-setup) -------------------------------------------
    await page.route(
        /\/api\/admin-api\/v1\/lms-setup(?:$|\?)/,
        getOnly((route, url) =>
            json(route, pagedEnvelope(LMS_SETUPS, url, ["name"])),
        ),
    );

    await page.route(
        /\/api\/admin-api\/v1\/lms-setup\/\d+(?:$|\?)/,
        getOnly((route, url) => {
            const id = Number(url.pathname.split("/").pop());
            const setup = LMS_SETUPS.find((candidate) => candidate.id === id);
            if (!setup) {
                return json(route, {}, 404);
            }
            return json(route, setup);
        }),
    );

    // --- exams of an assessment tool (exam create wizard: "select exam") -------
    await page.route(
        /\/api\/admin-api\/v1\/quiz(?:$|\?)/,
        getOnly((route, url) => {
            const params = url.searchParams;
            const quizzes = LMS_QUIZZES.filter(
                (quiz) =>
                    quiz.lms_setup_id === Number(params.get("lms_setup")) &&
                    textContains(quiz, "quiz_name", params.get("name")),
            );
            // pagedEnvelope answers complete: true, which ends the wizard's polling right away
            return json(route, pagedEnvelope(quizzes, url, []));
        }),
    );

    // --- connection configurations (client_configuration) ----------------------
    await page.route(
        /\/api\/admin-api\/v1\/client_configuration(?:$|\?)/,
        getOnly((route, url) =>
            json(route, pagedEnvelope(CLIENT_CONFIGURATIONS, url, ["name"])),
        ),
    );

    await page.route(
        /\/api\/admin-api\/v1\/client_configuration\/\d+(?:$|\?)/,
        getOnly((route, url) => {
            const id = Number(url.pathname.split("/").pop());
            const configuration = [
                ...CLIENT_CONFIGURATIONS,
                EXAM_TEMPLATE_1_CLIENT_CONFIGURATION,
            ].find((candidate) => candidate.id === id);
            if (!configuration) {
                return json(route, {}, 404);
            }
            return json(route, configuration);
        }),
    );

    // --- action prerequisites (SEBSERV-997): the reads behind "is this action
    // available yet". The mocked institution is fully set up, so every gated
    // action stays enabled.
    await page.route(
        /\/api\/admin-api\/v1\/client_configuration\/names(?:$|\?)/,
        getOnly((route, url) =>
            json(
                route,
                CLIENT_CONFIGURATIONS.filter((configuration) =>
                    matchesActive(
                        configuration,
                        url.searchParams.get("active"),
                    ),
                ).map((configuration) => ({
                    modelId: String(configuration.id),
                    entityType: "SEB_CLIENT_CONFIGURATION",
                    name: configuration.name,
                })),
            ),
        ),
    );

    await page.route(
        /\/api\/admin-api\/v1\/lms-setup\/active(?:$|\?)/,
        getOnly((route, url) =>
            json(
                route,
                pagedEnvelope(
                    LMS_SETUPS.filter((setup) => setup.active),
                    url,
                    ["name"],
                ),
            ),
        ),
    );

    // --- exam-template---------------------------------------------
    await page.route(
        /\/api\/admin-api\/v1\/exam-template\/names(?:$|\?)/,
        getOnly((route) => json(route, EXAM_TEMPLATE_NAMES)),
    );

    await page.route(
        /\/api\/admin-api\/v1\/exam-template(?:$|\?)/i,
        getOnly((route, url) =>
            json(
                route,
                pagedSpecificEnvelope(EXAM_TEMPLATES, url, "examTemplate"),
            ),
        ),
    );

    // the template saved by the create wizard, so its detail page shows what was created
    let createdExamTemplate: Row | undefined;

    await page.route(
        /\/api\/admin-api\/v1\/exam-template\/create(?:$|\?)/i,
        (route) => {
            if (route.request().method() !== "POST") {
                return route.fallback();
            }
            createdExamTemplate = {
                ...route.request().postDataJSON(),
                id: CREATED_EXAM_TEMPLATE_ID,
                institutionId: CREATED_CONFIGURATION_TEMPLATE.institutionId,
            };
            return json(route, createdExamTemplate);
        },
    );

    await page.route(
        /\/api\/admin-api\/v1\/exam-template\/(\d+)(?:$|\?)/i,
        getOnly((route, url) => {
            const id = Number(url.pathname.split("/").pop());
            if (createdExamTemplate && id === CREATED_EXAM_TEMPLATE_ID) {
                return json(route, createdExamTemplate);
            }
            return json(route, EXAM_TEMPLATE_1);
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/exam-template\/\d+\/screen-proctoring(?:$|\?)/,
        getOnly((route, url) => {
            const id = Number(url.pathname.split("/").at(-2));
            const template = EXAM_TEMPLATES.find((t) => t.id === id);
            if (!template) {
                return json(route, [], 404);
            }
            const attributes = template.EXAM_ATTRIBUTES;
            return json(route, {
                ...attributes,
                id,
                enableScreenProctoring:
                    attributes.enableScreenProctoring === "true",
            });
        }),
    );

    // --- SEB settings of the temporary configuration template (exam-template wizard step 2)
    await page.route(
        /\/api\/admin-api\/v1\/exam-template\/create-config-template(?:$|\?)/i,
        (route) => json(route, CREATED_CONFIGURATION_TEMPLATE),
    );

    const sebSettings = new Map(
        CREATED_CONFIGURATION_TEMPLATE_SETTINGS.map((setting) => [
            setting.id,
            { ...setting },
        ]),
    );

    await page.route(
        /\/api\/admin-api\/v1\/config-template\/seb-settings\/\d+(?:$|\?)/,
        (route) => {
            const request = route.request();
            const url = new URL(request.url());

            if (request.method() === "POST") {
                const { id, value } = request.postDataJSON();
                const setting = sebSettings.get(Number(id));
                if (!setting) {
                    return json(route, {}, 404);
                }
                setting.value = String(value);
                return json(route, { id: setting.id, value: setting.value });
            }

            return json(route, {
                viewType: url.searchParams.get("viewType"),
                configurationNodeId: CREATED_CONFIGURATION_TEMPLATE.id,
                configurationId: CREATED_CONFIGURATION_TEMPLATE.id,
                attributes: {},
                singleValues: Object.fromEntries(
                    [...sebSettings.values()].map((setting) => [
                        setting.name,
                        { id: setting.id, value: setting.value },
                    ]),
                ),
                tableValues: {},
            });
        },
    );

    // --- configuration nodes (SEB Settings box on the exam-template and the exam detail page)
    await page.route(
        /\/api\/admin-api\/v1\/configuration-node\/\d+(?:$|\?)/,
        getOnly((route, url) => {
            const id = url.pathname.split("/").pop();
            if (id === String(CREATED_CONFIGURATION_TEMPLATE.id)) {
                return json(route, CREATED_CONFIGURATION_TEMPLATE);
            }
            if (id === String(DEFAULT_EXAM_CONFIGURATION_NODE.id)) {
                return json(route, DEFAULT_EXAM_CONFIGURATION_NODE);
            }
            if (id !== String(EXAM_TEMPLATE_1_CONFIGURATION_NODE.id)) {
                return json(route, {}, 404);
            }
            return json(route, EXAM_TEMPLATE_1_CONFIGURATION_NODE);
        }),
    );

    // --- certificates (empty default; certificate specs mock their own list, this
    // also feeds the encryption-certificate dropdown on the connection-config form)
    await page.route(
        /\/api\/admin-api\/v1\/certificate(?:$|\?)/,
        getOnly((route, url) => json(route, pagedEnvelope([], url, ["alias"]))),
    );

    // --- exams (06-exam and 09-archive both read the /exam collection, the create wizard posts
    // to it and the detail page puts to it) ---
    // the exam imported by the create wizard, so the list and its detail page show what was imported
    let createdExam: Row | undefined;

    // changed on the exam detail page (6.3), so the next read shows the change
    const examChanges = new Map<number, Row>();
    const deletedExamIds = new Set<number>();
    const sebLockedExamIds = new Set<number>();
    const browserExamKeys = new Map<number, string[]>();

    const currentExams = (): Row[] =>
        (createdExam ? [...EXAMS, createdExam] : EXAMS)
            .filter((exam) => !deletedExamIds.has(Number(exam.id)))
            .map((exam) => ({ ...exam, ...examChanges.get(Number(exam.id)) }));
    const currentExam = (id: number) =>
        currentExams().find((exam) => Number(exam.id) === id);
    const examIdOf = (url: string) =>
        Number(/\/(\d+)(?:\/|$|\?)/.exec(url)?.[1]);

    await page.route(/\/api\/admin-api\/v1\/exam(?:$|\?)/, (route) => {
        const request = route.request();

        if (request.method() === "GET") {
            return json(
                route,
                pagedSpecificEnvelope(
                    currentExams(),
                    new URL(request.url()),
                    "exam",
                ),
            );
        }
        // the detail page saves the whole exam; like the backend, the url and description
        // of an exam with URL arrive in additionalAttributes and come back at top level
        if (request.method() === "PUT") {
            const sent = request.postDataJSON();
            const updated = {
                ...sent,
                quiz_start_url:
                    sent.additionalAttributes?.quiz_start_url ??
                    sent.quiz_start_url,
                quiz_description:
                    sent.additionalAttributes?.quiz_description ??
                    sent.quiz_description,
            };
            examChanges.set(Number(updated.id), updated);
            return json(route, updated);
        }
        if (request.method() !== "POST") {
            return route.fallback();
        }

        // the create is posted form-urlencoded, one supporter field per supervisor
        const body = new URLSearchParams(request.postData() ?? "");
        const quiz = LMS_QUIZZES.find(
            (candidate) => candidate.quiz_id === body.get("quiz_id"),
        );
        // an exam with url (06 6.3) sends name, description, times and url itself
        const timeOf = (key: string) =>
            new Date(Number(body.get(key))).toISOString();
        const source = quiz
            ? {
                  institutionId: quiz.institutionId,
                  lmsSetupId: quiz.lms_setup_id,
                  externalId: quiz.quiz_id,
                  quizName: quiz.quiz_name,
                  quiz_description: quiz.quiz_description,
                  quiz_start_url: quiz.quiz_start_url,
                  quizStartTime: quiz.quiz_start_time,
                  quizEndTime: quiz.quiz_end_time,
              }
            : {
                  institutionId: MOCK_CURRENT_USER.institutionId,
                  // the GUI sends a UUID for an exam with URL, which the backend keeps
                  externalId: body.get("externalId"),
                  quizName: body.get("quizName"),
                  quiz_description: body.get("quiz_description") ?? "",
                  quiz_start_url: body.get("quiz_start_url"),
                  quizStartTime: timeOf("quizStartTime"),
                  quizEndTime: timeOf("quizEndTime"),
              };
        if (!quiz && !body.get("quiz_start_url")) {
            return json(
                route,
                [
                    {
                        messageCode: "1002",
                        systemMessage: "quiz not found (mock)",
                    },
                ],
                400,
            );
        }

        // like the real backend: name, times and urls come from the assessment tool
        // (or the url form), the rest from what the wizard sent
        createdExam = {
            id: CREATED_EXAM_ID,
            ...source,
            lmsAvailable: true,
            type: body.get("type"),
            examTemplateId: Number(body.get("examTemplateId")),
            quitPassword: body.get("quitPassword") ?? undefined,
            supporter: body.getAll("supporter"),
            owner: MOCK_CURRENT_USER.uuid,
            status: "UP_COMING",
            active: true,
            lmsSebRestriction: false,
            lastModified: Date.now(),
            additionalAttributes: {},
            excludeFromDeletion: false,
        };
        return json(route, createdExam);
    });

    await page.route(/\/api\/admin-api\/v1\/exam\/(\d+)(?:$|\?)/, (route) => {
        const request = route.request();
        const id = examIdOf(request.url());
        if (request.method() === "DELETE") {
            deletedExamIds.add(id);
            const key = { modelId: String(id), entityType: "EXAM" };
            return json(route, {
                source: [key],
                results: [key],
                errors: [],
                bulkActionType: "HARD_DELETE",
            });
        }
        if (request.method() !== "GET") {
            return route.fallback();
        }
        const exam = currentExam(id);
        if (!exam) {
            return json(route, {}, 404);
        }
        return json(route, exam);
    });

    // archived from the archive list (9.1); like the backend, only the status changes
    await page.route(
        /\/api\/admin-api\/v1\/exam\/\d+\/archive(?:$|\?)/,
        (route) => {
            if (route.request().method() !== "PATCH") {
                return route.fallback();
            }
            const id = examIdOf(route.request().url());
            const exam = currentExam(id);
            if (!exam) {
                return json(route, {}, 404);
            }
            examChanges.set(id, { ...examChanges.get(id), status: "ARCHIVED" });
            return json(route, { ...exam, status: "ARCHIVED" });
        },
    );

    // the exclusion from deletion switched off in the archive list (9.1); like the backend without
    // a pending scheduled deletion, the answer has no body
    await page.route(
        /\/api\/admin-api\/v1\/scheduled-delete\/\d+\/unmark-exclude(?:$|\?)/,
        (route) => {
            if (route.request().method() !== "POST") {
                return route.fallback();
            }
            const id = examIdOf(route.request().url());
            if (!currentExam(id)) {
                return json(route, {}, 404);
            }
            examChanges.set(id, {
                ...examChanges.get(id),
                excludeFromDeletion: false,
            });
            return route.fulfill({ status: 200 });
        },
    );

    // screen proctoring switched on or off in the basic settings of the exam detail page (6.4)
    await page.route(
        /\/api\/admin-api\/v1\/exam\/\d+\/screen-proctoring\/activation(?:$|\?)/,
        (route) => {
            const request = route.request();
            if (request.method() !== "POST") {
                return route.fallback();
            }
            const url = new URL(request.url());
            const id = examIdOf(url.pathname);
            const exam = currentExam(id);
            if (!exam) {
                return json(route, {}, 404);
            }
            const current = exam.additionalAttributes;
            const additionalAttributes = {
                ...(typeof current === "object" ? current : {}),
                enableScreenProctoring: String(
                    url.searchParams.get("enableScreenProctoring") === "true",
                ),
            };
            examChanges.set(id, {
                ...examChanges.get(id),
                additionalAttributes,
            });
            return json(route, { ...exam, additionalAttributes });
        },
    );

    // every exam is mapped to DEFAULT_EXAM_CONFIGURATION_NODE; the basic settings of the exam
    // detail page (6.4) save the encryption password on the mapping
    const encryptSecrets = new Map<number, string>();
    const examConfigMapping = (examId: number): Row => ({
        id: examId,
        institutionId: MOCK_CURRENT_USER.institutionId,
        examId,
        configurationNodeId: DEFAULT_EXAM_CONFIGURATION_NODE.id,
        ...(encryptSecrets.has(examId)
            ? { encryptSecret: encryptSecrets.get(examId) }
            : {}),
    });

    await page.route(
        /\/api\/admin-api\/v1\/exam\/seb-settings\/\d+\/examConfigMapping(?:$|\?)/,
        getOnly((route, url) =>
            json(route, examConfigMapping(examIdOf(url.pathname))),
        ),
    );

    await page.route(
        /\/api\/admin-api\/v1\/exam-configuration-map(?:$|\?)/,
        (route) => {
            const request = route.request();
            if (request.method() !== "PUT") {
                return route.fallback();
            }
            const sent = request.postDataJSON();
            const examId = Number(sent.examId);
            if (sent.encryptSecret) {
                encryptSecrets.set(examId, sent.encryptSecret);
            } else {
                encryptSecrets.delete(examId);
            }
            return json(route, examConfigMapping(examId));
        },
    );

    // client groups of the exams, added, edited and deleted on the exam detail page (6.4);
    // the monitored exams have their own groups in monitoring-mock-backend.ts
    const clientGroups: Row[] = [];
    let nextClientGroupId = 9950;

    await page.route(/\/api\/admin-api\/v1\/client-group(?:$|\?)/, (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (request.method() === "GET") {
            const examId = Number(url.searchParams.get("examId"));
            const content = clientGroups.filter((g) => g.examId === examId);
            return json(route, {
                number_of_pages: 1,
                page_number: 1,
                page_size: content.length,
                content,
            });
        }
        // like the backend, the edit keeps the screen-proctored flag: only applying the screen
        // proctoring groups changes it
        if (request.method() === "PUT") {
            const sent = request.postDataJSON();
            const index = clientGroups.findIndex((g) => g.id === sent.id);
            if (index < 0) {
                return json(route, [], 404);
            }
            const updated: Row = {
                ...sent,
                isSPSGroup: clientGroups[index].isSPSGroup,
            };
            clientGroups[index] = updated;
            return json(route, updated);
        }
        if (request.method() !== "POST") {
            return route.fallback();
        }
        // posted form-urlencoded; like the backend, the create ignores
        // the screen-proctored flag, which applying the screen proctoring groups sets
        const body = new URLSearchParams(request.postData() ?? "");
        const created: Row = {
            ...Object.fromEntries(body),
            id: nextClientGroupId++,
            examId: Number(body.get("examId")),
            isSPSGroup: false,
        };
        clientGroups.push(created);
        return json(route, created);
    });

    await page.route(
        /\/api\/admin-api\/v1\/client-group\/\d+(?:$|\?)/,
        (route) => {
            if (route.request().method() !== "DELETE") {
                return route.fallback();
            }
            const id = examIdOf(route.request().url());
            const index = clientGroups.findIndex((g) => g.id === id);
            if (index >= 0) {
                clientGroups.splice(index, 1);
            }
            const key = { modelId: String(id), entityType: "CLIENT_GROUP" };
            return json(route, {
                source: [key],
                results: [key],
                errors: [],
                bulkActionType: "HARD_DELETE",
            });
        },
    );

    // the screen-proctored groups of an exam with screen proctoring on (6.4): the selection
    // replaces the flags of all its groups
    await page.route(
        /\/api\/admin-api\/v1\/exam\/\d+\/screen-proctoring\/apply-groups(?:$|\?)/,
        (route) => {
            const request = route.request();
            if (request.method() !== "POST") {
                return route.fallback();
            }
            const url = new URL(request.url());
            const examId = examIdOf(url.pathname);
            const exam = currentExam(examId);
            if (!exam) {
                return json(route, [], 404);
            }
            const selection = (
                url.searchParams.get("spsSEBGroupsSelection") ?? ""
            )
                .split(",")
                .filter((id) => id !== "")
                .map(Number);
            for (const group of clientGroups) {
                if (group.examId === examId) {
                    group.isSPSGroup = selection.includes(Number(group.id));
                }
            }
            return json(route, exam);
        },
    );

    // the exams offered as "Consecutive Exam" in the basic settings dialog
    await page.route(
        /\/api\/admin-api\/v1\/exam\/\d+\/followup(?:$|\?)/,
        getOnly((route) => json(route, [])),
    );

    await page.route(
        /\/api\/admin-api\/v1\/exam\/\d+\/check-seb-restriction(?:$|\?)/,
        getOnly((route, url) =>
            json(route, sebLockedExamIds.has(examIdOf(url.pathname))),
        ),
    );

    // GET reads the SEB keys, POST saves them, PUT / DELETE apply / release the SEB lock
    await page.route(
        /\/api\/admin-api\/v1\/exam\/\d+\/seb-restriction(?:$|\?)/,
        (route) => {
            const request = route.request();
            const id = examIdOf(request.url());
            if (request.method() === "GET") {
                return json(route, {
                    id,
                    configKeys: [`config-key-${id}`],
                    browserExamKeys: browserExamKeys.get(id) ?? [
                        `browser-exam-key-${id}`,
                    ],
                    // a property the SEB keys save sends back: the backend replaces the stored ones with those it gets
                    additionalProperties: { "mock-property": "kept" },
                });
            }
            if (request.method() === "POST") {
                browserExamKeys.set(id, request.postDataJSON().browserExamKeys);
            }
            if (request.method() === "PUT") {
                sebLockedExamIds.add(id);
            }
            if (request.method() === "DELETE") {
                sebLockedExamIds.delete(id);
            }
            return json(route, currentExam(id) ?? {});
        },
    );

    // calling it again while the test run is active disables it (see useTestRunAction)
    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/testrun\/\d+(?:$|\?)/,
        (route) => {
            if (route.request().method() !== "POST") {
                return route.fallback();
            }
            const id = examIdOf(route.request().url());
            const exam = currentExam(id);
            if (!exam) {
                return json(route, {}, 404);
            }
            const status =
                exam.status === "TEST_RUN" ? "UP_COMING" : "TEST_RUN";
            examChanges.set(id, { ...examChanges.get(id), status });
            return json(route, { ...exam, status });
        },
    );

    // --- active SEB clients (SEB settings box, 6.4 exam detail): none connected -----
    await page.route(
        /\/api\/admin-api\/v1\/exam\/seb-settings\/\d+\/active-seb-clients(?:$|\?)/,
        getOnly((route) => json(route, 0)),
    );

    // --- exam connection download (6.4 exam detail) -------------------------------
    await page.route(
        /\/api\/admin-api\/v1\/client_configuration\/active(?:$|\?)/,
        getOnly((route, url) =>
            json(
                route,
                pagedEnvelope(
                    CLIENT_CONFIGURATIONS.filter((c) => c.active),
                    url,
                    ["name"],
                ),
            ),
        ),
    );

    await page.route(
        /\/api\/admin-api\/v1\/client_configuration\/download\/\d+(?:$|\?)/,
        getOnly((route) =>
            route.fulfill({
                status: 200,
                contentType: "application/octet-stream",
                body: "mocked seb connection configuration",
            }),
        ),
    );

    // --- monitoring (07-monitoring) ---------------------------------------------
    await page.route(
        /\/api\/admin-api\/v1\/monitoring(?:$|\?)/,
        getOnly((route, url) =>
            json(route, pagedSpecificEnvelope(EXAMS, url, "exam")),
        ),
    );

    // --- analyze / finished exams (08-analyze) ----------------------------------
    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/finishedexams(?:$|\?)/,
        getOnly((route, url) =>
            json(route, pagedSpecificEnvelope(FINISHED_EXAMS, url, "exam")),
        ),
    );

    await page.route(
        /\/api\/sps\/proctoring\/search\/sessions\/day(?:$|\?)/,
        getOnly((route) => json(route, ["2026-01-13"])),
    );

    // --- SEB client log export (downloadSEBLogs row action on 08-analyze) ------
    await page.route(
        /\/api\/admin-api\/v1\/seb-client-event\/export(?:$|\?)/,
        getOnly((route) =>
            route.fulfill({
                status: 200,
                contentType: "text/csv",
                body: "exam,client,event\n",
            }),
        ),
    );
}
