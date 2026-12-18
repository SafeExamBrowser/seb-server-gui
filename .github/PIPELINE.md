# CI/CD pipeline

How images of the GUI are built, tested and released. In short: **pushes build, nights test,
buttons publish.** Every push to `development` or a release line (`dev-x.y`) builds one image.
Testing and releasing only add names to that image; it's never rebuilt, so what was tested is
byte for byte what gets released. The one exception is **Release dev image**: it builds a branch
for a test server outside the pipeline, and nothing in the pipeline ever uses that image.

The pipeline is being built in stages. Rows marked **placeholder** exist but wait for the
servers. The old tag-driven workflows are deleted (see "Legacy").

The build, the `allowed-source` check and the rulesets are shared with `seb-server` and
`seb-screen-proctoring-server`. They live in the pipeline repo (`seb-server-pipeline`, see its
`README.md`); this repo only calls them. The nightly e2e and the buttons described here stay
until the shared ones in the pipeline repo are live. Then they go, and this file with them.

## Workflows

| File                           | Runs on                               | Does                                                                                                                                        |
| ------------------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `workflows/pr.yml`             | PRs into `development` and `dev-x.y`  | Required check `checks`: passes if `client`, `server` and `e2e` (mocked suite) passed                                                       |
| `workflows/allowed-source.yml` | every PR                              | Calls the pipeline repo's check: which branch may be merged into which. Required as `allowed-source / allowed-source`                       |
| `workflows/image.yml`          | push to `development` and `dev-x.y`   | Calls the pipeline repo's build: scan, build, push `ghcr…:<branch>`; delete old untagged versions                                           |
| `workflows/nightly-e2e.yml`    | every night at 01:23 UTC, and by hand | One line after the other: test the newest image, ✓/✗ on its commit; if green, move `<branch>-tested` to it                                  |
| `workflows/release-latest.yml` | button, run from a `dev-x.y`          | Give `dev-x.y-tested` a version `vX.Y.Z` (its own or the next free one), publish it, move `vX.Y-latest` there; git tag `vX.Y.Z`             |
| `workflows/release-stable.yml` | button, run from a `dev-x.y`          | The same, but moves `vX.Y-stable` and `vX.Y-latest`; git tags `vX.Y.Z` and `vX.Y-stable`                                                    |
| `workflows/dev-image.yml`      | button, any branch                    | Scan and build the selected branch, push `sebadmin/seb-server-gui:dev-testing` (or the name typed in) to Docker Hub. No git tag, no version |

## Images

Builds and tested builds are private, on ghcr. Releases are public, on Docker Hub, where the
servers and the institutions running the GUI on Kubernetes pull them from. Dev images are on
Docker Hub too, so a test server outside the pipeline can pull them without a ghcr login.

| Name                                   | Where                                             | Moved by                                                            | Used by                                                                        |
| -------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `development`, `dev-x.y`               | `ghcr.io/safeexambrowser/seb-server-gui`, private | every push (`image.yml`)                                            | dev (playground), nightly e2e                                                  |
| `development-tested`, `dev-x.y-tested` | `ghcr.io/safeexambrowser/seb-server-gui`, private | a green nightly e2e                                                 | uat                                                                            |
| `vX.Y.Z`                               | `docker.io/sebadmin/seb-server-gui`, public       | the button that gives the image its version; never moves            | prod, institutions pinning a version                                           |
| `vX.Y-stable`                          | `docker.io/sebadmin/seb-server-gui`, public       | Release stable                                                      | institutions following the newest stable release                               |
| `vX.Y-latest`                          | `docker.io/sebadmin/seb-server-gui`, public       | Release latest and Release stable                                   | institutions following the newest release (uat may not have signed it off yet) |
| `dev-testing` or a name typed in       | `docker.io/sebadmin/seb-server-gui`, public       | Release dev image, rebuilt from source; every run replaces the name | test servers outside the pipeline; not tested, not a release                   |

There's deliberately no plain `latest`, so pulling without a tag never gets a dev image.

Every image built by `image.yml` records the commit it was built from in the label
`org.opencontainers.image.revision`. To see it (ghcr is private: log in with a token that has
`read:packages`, e.g. `gh auth refresh -s read:packages` first):

