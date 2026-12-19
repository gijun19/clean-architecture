#!/usr/bin/env bash
# Stop: when the working tree has changes, run typecheck and tests before the
# agent ends its turn. Exit 2 sends the failure back so the turn continues.
set -uo pipefail

input=$(cat)
# Already continuing because of this hook: do not loop.
[[ $(jq -r '.stop_hook_active // false' <<<"$input") == "true" ]] && exit 0

cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0
# Nothing changed since the last commit: nothing to verify.
[[ -n $(git status --porcelain 2>/dev/null) ]] || exit 0

for step in typecheck test; do
  if ! out=$(pnpm "$step" 2>&1); then
    {
      echo "pnpm $step failed. Fix it before finishing, or say plainly why it is left failing."
      echo "$out" | tail -n 60
    } >&2
    exit 2
  fi
done
exit 0
