import { type Page, type Request, type Route } from "@playwright/test";

import type {
    ClientConnectionData,
    ClientInstruction,
    ClientMonitoringDataView,
    ClientStaticData,
    PageExtendedClientEvent,
} from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { CLIENT_INSTRUCTION_TYPE } from "@/models/monitoringConnection.ts";

import { getOnly, json } from "./mock-backend.ts";
import {
    ASK_GRANTS,
    ASK_KEYS,
    buildMonitoringOverview,
    CLIENT_EVENTS,
    CLIENT_STATUS,
    type MockAskGrant,
    type MockClientNotification,
    type MockMonitoringConnection,
    MONITORED_EXAM,
    MONITORED_EXAM_ID,
    MONITORED_EXAM_WITH_SPS_ID,
    MONITORING_CLIENT_GROUPS,
    MONITORING_CONNECTIONS,
    MONITORING_INDICATORS,
    MONITORING_NOTIFICATIONS,
    notification,
    NOTIFICATION_FLAGS,
} from "./monitoring-mock-data.ts";

function postOnly(
    handler: (route: Route) => Promise<void> | void,
): (route: Route) => Promise<void> | void {
    return (route) => {
        if (route.request().method() !== "POST") {
            return route.fallback();
        }
        return handler(route);
    };
}

// the bulk actions post { connectionToken: "token-1,token-2" }
function postedTokens(route: Route): string[] {
    return String(route.request().postDataJSON().connectionToken).split(",");
}

const NOTIFICATION_FLAG_BY_TYPE: Record<string, number> = {
    LOCK_SCREEN: NOTIFICATION_FLAGS.LOCK_PENDING,
    RAISE_HAND: NOTIFICATION_FLAGS.RAISE_HAND,
};

// a request parameter the way the backend's @RequestParam reads it: from the query or from the
// form-encoded body
export function requestParam(request: Request, name: string) {
    const fromQuery = new URL(request.url()).searchParams.get(name);
    if (fromQuery !== null) {
        return fromQuery;
    }
    return new URLSearchParams(request.postData() ?? "").get(name) ?? undefined;
}

// changed by the action routes (and by specs, as a SEB client would change it), so the next poll
// returns the new state
export type MonitoringMockState = {
    connections: Map<string, MockMonitoringConnection>;
    notifications: Map<string, MockClientNotification[]>;
    askGrants: MockAskGrant[];
};

export type MonitoringFilterHeaders = {
    showAll: boolean;
    states: string[];
    clientGroups: string[];
    notifications: string[];
    indicators: string[];
};