```sh
gh auth token | docker login ghcr.io -u <github-user> --password-stdin
docker pull ghcr.io/safeexambrowser/seb-server-gui:development
docker inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' \
  ghcr.io/safeexambrowser/seb-server-gui:development
```

## Nightly e2e

Every night at 01:23 UTC, and by hand: Actions › Nightly e2e › Run workflow, from `development`.
For each line (`development`, then every `dev-x.y`), one after the other:

1. Pins the line's image by digest and reads the commit it was built from. A push during the run
   can't change what's tested.
2. Skips the line if that commit already has a ✓ or ✗. A ✗ stays until the next push to the line,
   or until a run by hand with **Test a commit with ✗ again** ticked (e.g. after a flaky failure).
   A run that couldn't test (setup failed, cancelled) writes an error instead, and the next run
   tests the commit again.
3. Checks out that commit (tests and app match), starts the image in the runner with dummy backend
   settings and runs the mocked suite against it.
4. Uploads the Playwright report (`e2e-report-<line>`, kept 30 days) and writes `e2e/image` ✓/✗
   on the commit, linking to the run.
5. Only if green: gives exactly that image (same digest) the name `<line>-tested` too.

## Releasing

Actions › **Release latest** or **Release stable** › Run workflow, with **Use workflow from:
`dev-x.y`**. **Dry run** is ticked by default: the run's summary shows what would happen
(version, image, commit, which names and tags move) and nothing changes. Untick it to release.

Both buttons take `dev-x.y-tested`, the newest image with a green nightly e2e:

1. Pin it by digest and read the commit it was built from.
2. Give it a version `vX.Y.Z`: the one it got from an earlier release, else the next free one.
   An image never gets two versions.
3. Git: an annotated tag `vX.Y.Z` on that commit if the version is new; Release stable also moves
   the tag `vX.Y-stable` there. The tag's message says which button made it. First, so a refused
   push changes nothing.
4. Publish it as `vX.Y.Z` and move the pointers there: Release latest moves `vX.Y-latest`,
   Release stable moves `vX.Y-stable` and `vX.Y-latest`.

Release stable can also take a version (instead of the next free one) and the commit uat signed
off; it refuses if `dev-x.y-tested` is another commit by then. Both refuse if there's no
`dev-x.y-tested`, if its commit isn't on the branch, if a version on Docker Hub already holds
another image (versions are never overwritten), if `vX.Y-latest` or `vX.Y-stable` would go back
to an older version and if the git tags would start a workflow that isn't disabled (see below). If
a run fails halfway, run it again: it skips what's done.

### The release App

The buttons push the git tags as the GitHub App `seb-server-gui-release` (org settings › Developer
settings › GitHub Apps), not with the workflow's own token (`GITHUB_TOKEN`): that one may not push
a tag on a commit whose `.github/workflows/` differs from the newest commit of every branch. The
tested commit's often does, as soon as a workflow changed after it. GitHub's message is "refusing to
allow a GitHub App to create or update workflow … without `workflows` permission", through the
API too.

- Permissions: Contents and Workflows, read and write. Installed on this repo only.
- Repo variable `RELEASE_APP_CLIENT_ID` (its Client ID), secret `RELEASE_APP_PRIVATE_KEY` (a
  private key). If the key is lost: generate a new one on the App's page, replace the secret,
  delete the old key there. Each run gets a token that ends with the job.
- Unlike `GITHUB_TOKEN`'s, the App's tags start workflows: every workflow of the tagged commit
  that listens to tag pushes. The legacy ones would rebuild from source and publish under the
  tag's name, so the buttons refuse while any such workflow isn't disabled (see "Legacy").
- Only the App may create, move or delete tags (ruleset `tags`, kept in the pipeline repo). A tag
  pushed by hand is refused.

Afterwards, as before: a PR `dev-x.y` → `main` as the archive (merge commit).

### Rehearsal

While the repo variable `PUBLIC_IMAGE` is set, the buttons publish there instead of
`docker.io/sebadmin/seb-server-gui`, e.g. to a private Docker Hub repository:

