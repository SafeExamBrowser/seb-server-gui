import type { Page, Request, Route } from "@playwright/test";

import { formParams } from "../../utils/networkAssertions.ts";

// The SEB settings controllers of exams and of configuration templates, for the SEB settings
// dialog (13.1). Each container keeps the values being edited and the published ones: publish
// copies the edited values over the published ones, undo the other way round, like the backend's
// follow-up configuration.

export const EXAM_SEB_SETTINGS_URL =
    /\/api\/admin-api\/v1\/exam\/seb-settings\/(\d+)(?:\/(table\/row|publish|undo-changes))?(?:$|\?)/;
export const TEMPLATE_SEB_SETTINGS_URL =
    /\/api\/admin-api\/v1\/config-template\/seb-settings\/(\d+)(?:\/(table\/row|publish|undo-changes))?(?:$|\?)/;

const URL_FILTER_RULES = "URLFilterRules";

type SettingValue = { id: number; value?: string };
type TableRow = Record<string, SettingValue>;
type Settings = {
    singleValues: Record<string, SettingValue>;
    urlFilterRules: TableRow[];
};

// what the tabs the specs open read; a view lists every attribute, as the backend's does
const ATTRIBUTES = {
    allowQuit: {
        id: 2,
        name: "allowQuit",
        type: "CHECKBOX",
        defaultValue: "true",
    },
    quitURLConfirm: {
        id: 68,
        name: "quitURLConfirm",
        type: "CHECKBOX",
        defaultValue: "true",
    },
    restartExamText: { id: 71, name: "restartExamText", type: "TEXT_FIELD" },
    defaultPageZoomLevel: {
        id: 1565,
        name: "defaultPageZoomLevel",
        type: "DECIMAL",
        resources: "0.25,4.0",
        defaultValue: "1.0",
    },
    URLFilterEnable: {
        id: 200,
        name: "URLFilterEnable",
        type: "CHECKBOX",
        defaultValue: "false",
    },
    URLFilterMessage: {
        id: 908,
        name: "URLFilterMessage",
        type: "RADIO_SELECTION",
        resources: "0,1",
        defaultValue: "0",
    },
    URLFilterRules: { id: 202, name: URL_FILTER_RULES, type: "TABLE" },
    "URLFilterRules.active": {
        id: 203,
        parentId: 202,
        name: "URLFilterRules.active",
        type: "CHECKBOX",
        defaultValue: "true",
    },
    "URLFilterRules.regex": {
        id: 204,
        parentId: 202,
        name: "URLFilterRules.regex",
        type: "CHECKBOX",
        defaultValue: "false",
    },
    "URLFilterRules.expression": {
        id: 205,
        parentId: 202,
        name: "URLFilterRules.expression",
        type: "TEXT_FIELD",
        defaultValue: "",
    },
    "URLFilterRules.action": {
        id: 206,
        parentId: 202,
        name: "URLFilterRules.action",
        type: "SINGLE_SELECTION",
        resources: "0,1",
        defaultValue: "0",
    },
};

const URL_FILTER_RULE_COLUMNS = [
    "URLFilterRules.active",
    "URLFilterRules.regex",
    "URLFilterRules.expression",
    "URLFilterRules.action",
] as const;

// a rule every container starts with, so a new rule gets the list index 1
export const EXISTING_URL_FILTER_RULE = "e2e-mock-existing-rule";

const copySettings = (settings: Settings) => structuredClone(settings);

// the ids of a container's values start at `firstValueId`
function initialSettings(firstValueId: number): Settings {
    let nextId = firstValueId;
    const value = (text?: string): SettingValue => ({
        id: nextId++,
        ...(text === undefined ? {} : { value: text }),
    });
    return {
        singleValues: {
            allowQuit: value("true"),
            quitURLConfirm: value("true"),
            restartExamText: value(),
            defaultPageZoomLevel: value("1.0"),
            URLFilterEnable: value("false"),
            URLFilterMessage: value("0"),
            URLFilterRules: value(),
        },
        urlFilterRules: [
            {
                "URLFilterRules.active": value("true"),
                "URLFilterRules.regex": value("false"),
                "URLFilterRules.expression": value(EXISTING_URL_FILTER_RULE),
                "URLFilterRules.action": value("1"),
            },
        ],
    };
}

type ContainerState = {
    edited: Settings;
    published: Settings;
    nextValueId: number;
    publishResponse?: unknown;
};

