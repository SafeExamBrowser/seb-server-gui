// Every time a read tolerates data that doesn't match the model, it says so here. Production keeps
// going; the Playwright suites fail a test that logs one (tests/shared/fixtures/wireWarnings.ts),
// so our own contract drift still fails CI.
export const WIRE_WARNING_PREFIX = "[wire]";

// the details go into the text too, so a failing test shows what was tolerated
export function warnWire(message: string, details: object) {
    // eslint-disable-next-line no-console -- the Playwright suites read these warnings
    console.warn(
        `${WIRE_WARNING_PREFIX} ${message} ${JSON.stringify(details)}`,
    );
}