// Routes (registered after the generic ones in mock-backend.ts, so they win):
// GET  /admin-api/v1/exam/:examId/sebkeyinfo         ASK_KEYS with their connections
// GET  /admin-api/v1/exam/:examId/grant              the key grants, ASK_GRANTS at first
// POST /admin-api/v1/exam/:examId/grant/:connectionId grants the key the connection sent
// DEL  /admin-api/v1/exam/:examId/grant/:grantId     removes the grant
// GET  /admin-api/v1/seb-client-connection/list?modelIds the connections of the ids
// GET  /admin-api/v1/indicator?examId                MONITORING_INDICATORS
// GET  /admin-api/v1/client-group?examId             MONITORING_CLIENT_GROUPS
// GET  /admin-api/v1/monitoring/overview/:examId     buildMonitoringOverview(state)
// GET  /admin-api/v1/monitoring/connections/:examId  compact rows, filtered by the show-* headers
// POST /admin-api/v1/monitoring/:examId/static-client-data static rows of the posted modelIds
// GET  /admin-api/v1/monitoring/:examId/:token      single connection
// GET  /admin-api/v1/monitoring/:examId/notification/:token pending notifications
// POST /admin-api/v1/monitoring/:examId/notification/:id/:token confirm a notification
// POST /admin-api/v1/monitoring/:examId/notification/unlock-screens
// POST /admin-api/v1/monitoring/:examId/instruction  SEB_QUIT / SEB_FORCE_LOCK_SCREEN
// POST /admin-api/v1/monitoring/:examId/disable-connection
// POST /admin-api/v1/monitoring/:examId/quitAll
// GET  /admin-api/v1/seb-client-event/search         CLIENT_EVENTS, paged and filtered
// GET  /sps/proctoring/screenshot-data/*             404, so the proctoring view hides itself
// GET  /sps/proctoring/screenshot-timestamps/*       no screenshots
// Resolves with the state the routes serve.
export async function installMonitoringMocks(
    page: Page,
): Promise<MonitoringMockState> {
    const state = createMonitoringState();

    // registered first, so the more specific /monitoring/:examId/... routes below win
    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/\d+\/([^/?]+)(?:$|\?)/,
        getOnly((route, url) => {
            const connection = state.connections.get(
                decodeURIComponent(url.pathname.split("/").pop() ?? ""),
            );
            if (!connection) {
                return json(route, {}, 404);
            }
            return json(route, toSingleConnection(connection));
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/\d+\/notification\/([^/?]+)(?:$|\?)/,
        getOnly((route, url) =>
            json(
                route,
                state.notifications.get(url.pathname.split("/").pop() ?? "") ??
                    [],
            ),
        ),
    );

    await page.route(
        /\/api\/admin-api\/v1\/exam\/(\d+)\/sebkeyinfo(?:$|\?)/,
        getOnly((route, url) => {
            const examId = Number(url.pathname.split("/").at(-2));
            return json(
                route,
                examId === MONITORED_EXAM_ID
                    ? toAppSignatureKeyInfos(state, examId)
                    : [],
            );
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/exam\/(\d+)\/grant(?:$|\?)/,
        getOnly((route, url) => {
            const examId = Number(url.pathname.split("/").at(-2));
            return json(
                route,
                examId === MONITORED_EXAM_ID
                    ? toSecurityKeys(state, examId)
                    : [],
            );
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/exam\/(\d+)\/grant\/(\d+)(?:$|\?)/,
        (route) => {
            const request = route.request();
            const [id, , examId] = new URL(request.url()).pathname
                .split("/")
                .reverse()
                .map(Number);
            if (request.method() === "POST") {
                const grant = grantAppSignatureKey(
                    state,
                    id,
                    requestParam(request, "tag") ?? "",
                );
                return json(
                    route,
                    toSecurityKeys(state, examId).find(
                        (key) => key.id === grant.id,
                    ),
                );
            }
            if (request.method() === "DELETE") {
                state.askGrants = state.askGrants.filter((g) => g.id !== id);
                return json(route, {
                    modelId: String(id),
                    entityType: "SEB_SECURITY_KEY_REGISTRY",
                });
            }
            return route.fallback();
        },
    );

    await page.route(
        /\/api\/admin-api\/v1\/seb-client-connection\/list(?:$|\?)/,
        getOnly((route, url) => {
            const modelIds = (url.searchParams.get("modelIds") ?? "")
                .split(",")
                .map(Number);
            return json(
                route,
                [...state.connections.values()]
                    .filter((c) => modelIds.includes(c.id))
                    .map(toClientConnection),
            );
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/overview\/\d+(?:$|\?)/,
        getOnly((route) =>
            json(
                route,
                buildMonitoringOverview([...state.connections.values()]),
            ),
        ),
    );

    await page.route(
        /\/api\/admin-api\/v1\/indicator(?:$|\?)/,
        getOnly((route, url) => {
            const examId = Number(url.searchParams.get("examId"));
            if (
                examId !== MONITORED_EXAM_ID &&
                examId !== MONITORED_EXAM_WITH_SPS_ID
            ) {
                return route.fallback();
            }
            return json(route, {
                number_of_pages: 1,
                page_number: 1,
                page_size: MONITORING_INDICATORS.length,
                content: MONITORING_INDICATORS.map((indicator) => ({
                    ...indicator,
                    examId,
                })),
            });
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/client-group(?:$|\?)/,
        getOnly((route, url) => {
            const examId = Number(url.searchParams.get("examId"));
            if (
                examId !== MONITORED_EXAM_ID &&
                examId !== MONITORED_EXAM_WITH_SPS_ID
            ) {
                return route.fallback();
            }
            return json(route, {
                number_of_pages: 1,
                page_number: 1,
                page_size: MONITORING_CLIENT_GROUPS.length,
                content: MONITORING_CLIENT_GROUPS.map(
                    ({ id, name, type, typeValue }) => {
                        // the client group model skips IP range groups without their range
                        const [ipRangeStart, ipRangeEnd] =
                            typeValue.split(" - ");
                        return {
                            id,
                            examId,
                            name,
                            type,
                            ipRangeStart,
                            ipRangeEnd,
                        };
                    },
                ),
            });
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/connections\/(\d+)(?:$|\?)/,
        getOnly((route, url) => {
            const filter = parseFilterHeaders(route.request().headers());
            const connections = filterConnections(
                [...state.connections.values()],
                filter,
            );
            return json(route, {
                examId: Number(url.pathname.split("/").pop()),
                monitoringConnectionData: {
                    cons: connections.map(toCompactConnection),
                    sm: [],
                    cgm: {},
                    im: [],
                },
                screenProctoringData: [],
            });
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/\d+\/static-client-data(?:$|\?)/,
        (route) => {
            const modelIds = new URLSearchParams(
                route.request().postData() ?? "",
            )
                .get("modelIds")
                ?.split(",")
                .map(Number);
            return json(route, {
                staticClientConnectionData: [...state.connections.values()]
                    .filter((c) => modelIds?.includes(c.id))
                    .map(toStaticClientData),
                duplications: [],
            });
        },
    );

    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/\d+\/quitAll(?:$|\?)/,
        postOnly((route) => {
            quitAll(state);
            return json(route, {});
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/\d+\/instruction(?:$|\?)/,
        postOnly((route) => {
            applyInstruction(state, route.request().postDataJSON());
            return json(route, {});
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/\d+\/notification\/unlock-screens(?:$|\?)/,
        postOnly((route) => {
            unlockScreens(state, postedTokens(route));
            return json(route, {});
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/\d+\/notification\/(\d+)\/([^/?]+)(?:$|\?)/,
        postOnly((route) => {
            const [token, id] = new URL(route.request().url()).pathname
                .split("/")
                .reverse();
            confirmNotification(state, token, Number(id));
            return json(route, {});
        }),
    );

    await page.route(
        /\/api\/admin-api\/v1\/seb-client-event\/search(?:$|\?)/,
        getOnly((route, url) =>
            json(route, searchClientEvents(url.searchParams)),
        ),
    );

    await page.route(/\/api\/sps\/proctoring\/screenshot-data\//, (route) =>
        json(route, {}, 404),
    );

    await page.route(
        /\/api\/sps\/proctoring\/screenshot-timestamps\//,
        getOnly((route) => json(route, [])),
    );

    await page.route(
        /\/api\/admin-api\/v1\/monitoring\/\d+\/disable-connection(?:$|\?)/,
        postOnly((route) => {
            disableConnections(state, postedTokens(route));
            return json(route, {});
        }),
    );

    return state;
}

export function createMonitoringState(): MonitoringMockState {
    return {
        connections: new Map(
            MONITORING_CONNECTIONS.map((c) => [
                c.connectionToken,
                structuredClone(c),
            ]),
        ),
        notifications: new Map(
            MONITORING_CONNECTIONS.map((c) => [
                c.connectionToken,
                structuredClone(
                    MONITORING_NOTIFICATIONS.filter(
                        (n) => n.clientConnectionId === c.id,
                    ),
                ),
            ]),
        ),
        askGrants: structuredClone(ASK_GRANTS),
    };
}

// GET /exam/:id/sebkeyinfo: every key with the connections that sent it (id -> user session)
export function toAppSignatureKeyInfos(
    state: MonitoringMockState,
    examId: number,
) {
    const connections = [...state.connections.values()];
    return ASK_KEYS.map(({ keyValue, connectionIds }) => ({
        institutionId: MONITORED_EXAM.institutionId,
        examId,
        keyValue,
        connectionIds: Object.fromEntries(
            connections
                .filter((c) => connectionIds.includes(c.id))
                .map((c) => [String(c.id), c.examUserSessionId]),
        ),
    }));
}

// GET /exam/:id/grant
export function toSecurityKeys(state: MonitoringMockState, examId: number) {
    return state.askGrants.map(({ id, keyValue, tag }) => ({
        id,
        institutionId: MONITORED_EXAM.institutionId,
        keyType: "APP_SIGNATURE_KEY",
        keyValue,
        tag,
        examId,
    }));
}

// POST /exam/:id/grant/:connectionId grants the key the connection sent
export function grantAppSignatureKey(
    state: MonitoringMockState,
    connectionId: number,
    tag: string,
): MockAskGrant {
    const key = ASK_KEYS.find((k) => k.connectionIds.includes(connectionId));
    if (key === undefined) {
        throw new Error(`no app signature key for connection ${connectionId}`);
    }
    const grant = {
        id: Math.max(0, ...state.askGrants.map((g) => g.id)) + 1,
        keyValue: key.keyValue,
        tag,
    };
    state.askGrants.push(grant);
    return grant;
}

// GET /seb-client-connection/list: the stored connection, so a missing ping isn't a state there
export function toClientConnection(connection: MockMonitoringConnection) {
    return {
        id: connection.id,
        institutionId: MONITORED_EXAM.institutionId,
        examId: MONITORED_EXAM_ID,
        status:
            connection.status === CLIENT_STATUS.MISSING
                ? CLIENT_STATUS.ACTIVE
                : connection.status,
        connectionToken: connection.connectionToken,
        examUserSessionId: connection.examUserSessionId,
        clientAddress: "10.0.0.1",
        clientOsName: "Windows 11",
        clientVersion: "3.9.0",
    };
}

function removeNotifications(
    state: MonitoringMockState,
    connectionToken: string,
    keep: (n: MockClientNotification) => boolean,
) {
    state.notifications.set(
        connectionToken,
        (state.notifications.get(connectionToken) ?? []).filter(keep),
    );
}

export function parseFilterHeaders(
    headers: Record<string, string>,
): MonitoringFilterHeaders {
    const list = (name: string) =>
        (headers[name] ?? "")
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean);

    return {
        showAll: headers["show-all"] === "true",
        states: list("show-states"),
        clientGroups: list("show-client-groups"),
        notifications: list("show-notifications"),
        indicators: list("show-indicators"),
    };
}

export function filterConnections(
    connections: MockMonitoringConnection[],
    filter: MonitoringFilterHeaders,
): MockMonitoringConnection[] {
    if (filter.showAll) {
        return connections;
    }

    // shortcut: show-indicators is ignored, add it once a spec filters by indicator
    return connections.filter(
        (c) =>
            (filter.states.length === 0 || filter.states.includes(c.status)) &&
            (filter.clientGroups.length === 0 ||
                c.groupIds.some((id) =>
                    filter.clientGroups.includes(String(id)),
                )) &&
            (filter.notifications.length === 0 ||
                filter.notifications.some(
                    (type) => c.flags & (NOTIFICATION_FLAG_BY_TYPE[type] ?? 0),
                )),
    );
}

// a missing ping is a notification flag in the monitoring rows, never a state (st)
export function toCompactConnection(
    connection: MockMonitoringConnection,
): ClientMonitoringDataView {
    return {
        id: connection.id,
        nf: connection.flags,
        st:
            connection.status === CLIENT_STATUS.MISSING
                ? CLIENT_STATUS.ACTIVE
                : connection.status,
        iv: Object.fromEntries(
            Object.entries(connection.indicatorValues).map(([id, value]) => [
                id,
                String(value),
            ]),
        ),
    };
}

export function toStaticClientData(
    connection: MockMonitoringConnection,
): ClientStaticData {
    return {
        id: connection.id,
        connectionToken: connection.connectionToken,
        examUserSessionId: connection.examUserSessionId,
        ask: "",
        seb_info: connection.sebInfo,
        cg: connection.groupIds,
    };
}

// a missing ping is a flag (miss) next to the stored status, as in the monitoring rows
export function toSingleConnection(
    connection: MockMonitoringConnection,
): ClientConnectionData {
    return {
        miss: (connection.flags & NOTIFICATION_FLAGS.MISSING) > 0,
        "p-ls": (connection.flags & NOTIFICATION_FLAGS.LOCK_PENDING) > 0,
        "p-rh": (connection.flags & NOTIFICATION_FLAGS.RAISE_HAND) > 0,
        iVal: Object.entries(connection.indicatorValues).map(([id, val]) => ({
            id: Number(id),
            val,
        })),
        cg: connection.groupIds,
        cdat: {
            clientAddress: `10.0.0.${connection.id}`,
            connectionToken: connection.connectionToken,
            examId: MONITORED_EXAM.id,
            examUserSessionId: connection.examUserSessionId,
            id: connection.id,
            institutionId: MONITORED_EXAM.institutionId,
            seb_info: connection.sebInfo,
            status:
                connection.status === CLIENT_STATUS.MISSING
                    ? CLIENT_STATUS.ACTIVE
                    : connection.status,
        },
    };
}

// tokens arrive comma-joined, e.g. "token-1,token-2"
export function applyInstruction(
    state: MonitoringMockState,
    instruction: ClientInstruction,
): void {
    for (const token of (instruction.connectionToken ?? "").split(",")) {
        const connection = state.connections.get(token);
        if (!connection) {
            continue;
        }
        if (
            instruction.type === CLIENT_INSTRUCTION_TYPE.SEB_FORCE_LOCK_SCREEN
        ) {
            connection.flags |= NOTIFICATION_FLAGS.LOCK_PENDING;
            state.notifications.set(token, [
                ...(state.notifications.get(token) ?? []),
                notification(
                    connection.id,
                    "LOCK_SCREEN",
                    String(instruction.attributes?.message ?? ""),
                ),
            ]);
        }
        // the real backend closes the connection only once SEB has quit
        if (instruction.type === CLIENT_INSTRUCTION_TYPE.SEB_QUIT) {
            connection.status = CLIENT_STATUS.CLOSED;
        }
    }
}

export function unlockScreens(
    state: MonitoringMockState,
    connectionTokens: string[],
): void {
    for (const token of connectionTokens) {
        const connection = state.connections.get(token);
        if (connection) {
            connection.flags &= ~NOTIFICATION_FLAGS.LOCK_PENDING;
            removeNotifications(
                state,
                token,
                (n) => n.notificationType !== "LOCK_SCREEN",
            );
        }
    }
}

export function disableConnections(
    state: MonitoringMockState,
    connectionTokens: string[],
): void {
    for (const token of connectionTokens) {
        const connection = state.connections.get(token);
        if (connection) {
            connection.status = CLIENT_STATUS.DISABLED;
            // otherwise the row keeps showing "Missing"
            connection.flags &= ~NOTIFICATION_FLAGS.MISSING;
        }
    }
}

export function quitAll(state: MonitoringMockState): void {
    for (const connection of state.connections.values()) {
        if (connection.status === CLIENT_STATUS.ACTIVE) {
            connection.status = CLIENT_STATUS.CLOSED;
        }
    }
}

export function confirmNotification(
    state: MonitoringMockState,
    connectionToken: string,
    notificationId: number,
): void {
    const confirmed = state.notifications
        .get(connectionToken)
        ?.find((n) => n.id === notificationId);
    const connection = state.connections.get(connectionToken);
    if (!confirmed || !connection) {
        return;
    }
    connection.flags &= ~(
        NOTIFICATION_FLAG_BY_TYPE[confirmed.notificationType] ?? 0
    );
    removeNotifications(state, connectionToken, (n) => n.id !== notificationId);
}

export function searchClientEvents(
    params: URLSearchParams,
): PageExtendedClientEvent {
    const connectionId = Number(params.get("clientConnectionId"));
    const type = params.get("type");
    const text = params.get("text")?.toLowerCase();
    const pageSize = Number(params.get("page_size") ?? 10);
    const pageNumber = Number(params.get("page_number") ?? 1);

    // shortcut: always newest first, the sort param is ignored until a spec sorts the logs
    const events = CLIENT_EVENTS.filter(
        (e) =>
            e.clientConnectionId === connectionId &&
            (!type || e.type === type) &&
            (!text || e.text.toLowerCase().includes(text)),
    ).sort((a, b) => b.serverTime - a.serverTime);

    return {
        number_of_pages: Math.max(1, Math.ceil(events.length / pageSize)),
        page_number: pageNumber,
        page_size: pageSize,
        content: events.slice(
            (pageNumber - 1) * pageSize,
            pageNumber * pageSize,
        ),
        complete: true,
    };
}
