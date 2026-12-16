# Playwright tests

- **Mock tests** (`mock-tests/`, `playwright.config.ts`): check the GUI against a mocked backend. GitHub runs them on pull requests and nightly.
- **e2e tests** (`e2e-tests/`, `playwright.full-e2e.config.ts`): check the GUI with a real SEB Server and the e2e data. Nothing runs them automatically, only you, by hand.

`npm run test:e2e` runs the **mock tests**, despite its name. The e2e tests have no npm script.

## Running tests

Run these in `client/`. Both suites use the client on port 8082 and start it if it isn't running.

```bash
npx playwright install chromium     # once, and after a Playwright update

npx playwright test                 # all mock tests
npx playwright test tests/mock-tests/09-archive/9.1-read-get-all.spec.ts                             # one spec
npx playwright test tests/mock-tests/09-archive/9.1-read-get-all.spec.ts -g "C sorts and paginates"  # one test
npx playwright test --ui            # UI mode

npx playwright test --trace on      # record traces; locally the mock tests keep none
npx playwright show-report          # open the last report
npx playwright show-trace test-results/<test>/trace.zip
```

For the e2e tests, add `-c playwright.full-e2e.config.ts` to the `test` commands.
Both suites write to `playwright-report/` and `test-results/`, so a run replaces the results of the other suite.

UI mode skips the login setup of the mock tests. Run any mock test without `--ui` once before, it saves the login.

## Running the e2e tests locally

Run the e2e tests only against a backend whose data you may throw away.

`server/.env` and `client/.env` must exist (copies of `.env.example`). Run the `docker compose` commands in the repo root.

1. Start with an empty database. This deletes all local data, including Screen Proctoring's.

    ```bash
    docker compose -f local-backend/docker-compose.yml -f local-backend/docker-compose.e2e.yml down -v
    docker compose -f local-backend/docker-compose.yml -f local-backend/docker-compose.e2e.yml up -d
    ```

2. Wait until `docker logs -f seb-server` shows `Finished initial SPS User Account synchronisation successfully`, then press Ctrl+C.
   If it shows `SPS Service is not available. Skip User Account synchronization` instead, Screen Proctoring started too late: repeat step 1.
3. Start the gateway in `server/`: `npm run dev`
4. Run the tests in `client/`: `npx playwright test -c playwright.full-e2e.config.ts`

**Expected result:** all tests pass, in about 6 minutes. Playwright counts the login check as one more test: today 90 = 89 tests + the check.

The login check runs first. If one of the two servers refuses the login, the run stops at once and the message names the server.

**Reset before every full run:** repeat the steps from 1. The tests change the data, so many fail on a second run.
Only `down -v` resets the data. A restart doesn't, even though it writes the same log line.

The tests log in as `testmain` / `testmain`. The demo user `super-admin` doesn't exist in this data.
To get the demo data back, run `down -v` and `up -d` with only `docker-compose.yml`.