- `PUBLIC_IMAGE`: the full name, e.g. `docker.io/<account>/seb-server-gui`. Create the repository
  first, as private: a push would create it with the account's default visibility.
- Secrets `REHEARSAL_REGISTRY_USERNAME` and `REHEARSAL_REGISTRY_TOKEN`: the account and an access
  token with Read & Write.
- Git tags get the prefix `rehearsal/` (`rehearsal/v3.0.3`, `rehearsal/v3.0-stable`), so the real
  ones stay untouched. The versions continue from the real ones. The tag messages name the image,
  so the rehearsal account is visible in them until the tags are deleted when going live.
- In the run's log and summary, account names show as `***`: GitHub hides secret values, and the
  Docker Hub usernames are secrets. The "Rehearsal" line and the `rehearsal/` prefix say which it
  is.

To go live, see the next section.

## Going live: from the rehearsal to production

While the repo variable `PUBLIC_IMAGE` exists, every release is a rehearsal. Going live means the
buttons publish to `docker.io/sebadmin/seb-server-gui`, which the servers and the institutions
pull. For them nothing changes: the names stay the same, only what puts the images there.

**Before**

- The rehearsal worked: Release latest, then Release stable reusing that version, and a second
  run of the same button that changes nothing.
- Agreed that every button press gives the image a version, so a version number alone no longer
  means stable (see "Releasing").
- The secrets `DOCKERHUB_ADMIN_USERNAME` and `DOCKERHUB_ADMIN_TOKEN` still work and may push to
  `sebadmin/seb-server-gui`. Release dev image uses them too, and so did the old release path:
  its last run is under Actions › "Legacy · any tag → Docker Hub".
- The legacy workflows are still disabled (Actions lists them as disabled), and the rehearsal's
  git tags were pushed by `seb-server-gui-release[bot]` (see "The release App").
- uat has signed off the commit `dev-x.y-tested` is on. Note it for the commit field.

**Switch** (Settings › Secrets and variables › Actions)

1. Delete the variable `PUBLIC_IMAGE`. From then on the buttons publish to
   `docker.io/sebadmin/seb-server-gui` and log in with `DOCKERHUB_ADMIN_*`.
2. Delete the secrets `REHEARSAL_REGISTRY_USERNAME` and `REHEARSAL_REGISTRY_TOKEN`.
3. Delete the rehearsal git tags (their messages name the rehearsal account):
   ```sh
   git push origin --delete $(git ls-remote --tags --refs origin 'refs/tags/rehearsal/*' | cut -f2)
   ```
4. On the Docker Hub account the rehearsal used: revoke its access token (app.docker.com ›
   Account settings › Personal access tokens) and delete the rehearsal repository.

**First real release**

5. Release stable on `dev-x.y` as a dry run. The summary must have no "Rehearsal" line, take the
   next real version (for 3.0: `v3.0.3`) and show the git tags without the `rehearsal/` prefix.
   The image shows as `docker.io/***/seb-server-gui` (see "Rehearsal").
6. The same without dry run, with the commit uat signed off.
7. Check the summary: `vX.Y.Z`, `vX.Y-stable` and `vX.Y-latest` are the new version; the git
   tags `vX.Y.Z` and `vX.Y-stable` are on the commit. On hub.docker.com, `sebadmin/seb-server-gui`
   › Tags shows the three names with the same digest.
8. A PR `dev-x.y` → `main` as the archive (merge commit).
9. Then what's left of the legacy cleanup below.

## Dev images (any branch)

For a test server outside the pipeline, e.g. to try a feature branch before it's merged: Actions ›
**Release dev image** › Run workflow.

- **Use workflow from**: the branch to build. Every branch made from `development` or a
  `dev-x.y` has the button; one made before the button existed gets it by merging `development`
  into it.
- **Name**: `dev-testing` by default. The image becomes `sebadmin/seb-server-gui:<name>` on
  Docker Hub, and the next run with the same name overwrites it. Type another one (e.g.
  `dev-<feature>`) to keep two side by side.

