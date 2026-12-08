// The exams seeded by seb-server's V305_1__e2e_exams.sql (institution 11, read-only); the search
// token matches only these exams.
export const EXAM_SEED_SEARCH_TOKEN = "e2e-exam-list";

export const SEEDED_EXAM = {
    upComing: 9501,
    upComingNextDay: 9502,
    testRun: 9503,
    runningByod: 9504,
    runningUndefined: 9505,
    finishedByod: 9506,
    finishedManaged: 9507,
    archivedByod: 9508,
    archivedVdi: 9509,
    inactive: 9510,
    upComingSameDay: 9511,
} as const;

// The exams seeded by seb-server's V306_1__e2e_exam_detail.sql (institution 11), one per exam detail
// flow, so no two specs change the same exam. Their names don't contain EXAM_SEED_SEARCH_TOKEN.
export const DETAIL_EXAM = {
    read: {
        id: 9601,
        name: "e2e-exam-detail-read",
        startUrl: "https://lms.example.org/e2e-exam-detail-read",
        start: "July 1, 2099 • 12:00",
        end: "July 1, 2099 • 14:00",
    },
    // an exam with URL (no assessment tool), so name and URL are editable
    edit: { id: 9602, name: "e2e-exam-detail-edit" },
    encryptPassword: { id: 9603, name: "e2e-exam-detail-encrypt" },
    testRun: { id: 9604, name: "e2e-exam-detail-test-run" },
    delete: { id: 9605, name: "e2e-exam-detail-delete" },
    // finished
    archive: { id: 9606, name: "e2e-exam-detail-archive" },
    // archived, not excluded from deletion yet
    excludeFromDeletion: { id: 9607, name: "e2e-exam-detail-exclude" },
    // from V316_1__e2e_exam_supervisors.sql: an exam with URL, supervised by testmain only
    supervisors: {
        id: 9608,
        name: "e2e-exam-detail-supervisors",
        supervisor: { username: "testmain", fullName: "Main Test" },
    },
} as const;

// The assessment tool and the exam template seeded by seb-server's V307_1__e2e_exam_create.sql
// (institution 11) for the exam create specs. The template is MANAGED, its supporter is testmain, and
// the wizard preselects both of its client groups.
export const CREATE_EXAM = {
    assessmentTool: "e2e-exam-create-assessment-tool",
    template: "e2e-exam-create-template",
    examType: "MANAGED",
    supervisor: { username: "testmain", fullName: "Main Test" },
    osGroup: "e2e-exam-create-group-os",
    ipGroup: "e2e-exam-create-group-ip",
} as const;

// The exams seeded by seb-server's V308_1__e2e_exam_seb_lock_keys.sql (institution 11), up-coming, on
// a MOCKUP assessment tool of their own, which supports the SEB restriction (the SEB lock).
export const SEB_RESTRICTION_EXAM = {
    sebLock: { id: 9801, name: "e2e-exam-seb-lock" },
    sebKeys: {
        id: 9802,
        name: "e2e-exam-seb-keys",
        browserExamKey: "e2e-exam-seb-keys-browser-exam-key",
    },
} as const;

// The exams seeded by seb-server's V309_1__e2e_exam_client_groups.sql (institution 11), up-coming, for
// the client group specs.
export const CLIENT_GROUPS_EXAM = {
    // the specs add, edit and delete its groups
    groups: { id: 9901, name: "e2e-exam-client-groups" },
    // screen proctoring on, with one screen-proctored group; read-only
    screenProctoring: {
        id: 9902,
        name: "e2e-exam-client-groups-sp",
        fallbackGroupName: "e2e-exam-client-groups-fallback",
    },
} as const;

// The exams seeded by seb-server's V310_1__e2e_exam_seb_settings_box_downloads.sql (institution 11),
// up-coming, for the connection download and the active SEB client specs.
export const CONNECTION_EXAM = {
    // no default connection configuration, so the download asks for one
    downloadFromDialog: { id: 9311, name: "e2e-exam-download-dialog" },
    // the spec sets its default connection configuration
    downloadDefault: { id: 9312, name: "e2e-exam-download-default" },
    // two SEB clients connected; read-only
    activeSebClients: { id: 9313, name: "e2e-exam-active-clients" },
} as const;

// The exams seeded by seb-server's V311_1__e2e_monitoring_lists.sql (institution 11, read-only), each
// set more than one page at page_size 5. The lists' search, filters and sort run on SEEDED_EXAM.
export const MONITORING_LIST_EXAM = {
    searchToken: "e2e-monitoring-list",
    // running
    ids: [9411, 9412, 9413, 9414, 9415, 9416],
} as const;

export const ANALYZE_LIST_EXAM = {
    searchToken: "e2e-analyze-list",
    // finished
    ids: [9421, 9422, 9423, 9424, 9425, 9426],
    // screen proctoring enabled, and one SEB client connection whose three events its log export lists
    withLogs: {
        id: 9421,
        name: "e2e-analyze-list-01",
        events: [
            "e2e-analyze-export-info",
            "e2e-analyze-export-warning",
            "e2e-analyze-export-error",
        ],
    },
} as const;

