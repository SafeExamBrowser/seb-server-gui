import { Page } from "@playwright/test";

import { LoginPageModel } from "../shared/page-models/models/user-account/login-page.model.ts";
import { expectToHaveUrl } from "./helpers.ts";

export const SEB_SERVER_ADMIN_USERNAME = "testmain";
export const SEB_SERVER_ADMIN_PASSWORD = "testmain";

export async function loginAsServerAdmin(
    page: Page,
    username: string = SEB_SERVER_ADMIN_USERNAME,
    password: string = SEB_SERVER_ADMIN_PASSWORD,
) {
    const loginPage = new LoginPageModel(page);
    await loginPage.goto();
    await loginPage.login(username, password);

    await expectToHaveUrl(page, "navigation-overview");
}

// The SEB Server access token the app keeps in localStorage (useAuthStore).
export async function storedSebAccessToken(page: Page) {
    const token = await page.evaluate(() =>
        localStorage.getItem("auth___sebAccessToken"),
    );
    if (!token) {
        throw new Error("No SEB Server access token stored");
    }
    return token;
}

export async function loginAsTestAdmin(
    page: Page,
    username: string = SEB_SERVER_ADMIN_USERNAME,
    password: string = SEB_SERVER_ADMIN_PASSWORD,
) {
    const loginPage = new LoginPageModel(page);
    await loginPage.goto();
    await loginPage.login(username, password);

    await expectToHaveUrl(page, "navigation-overview");
}
