import { expect, test } from "../fixtures/table-list-fixtures";

// DEMO, DO NOT MERGE: fails on purpose to show the trace and the screenshot in the HTML report.
// Needs no backend.
test("DEMO this test fails on purpose, open its trace", async ({ login }) => {
    await test.step("open the login page", async () => {
        await login.goto();
    });

    await test.step("fill in the form with invented values", async () => {
        await login.username.fill("demo-user");
        await login.password.fill("not-a-real-password");
        await expect(login.username).toHaveValue("demo-user");
    });

    await test.step("wrong expectation, on purpose", async () => {
        await expect(login.signInButton).toHaveText(
            "This text is wrong on purpose",
        );
    });
});