// The exams seeded by seb-server's V312_1__e2e_monitoring.sql (institution 11), running, for the
// monitoring overview specs. The seeded SEB client connections never ping: the backend marks the
// connecting and connected ones MISSING about 5 s after it loaded them, and for good.
export const MONITORING_OVERVIEW_EXAM = {
    // read-only
    overview: {
        id: 9451,
        name: "e2e-monitoring-overview",
        // the settled counts per state
        states: {
            CONNECTION_REQUESTED: 0,
            READY: 0,
            ACTIVE: 0,
            CLOSED: 1,
            DISABLED: 1,
            MISSING: 4,
        },
        missing: [
            "e2e-monitoring-overview-requested",
            "e2e-monitoring-overview-ready",
            "e2e-monitoring-overview-active-1",
            "e2e-monitoring-overview-active-2",
        ],
        // an IP range group, whose active clients are its ready and active connections
        group: { name: "e2e-monitoring-overview-room", activeClients: 2 },
        appSignatureKeys: 1,
    },
    // the spec quits its two connected SEB clients
    quitAll: {
        id: 9452,
        connectionTokens: [
            "e2e-monitoring-quit-all-connection-1",
            "e2e-monitoring-quit-all-connection-2",
        ],
    },
    // the specs grant the key that isn't granted and remove the grant of the other one
    appSignatureKeys: {
        id: 9453,
        notGranted: {
            keyValue: "e2e-monitoring-ask-key-not-granted",
            connections: ["e2e-monitoring-ask-1", "e2e-monitoring-ask-2"],
        },
        granted: {
            keyValue: "e2e-monitoring-ask-key-granted",
            connections: ["e2e-monitoring-ask-3"],
        },
    },
} as const;

// The client connections of V313_1 (by user session id) and their tokens. Their exams have a ping
// indicator without thresholds, so the connections keep their seeded states.
const clientsConnection = (name: string) => ({
    name: `e2e-monitoring-clients-${name}`,
    token: `e2e-monitoring-clients-connection-${name}`,
});
const bulkActionsConnection = (name: string) => ({
    name: `e2e-monitoring-bulk-actions-${name}`,
    token: `e2e-monitoring-bulk-actions-connection-${name}`,
});

export const MONITORING_CLIENTS_EXAM = {
    // read-only: a connection per state the database holds
    clients: {
        id: 9211,
        name: "e2e-monitoring-clients",
        connections: {
            requested: clientsConnection("requested"),
            ready: clientsConnection("ready"),
            active1: clientsConnection("active-1"),
            // has a raised hand
            active2: clientsConnection("active-2"),
            closed: clientsConnection("closed"),
            disabled: clientsConnection("disabled"),
        },
        // an IP range group of the requested, the ready and the first active connection
        group: { id: 9215, name: "e2e-monitoring-clients-room" },
    },
    // each action works on its own connections
    bulkActions: {
        id: 9212,
        name: "e2e-monitoring-bulk-actions",
        lock: [
            bulkActionsConnection("lock-1"),
            bulkActionsConnection("lock-2"),
        ],
        quit: [
            bulkActionsConnection("quit-1"),
            bulkActionsConnection("quit-2"),
        ],
        // with a pending lock screen
        unlock: [
            bulkActionsConnection("unlock-1"),
            bulkActionsConnection("unlock-2"),
        ],
        // closed
        cancel: [
            bulkActionsConnection("cancel-1"),
            bulkActionsConnection("cancel-2"),
        ],
        // for the actions of the client detail page
        detailLock: bulkActionsConnection("detail-lock"),
        detailQuit: bulkActionsConnection("detail-quit"),
        // closed
        detailCancel: bulkActionsConnection("detail-cancel"),
    },
} as const;

// The client connections of V314_1 (by user session id), their tokens and the texts of their raised
// hand and pending lock screen, which each of them has. Their exam has a ping indicator without
// thresholds, so they stay active.
const singleConnection = (name: string) => ({
    name: `e2e-monitoring-connection-${name}`,
    token: `e2e-monitoring-connection-token-${name}`,
    raiseHand: `e2e-monitoring-connection-${name}-raise-hand`,
    lockScreen: `e2e-monitoring-connection-${name}-lock-screen`,
});

export const MONITORING_CONNECTION_EXAM = {
    id: 9261,
    name: "e2e-monitoring-connection",
    // read-only: in the client group, with twelve client events
    detail: {
        ...singleConnection("detail"),
        group: "e2e-monitoring-connection-room",
        sebInfo: ["SEB:3.9.0", "OS:Windows 11", "IP:10.17.0.1"],
        // oldest first, one a minute; every third one (03, 06, 09, 12) is an error
        logs: Array.from(
            { length: 12 },
            (_, index) =>
                `e2e-monitoring-connection-log-${String(index + 1).padStart(2, "0")}`,
        ),
    },
    // the spec confirms its raised hand
    raiseHand: singleConnection("raise-hand"),
    // the spec confirms (unlocks) its lock screen
    lockScreen: singleConnection("lock-screen"),
} as const;

// The start-date filter sends the picked day's local midnight, and the backend resolves it in the
// user's time zone, UTC for testmain. A spec that picks a start date runs the browser in UTC too
// (`test.use({ timezoneId: TESTMAIN_TIME_ZONE })`), so the picked day is the day the backend
// filters on.
export const TESTMAIN_TIME_ZONE = "UTC";
