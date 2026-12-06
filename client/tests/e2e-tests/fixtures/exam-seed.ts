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

// The start-date filter sends the picked day's local midnight, and the backend resolves it in the
// user's time zone, UTC for testmain. A spec that picks a start date runs the browser in UTC too
// (`test.use({ timezoneId: TESTMAIN_TIME_ZONE })`), so the picked day is the day the backend
// filters on.
export const TESTMAIN_TIME_ZONE = "UTC";
