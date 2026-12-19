#!/usr/bin/env bash
# PostToolUse (Edit|Write): format the edited file with Prettier, then lint it.
# Exit 2 sends the lint output back to the agent so it fixes the problem now.
set -uo pipefail

file=$(jq -r '.tool_input.file_path // empty')
root=${CLAUDE_PROJECT_DIR:-$(pwd)}

[[ -n "$file" && -f "$file" && "$file" == "$root"/* ]] || exit 0
case "$file" in
  */node_modules/* | */dist/* | */coverage/* | */pnpm-lock.yaml) exit 0 ;;
esac

cd "$root" || exit 0
pnpm exec prettier --write --ignore-unknown --log-level warn "$file" >&2 || exit 2

case "$file" in
  *.ts | *.mts | *.cts | *.js | *.mjs | *.cjs)
    if ! out=$(pnpm exec eslint "$file" 2>&1); then
      echo "$out" >&2
      exit 2
    fi
    ;;
esac
exit 0
