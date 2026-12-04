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

// The start-date filter sends the picked day's local midnight, and the backend resolves it in the
// user's time zone, UTC for testmain. A spec that picks a start date runs the browser in UTC too
// (`test.use({ timezoneId: TESTMAIN_TIME_ZONE })`), so the picked day is the day the backend
// filters on.
export const TESTMAIN_TIME_ZONE = "UTC";
