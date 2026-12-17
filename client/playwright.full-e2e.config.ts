import { defineConfig, devices } from "@playwright/test";

// The full suite (tests/e2e-tests) runs against a real SEB Server with the e2e profile and its
// Flyway data, so it's not part of `npm run test:e2e` or the PR checks. Run it with
// `npx playwright test -c playwright.full-e2e.config.ts`. Without BASE_URL, Playwright starts the
// dev server (or reuses a running one), which proxies /api to VITE_DEV_API_SERVER_TARGET (.env).

const baseURL = process.env.BASE_URL || "http://localhost:8082/";

export default defineConfig({
    testDir: "tests/e2e-tests",
    // One worker: the tests share the backend's data and some build on each other.
    workers: 1,
    forbidOnly: !!process.env.CI,
    reporter: [["html", { open: "never" }]],

    webServer: process.env.BASE_URL
        ? undefined
        : { command: "npm run dev", url: baseURL, reuseExistingServer: true },

    use: {
        baseURL,
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
        ignoreHTTPSErrors: process.env.E2E_IGNORE_HTTPS_ERRORS === "true",
    },

    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
