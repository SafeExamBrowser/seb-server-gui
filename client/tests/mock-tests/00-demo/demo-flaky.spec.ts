import { LOGGED_OUT_STORAGE_STATE } from "../../config/auth.ts";
import { LoginPageModel } from "../../shared/page-models/models/user-account/login-page.model.ts";
import { expect, test } from "../fixtures/table-list-fixtures";

test.use({ storageState: LOGGED_OUT_STORAGE_STATE });

// DEMO, DO NOT MERGE: fails on the first try and passes on the retry, like a flaky test.
test("DEMO this test is flaky on purpose", async ({ page }, testInfo) => {
    const login = new LoginPageModel(page);
    await login.goto();
    await login.username.fill("demo-user");

    await expect(login.username).toHaveValue(
        testInfo.retry === 0 ? "wrong on purpose" : "demo-user",
    );
});
