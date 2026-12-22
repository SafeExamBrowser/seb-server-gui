# Playwright Tests: Review and Recommendations

December 2026, based on `development` at commit `b4ff9068`.

## Summary

**The setup is good. Please keep its architecture.** The mock tests are also stable: in all my full runs on the production build, nothing failed. [The next section](#what-is-already-good-please-keep-it) shows what else is already good.

**The main problem is trust.** When a test is green, we believe that the feature works. Today, some tests stay green although something is wrong:

1. A mock is missing
2. The page crashes
3. The app shows the wrong text

[Action 1](#1-let-a-test-fail-when-a-mock-is-missing-or-the-page-has-an-error) fixes the first two. The dos and don'ts in [action 5](#5-use-the-dos-and-donts-for-every-new-test) help you to avoid all three in new tests. After [actions 2](#2-make-failures-visible-traces-and-flaky-tests) and [3](#3-make-e2e-runs-repeatable), you can see why an e2e test failed, notice flaky tests (tests that only fail sometimes), and repeat an e2e run.

Your biggest concern is that parts of the application have no tests yet. I agree that these gaps matter. That is why this review looks at the setup first: new tests help more when a run can be repeated and a failure can be understood. [Action 4](#4-decide-what-needs-an-e2e-test-then-fill-the-gaps) shows where the gaps are and suggests where to start.

This report gives recommendations. Four draft pull requests come with it: one each for [actions 1](#1-let-a-test-fail-when-a-mock-is-missing-or-the-page-has-an-error) to [3](#3-make-e2e-runs-repeatable), and a fourth that shows examples for [action 5](#5-use-the-dos-and-donts-for-every-new-test).

**How to read this report**

- **Mock tests:** the 321 tests in `client/tests/mock-tests`. The backend is fake. They run on every PR and every night. Their command is `npm run test:e2e`.
- **E2e tests:** the 89 tests in `client/tests/e2e-tests`. The backend is real. They are started by hand and run in no pipeline.
- **"8.1 E":** test E in the spec file that starts with 8.1.

**What to do, in this order**

1. [Let a test fail when a mock is missing or the page has an error](#1-let-a-test-fail-when-a-mock-is-missing-or-the-page-has-an-error)
2. [Make failures visible: traces and flaky tests](#2-make-failures-visible-traces-and-flaky-tests)
3. [Make e2e runs repeatable](#3-make-e2e-runs-repeatable)
4. [Decide what needs an e2e test, then fill the gaps](#4-decide-what-needs-an-e2e-test-then-fill-the-gaps)
5. [Use the dos and don'ts for every new test](#5-use-the-dos-and-donts-for-every-new-test)

## What is already good: please keep it

I looked at these points too, and I would not change them.

- **The architecture.** The page models and the shared setup (fixtures) are well made. Both suites share the page models, so a change in the GUI often needs only one fix.
- **The waiting.** The tests almost always wait for something visible, not for a fixed time. There is only one exception, the helper `expectNoRequest`. [Action 5](#5-use-the-dos-and-donts-for-every-new-test) shows how to do it without a fixed wait.
- **The checks on saved data.** For almost everything the app saves, a mock test also checks what the app sends.
- **E2e tests with a real backend.** They really change data, and that is right. You don't need to rewrite them so that they run without a reset: the reset before each run ([action 3](#3-make-e2e-runs-repeatable)) is enough.
- **Only Chromium, and retries on CI.** Both are the right choice.

## Five actions, in this order

### 1. Let a test fail when a mock is missing or the page has an error

**Why.** The mock backend answers every request it doesn't know with `200 {}` ("OK, but empty"). So a forgotten mock looks like a success. This happens in four green tests today: 6.2 C, 7.4 I, 8.1 E and 9.1 J. A page can also crash while its test stays green. This happens today in 7.4 I.

![A request without a mock, today and after action 1. Today: The page sends a request that has no mock → The mock backend answers 200 {} → The page shows nothing, or crashes → The test is green. After action 1: The page sends a request that has no mock → The mock backend throws an error → Playwright stops the test → The test is red and names the request.](playwright-test-review-images/graphic-1.png)

**What to do.** Review and merge the draft pull request [#306](https://github.com/SafeExamBrowser/seb-server-gui/pull/306). It has two commits:

1. **Missing mock.** The last answer of the mock backend (`client/tests/mock-tests/mocks/mock-backend.ts`) now throws an error that names the request. Playwright then fails the test. The four missing mocks are added only so that the existing tests don't fail. The tests themselves are unchanged.
2. **Page error.** A second fixture in `client/tests/shared/fixtures/wireWarnings.ts` runs automatically for every test. It fails the test when the page had an error. It works for both suites. Failed requests are ignored, because error tests cause them on purpose.

Keep both commits together. The page error check alone would turn 7.4 I red every time and 8.1 E sometimes: their mocks are missing, and the first commit adds them.

If the page error check turns a test red later, don't add an exception to make it green. Look for the cause: an error in the app, or a wrong mock. Tell your AI agent the same.

**Done when:** you delete a mock that a test uses, and the test names the missing request. You throw an error in a page, and its test fails.

### 2. Make failures visible: traces and flaky tests

**Why.** Two kinds of failures are hard to see today:

- **A failed e2e test.** A trace is a recording of the test, step by step. The e2e config records one only when a failed test is repeated (a retry), but it has no retries. So after a failed e2e test, you have only the error message: no recording and no screenshot.
- **A flaky mock test.** CI repeats a failed mock test up to two times. If it passes then, the check is green and nobody notices. This is dangerous: the cause can be a real error in the app that happens only sometimes.

**What to do.** Review and merge the draft pull request [#308](https://github.com/SafeExamBrowser/seb-server-gui/pull/308). It changes only the two Playwright config files:

1. **Keep a trace.** A failed e2e test then keeps a trace and a screenshot. After a failed run, open the report with `npx playwright show-report` (in `client/`), click the failed test and then its trace.
2. **Show flaky tests on GitHub.** GitHub then shows each flaky mock test as a message on the run. It is marked as an error, but the check stays green, so nobody is blocked. When you see a flaky test, look for its cause soon.

It also adds `forbidOnly` to the e2e config: a forgotten `test.only` fails the run when `CI` is set. The mock config already has this.

**Later,** when flaky tests are rare, let them fail the run (`--fail-on-flaky-tests`). Today this is too strict: it can block people who did nothing wrong. But still keep the retries. They show whether a test is flaky or really broken.

**Done when:** you break one e2e test on purpose, and its trace opens from the HTML report. A flaky test shows up as a message on GitHub.

### 3. Make e2e runs repeatable

**Why.** The e2e tests change the data in the database, so each run needs a fresh one. Without a reset, many tests fail on the second run. Restarting the container does not reset the data.

**What to do.** Review and merge the draft pull request [#310](https://github.com/SafeExamBrowser/seb-server-gui/pull/310). It has three parts:

1. **E2e data.** The new file `local-backend/docker-compose.e2e.yml` loads the e2e data instead of the demo data. I ran the whole suite three times this way, each time on a fresh database, and all tests passed.
2. **Login check.** One check now logs in before all e2e tests, at SEB Server and at Screen Proctoring. If a login fails, the run stops after a few seconds, and the message names the server. Today, a broken login makes almost all tests fail slowly, one after the other.
3. **README.** Until now, there were no instructions for running the e2e tests, so it took me a while to find out how. The new file `client/tests/README.md` explains it for both suites, for you and for everyone after you. AI agents can follow it, too: then they can run the e2e tests locally and check their work against the real backend. For quick checks during the work, the mock tests are better: they need no backend and no reset.

Reset **before** each run, not after: a test that fails may never reach its cleanup. The reset deletes all local data of SEB Server and Screen Proctoring.

**Next: your plan to run the e2e tests every night.** After this action, nothing in the tests stands in the way, as far as I know. I would start it soon. A nightly run shows within a day when a change in the GUI or the backend breaks something. The mock tests can't see changes in the backend.

**Done when:** you follow the README and all tests are green, twice in a row, with a reset before each run.

### 4. Decide what needs an e2e test, then fill the gaps

**Why.** Parts of the application have no e2e test, but not everything needs one. Prefer mock tests: they need no backend and no database reset, and they run on every pull request. E2e tests have one job: to check that frontend and backend work together. They don't replace the backend's own tests.

The validators generated from the OpenAPI file already do a part of this job. If SEB Server sends data in an unexpected format, the app notices it and the e2e test fails. But they check only the format. Only an e2e test can show whether saving really works.

**What to do.** Write down a rule in `client/tests/README.md`, the new file from [action 3](#3-make-e2e-runs-repeatable). There, the team can discuss it, agree on it and find it later. Also link this file in `.claude/CLAUDE.md`, so that AI agents follow the rule. Then you have less to clean up after them. I recommend this rule:

![The rule: which kind of test to write. What could break here? Frontend and backend don't fit together → E2e test: One per write operation, only the normal case: save, reload, check. One test can cover several operations. One per page that only shows data: open it and check real data. Something in the frontend → Mock test: Variants, validation, error messages and everything else in the GUI. Something in the backend → Backend test: Its rules and calculations in detail. These tests belong to the backend, not to our two suites.](playwright-test-review-images/graphic-3.png)

Then use this rule to fill the gaps. The table shows where they are. It counts write operations: everything in the GUI that changes data in the backend.

![77 write operations: 49 with an e2e test, 18 only with a mock test, 10 without any test.](playwright-test-review-images/graphic-2.png)

*All 77 write operations, counted in the code.*

| Area | Write operations | Without an e2e test |
| --- | --- | --- |
| User accounts | **6**: 6 only mock | create, edit, change password, activate, deactivate, delete |
| Exam templates | **11**: 5 e2e · 6 no test | edit, copy, delete; add, edit and delete an indicator |
| Institutions | **5**: 5 only mock | create, edit, activate, deactivate, delete |
| Scheduled deletion | **4**: 2 e2e · 2 no test | create, cancel |
| Assessment tools | **5**: 3 e2e · 2 only mock | create, edit |
| Connection configurations | **5**: 3 e2e · 2 only mock | create, edit |
| Screen proctoring of an exam | **2**: 2 only mock | switch on or off, apply groups |
| Certificates | **2**: 1 e2e · 1 only mock | upload |
| Login and registration | **6**: 5 e2e · 1 no test | automatic login (needs a real LMS, so not testable now) |
| Screen proctoring search | **1**: 1 no test | delete sessions (not testable now: a TODO in `client/src/services/screen-proctoring/searchService.ts` says that the URL is wrong) |
| Exams | **12**: 12 e2e | – |
| SEB settings | **11**: 11 e2e | – |
| Monitoring | **7**: 7 e2e | – |

Here are some ideas where to start:

- **User accounts.** Create a new user for this test. Don't use `testmain`: almost all other tests log in with it.
- **Exam templates.** No test saves a change to a template or its indicators today.
- **Screen proctoring of an exam.** Here, two servers must work together: SEB Server and Screen Proctoring.

**Done when:** the rule is in `client/tests/README.md`, and `.claude/CLAUDE.md` links to it. Filling the gaps is ongoing work.

### 5. Use the dos and don'ts for every new test

**Why.** They make new tests more reliable and easier to maintain: a test should fail exactly when something is broken. Most of the rules come from problems that I found in the current tests. The others are good habits to keep.

**What to do.** Copy this list into `client/tests/README.md`, next to the rule from [action 4](#4-decide-what-needs-an-e2e-test-then-fill-the-gaps). `.claude/CLAUDE.md` links to this file, so AI agents follow the list, too. Read it with the team, talk about the reasons, and use it in code reviews. Don't clean up all old tests at once. Improve only the tests you work on anyway.

| Do | Don't |
| --- | --- |
| **Skip a test visibly:** use `test.fixme` and give a reason. The report then lists it. | Comment out test code. Nobody sees that it is missing. |
| **Write important texts into the test,** such as a status or an error message: `"Not Granted"`. | Read them from `en.json`. The app uses the same file, so both are wrong together. I tried it: I changed "Not Granted" to "Granted" there, and the tests stayed green. |
| **Check what must be there.** Mock data never changes, so you know what the page must show. | Put an `if` around a check. In 8 of 19 places in the mock tests, the code inside the `if` never runs. |
| **See your test fail once** ("red-green" in test-driven development). Break the app on purpose, run the test, then undo the change. | Trust a test that you have only seen green. |
| **Check what the app sends** in mock tests, for example the body of a save. | Check only that a request was sent. The mock accepts almost everything. |
| **Wait for something visible,** then check. | Wait for a fixed time. Nobody can predict how long a request takes, and the test misses everything that comes later. The helper `expectNoRequest` (`client/tests/utils/networkAssertions.ts`) does this, too: it waits 300 ms. Use `recordRequests` from [#311](https://github.com/SafeExamBrowser/seb-server-gui/pull/311) instead. |
| **Put `await` before every check, and let the check wait:** `await expect(locator).toBeVisible()`. | Forget the `await`: the test can then stay green although the check fails. Or write `expect(await …).toBe(true)`: it looks only once and doesn't wait. |
| **Give data that your test creates a unique name** (e2e tests), as `generateUniqueUsername` does. Fixed values are fine when you check the existing test data. | Create data with a fixed name: a second run fails, because the name already exists. Or rely on what another test did before. |
| **Check first that the page has loaded.** Then check that something is gone. | Check only that something is missing. An empty page passes this check, too. |
| **Find elements by role, label or test id.** | Use Vuetify's CSS classes or `.first()`. Both can break with the next change. |

For more tips, see [Playwright's best practices](https://playwright.dev/docs/best-practices).

Also review and merge the draft pull request [#311](https://github.com/SafeExamBrowser/seb-server-gui/pull/311). It applies some of these rules to four existing mock tests, as a showcase. It is not a complete cleanup.

**Done when:** the list is in `client/tests/README.md`, and `.claude/CLAUDE.md` links to it. But a list in a file changes nothing by itself. The real goal is that everyone who writes tests understands the rules and follows them without looking them up. This is ongoing work.

## Further recommendations

I didn't have time to prepare pull requests for these points, so they are less detailed. You will probably have to experiment a bit.

- **Give the test commands clear names:** `test:mock` for the mock tests and `test:e2e` for the e2e tests. Today, `test:e2e` runs the mock tests.
- **Log in once for all e2e tests,** not in each test. In a trial, this saved about a quarter of the time.
- **Run the e2e tests in parallel** with the option [`workers`](https://playwright.dev/docs/test-parallel). Today it is 1, because the tests share data and some build on each other. I tried 4 and it worked, but the best number depends on the machine. Try different values on your computer and on the CI server, and do several runs under high load before you trust it. Single tests can get slower, so you may also need longer timeouts.

    By default, Playwright runs only whole files in parallel: the tests in one file still run in order. But two files can disturb each other when they use the same data. The best solution is tests that don't depend on each other, each with its own data. This takes time, but it is worth considering.

- **Add `eslint-plugin-playwright`.** It finds some of the don'ts from [action 5](#5-use-the-dos-and-donts-for-every-new-test), for example fixed waits and `if` in tests. It needs some setup first.

## Conclusion

**You have built a strong base, and it is going in the right direction.** The five actions are clear next steps. With each one, you can rely more on a green run.

**The goal is to move fast without breaking things.** When we can trust the tests, we can change the app with confidence. AI agents can also take on more work, because they can check the result themselves. That is why both are worth doing, step by step: improving the tests you have, and filling the gaps where tests are missing.
