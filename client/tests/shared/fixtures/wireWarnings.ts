import { expect, test as base } from "@playwright/test";

// what src/services/errors/wireWarnings.ts logs when a read tolerates data that doesn't match
// the model (a write rule, an unknown enum value, a skipped row)
const WIRE_WARNING_PREFIX = "[wire]";

type BaseFixtures = {
    // a spec that serves deliberately old or unknown data opts in with
    // test.use({ allowWireWarnings: true }) and asserts how the GUI copes
    allowWireWarnings: boolean;
    wireWarnings: undefined;
    uncaughtErrors: undefined;
};

// the base of both suites: fails a test when the GUI threw or logged an error, or had to
// tolerate data that doesn't match its model, so mock data and seeds stay valid
export const test = base.extend<BaseFixtures>({
    allowWireWarnings: [false, { option: true }],

    wireWarnings: [
        async ({ page, allowWireWarnings }, use) => {
            const warnings: string[] = [];
            page.on("console", (message) => {
                if (
                    message.type() === "warning" &&
                    message.text().startsWith(WIRE_WARNING_PREFIX)
                ) {
                    warnings.push(message.text());
                }
            });
            await use(undefined);
            if (!allowWireWarnings) {
                expect(
                    warnings,
                    "The GUI read data that doesn't match its model. Fix the mock data or the seed, or opt in with test.use({ allowWireWarnings: true }).",
                ).toEqual([]);
            }
        },
        { auto: true },
    ],

    uncaughtErrors: [
        async ({ page }, use) => {
            const errors: string[] = [];
            page.on("pageerror", (error) => errors.push(String(error)));
            // the production build of Vue logs an uncaught error of a component instead of
            // throwing it; a failed request is logged too, which error specs cause on purpose
            page.on("console", (message) => {
                if (
                    message.type() === "error" &&
                    !message.text().startsWith("Failed to load resource")
                ) {
                    errors.push(message.text());
                }
            });
            await use(undefined);
            expect(errors, "The GUI threw or logged an error.").toEqual([]);
        },
        { auto: true },
    ],
});