It scans the branch like the build, builds it from source and pushes it. No git tag, no version:
the nightly e2e and the release buttons never look at it, so it's neither tested nor a real
release. Like everything on Docker Hub it's public. The names of the release pipeline (`v…`,
`latest`, `stable`, `development`, `dev-x.y`, `…-tested`) are refused, so a dev image can't
overwrite a release. The run's summary shows the branch, commit and digest; the label
`org.opencontainers.image.revision` has the commit too.

To refresh `sprint-testing` (still referenced by `seb-server-setup`), run it from `development`
with that name.

## Scripts

| File                       | Does                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------- |
| `scripts/images.sh`        | The image names, in one place (sourced by the workflows and scripts)                  |
| `scripts/nightly-e2e.sh`   | The nightly e2e, per line: pin, skip, test, report, move `-tested`                    |
| `scripts/release.sh`       | The release buttons: pin, version, publish, git tags                                  |
| `scripts/dev-image.sh`     | Release dev image: checks the name, refuses those of the release pipeline             |
| `scripts/e2e-on-server.sh` | **Placeholder**: deploy one image to the e2e server and run the full suite against it |

## Placeholders

These wait for the servers. Each has one switch, so nothing else needs to change.

| What                                                                  | Needs                                                                                  | Switch                          |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------- |
| `scripts/e2e-on-server.sh`                                            | how a job deploys an exact image to the e2e server and resets its data; the full suite | repo variable `E2E_MODE=server` |
| Where the nightly e2e runs                                            | GitHub-hosted if the e2e server is reachable, else our own runner inside ETH           | `runs-on` in `nightly-e2e.yml`  |
| Servers: dev on `development`, uat on `-tested`, pull secret for ghcr | Rancher setup (sysadmins)                                                              | nothing in this repo            |

Until `E2E_MODE=server`, the nightly e2e starts the image inside the GitHub runner and runs the
mocked suite against it (commit status `e2e/image`). With the server it runs the full suite
(commit status `e2e/full`).

## Legacy: what's left

The old way was tag-driven: every git tag rebuilt the image from the tagged commit and pushed it
to Docker Hub under the tag's name. Its files are deleted; Release dev image covers what it was
still used for.

Older commits still have its workflow files, and a tag on such a commit would start them. Only
`docker-build-push.yml` (the old name of `legacy-tag-build.yml`, in commits before 20 Nov 2026)
is still disabled. Deleting the files on 2 Dec 2026 made GitHub call `legacy-tag-build.yml`
deleted and forget `legacy-auto-testing-deploy.yml`; it won't disable either any more. Commits
from 20 Nov to 2 Dec 2026 still have both. Two things keep them from running:

- **Nobody can push a tag by hand** (ruleset `tags`, kept in the pipeline repo); only the release
  App can.
- **The buttons refuse** to tag a commit with a workflow that listens to tag pushes and isn't
  disabled. They only ever tag `dev-x.y-tested`, which moves forward, so this only matters until
  it's a commit from after 2 Dec 2026.

Never enable `docker-build-push.yml` again, and never switch the tag ruleset off for more than a
quick fix by hand.

Still to do, by hand:

1. Tell whoever maintains `seb-server-setup`: it references the Docker Hub names `demo` and
   `sprint-testing`, which nothing updates by itself any more (Release dev image can, see above).
2. Delete the unused secret `DOCKERHUB_PASSWORD`.
3. `sebadmin/seb-server-gui-auto-testing` on Docker Hub isn't built any more (last in May 2026):
   delete it once nobody pulls it.

## Rules for files in `.github/`

- **Byte-identical on `development` and every `dev-x.y`.** Otherwise back-merges conflict.
  Copy with `git checkout origin/development -- <file>` on a branch cut from `dev-x.y`.
- **Workflow files stay flat in `workflows/`**: GitHub doesn't read subfolders. Scripts go to
  `scripts/`.
- **New job names must not be `checks` or `allowed-source`**: those are the required PR checks
  (the rulesets are in the pipeline repo). `client`, `server` and `e2e` are what `checks` waits
  for.
- **No `paths:` or `branches:` filters on required checks**: a skipped required check stays
  pending and blocks the merge.
- **A self-hosted runner must never take pull-request workflows** (public repo, fork PRs):
  only scheduled and manual ones.
- **Not `.github/README.md`**: GitHub would show it instead of the repo's README.
