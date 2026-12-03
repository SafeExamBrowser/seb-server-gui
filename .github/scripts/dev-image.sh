#!/usr/bin/env bash
# The "Release dev image" button (dev-image.yml): builds the branch it's run from for a test server
# outside the pipeline. See .github/PIPELINE.md.
#
#   dev-image.sh check
#       Checks the name the image gets on Docker Hub ($NAME) and writes image (the full name) to
#       $GITHUB_OUTPUT. Refuses the names of the release pipeline, so a dev image can never
#       overwrite a release.

set -euo pipefail

here=$(dirname "$0")
# shellcheck source-path=SCRIPTDIR source=images.sh
. "$here/images.sh"

fail() {
  echo "::error::$*" >&2
  exit 1
}

check() {
  local name=${NAME:-} lower
  if [[ ! $name =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ ]]; then
    fail "'$name' can't be a name on Docker Hub: letters, digits, _ . and - (not first)," \
      "at most 128."
  fi
  # vX.Y.Z, vX.Y-stable and vX.Y-latest (anything starting with v and a digit) belong to the
  # release buttons. development, dev-x.y and <line>-tested are the pipeline's names on ghcr.
  lower=${name,,}
  if [[ $lower =~ ^v[0-9] || $lower =~ ^(latest|stable|development)$ || $lower =~ ^dev-[0-9] ||
    $lower =~ -tested$ ]]; then
    fail "'$name' is a name of the release pipeline. Take another one, e.g. dev-testing or" \
      "dev-<feature>."
  fi
  echo "image=$(official_image):$name" >>"${GITHUB_OUTPUT:-/dev/stdout}"
}

case ${1:-} in
  check) check ;;
  *)
    echo "Usage: $0 check" >&2
    exit 2
    ;;
esac
