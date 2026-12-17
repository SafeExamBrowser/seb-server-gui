import { expect, test as setup } from "@playwright/test";

import {
    SEB_SERVER_ADMIN_PASSWORD,
    SEB_SERVER_ADMIN_USERNAME,
} from "../utils/authenticate.ts";

// The login page needs a token from both servers (authorize() in authenticationService.ts).
const TOKEN_ENDPOINTS = [
    { server: "SEB Server", url: "/api/oauth/token" },
    { server: "Screen Proctoring", url: "/api/sps/oauth/token" },
];

setup("the backend accepts the e2e user's login", async ({ request }) => {
    const failures: string[] = [];
    for (const { server, url } of TOKEN_ENDPOINTS) {
        const response = await request.post(url, {
            form: {
                grant_type: "password",
                username: SEB_SERVER_ADMIN_USERNAME,
                password: SEB_SERVER_ADMIN_PASSWORD,
            },
        });
        if (!response.ok()) {
            failures.push(
                `${server} answered ${response.status()} for ${SEB_SERVER_ADMIN_USERNAME} at ${url}`,
            );
        }
    }
    expect(failures, "every e2e test would fail at its login").toEqual([]);
});