// `storedValues` replaces the stored value of a single setting in both containers, e.g. with one
// the GUI can't read
export async function installSEBSettingsMocks(
    page: Page,
    {
        exam,
        configurationTemplateId,
        storedValues = {},
    }: {
        exam: { id: number };
        configurationTemplateId: number;
        storedValues?: Record<string, string>;
    },
) {
    const containers = new Map<string, ContainerState>();
    const createContainer = (
        key: string,
        firstValueId: number,
        publishResponse?: unknown,
    ) => {
        const settings = initialSettings(firstValueId);
        Object.entries(storedValues).forEach(([name, value]) => {
            const stored = settings.singleValues[name];
            if (!stored) {
                throw new Error(`the SEB settings mock has no setting ${name}`);
            }
            stored.value = value;
        });
        containers.set(key, {
            edited: settings,
            published: copySettings(settings),
            nextValueId: firstValueId + 1000,
            publishResponse,
        });
        return {
            valueIds: Object.fromEntries(
                Object.entries(settings.singleValues).map(([name, value]) => [
                    name,
                    value.id,
                ]),
            ),
        };
    };

    const examContainer = createContainer(`exam/${exam.id}`, 920_100, exam);
    const templateContainer = createContainer(
        `template/${configurationTemplateId}`,
        669_100,
    );

    const tableRows = (settings: Settings) =>
        settings.urlFilterRules.map((rowValues, listIndex) => ({
            name: URL_FILTER_RULES,
            listIndex,
            rowValues,
        }));

    const json = (route: Route, body: unknown) =>
        route.fulfill({ status: 200, json: body });

    const handle = (
        route: Route,
        request: Request,
        state: ContainerState,
        containerId: number,
        action?: string,
    ) => {
        const method = request.method();
        const settings = state.edited;

        if (action === undefined && method === "GET") {
            const viewType = new URL(request.url()).searchParams.get(
                "viewType",
            );
            return json(route, {
                viewType,
                configurationNodeId: containerId,
                configurationId: containerId + 1,
                attributes: ATTRIBUTES,
                singleValues: settings.singleValues,
                tableValues: { [URL_FILTER_RULES]: tableRows(settings) },
            });
        }

        if (action === undefined && method === "POST") {
            const { id, value } = formParams(request);
            const saved = [
                ...Object.values(settings.singleValues),
                ...settings.urlFilterRules.flatMap((row) => Object.values(row)),
            ].find((setting) => setting.id === Number(id));
            if (!saved) {
                return route.fulfill({ status: 404, json: [] });
            }
            saved.value = value;
            return json(route, saved);
        }

        if (action === "table/row" && method === "POST") {
            const row = Object.fromEntries(
                URL_FILTER_RULE_COLUMNS.map((column) => [
                    column,
                    {
                        id: state.nextValueId++,
                        value: ATTRIBUTES[column].defaultValue,
                    },
                ]),
            );
            settings.urlFilterRules.push(row);
            return json(route, {
                name: URL_FILTER_RULES,
                listIndex: settings.urlFilterRules.length - 1,
                rowValues: row,
            });
        }

        if (action === "table/row" && method === "DELETE") {
            settings.urlFilterRules.splice(
                Number(formParams(request).listIndex),
                1,
            );
            return json(route, tableRows(settings));
        }

        if (action === "publish" && method === "POST") {
            state.published = copySettings(settings);
            return state.publishResponse === undefined
                ? route.fulfill({ status: 200 })
                : json(route, state.publishResponse);
        }

        if (action === "undo-changes" && method === "POST") {
            state.edited = copySettings(state.published);
            return state.publishResponse === undefined
                ? route.fulfill({ status: 200 })
                : json(route, state.publishResponse);
        }

        return route.fallback();
    };

    const routeContainers =
        (kind: "exam" | "template", pattern: RegExp) => (route: Route) => {
            const request = route.request();
            const [, id, action] = pattern.exec(request.url()) ?? [];
            const state = containers.get(`${kind}/${id}`);
            if (!state) {
                return route.fallback();
            }
            return handle(route, request, state, Number(id), action);
        };

    await page.route(
        EXAM_SEB_SETTINGS_URL,
        routeContainers("exam", EXAM_SEB_SETTINGS_URL),
    );
    await page.route(
        TEMPLATE_SEB_SETTINGS_URL,
        routeContainers("template", TEMPLATE_SEB_SETTINGS_URL),
    );

    return { exam: examContainer, template: templateContainer };
}
