#!/usr/bin/env bash
# PreToolUse (Bash): publishing to npm is the maintainer's call, never an agent's.
set -uo pipefail

cmd=$(jq -r '.tool_input.command // empty')
pattern='(^|[^[:alnum:]_-])((npm|pnpm|yarn)[[:space:]]+(-[^[:space:]]+[[:space:]]+)*publish|changeset[[:space:]]+publish|pnpm[[:space:]]+(run[[:space:]]+)?release([^:[:alnum:]_-]|$))'

if [[ "$cmd" =~ $pattern ]]; then
  echo "Blocked: publishing is the maintainer's call (see AGENTS.md, Conventions). Do not publish or work around this hook; tell the maintainer what is ready to release." >&2
  exit 2
fi
exit 0
