#!/bin/bash
# SessionStart hook (matcher startup|clear): a new or cleared session gets its bearings without a tool call.
# Prints where.sh's lines (time, branch, distance from origin/main, uncommitted files, STATUS's size, the last LOG
# entry; no fetch, so the start stays fast) and the Now section of _work/STATUS.md. Always exits 0.
cat > /dev/null
dir=$(git -C "${CLAUDE_PROJECT_DIR:-$PWD}" rev-parse --show-toplevel 2>/dev/null || echo "${CLAUDE_PROJECT_DIR:-$PWD}")
echo "Where this session starts (.claude/hooks/session-start.sh):"
"$dir/.claude/skills/wrap/where.sh" "$dir" --no-fetch 2>/dev/null
status="$dir/_work/STATUS.md"
if [ -f "$status" ]; then
  echo
  echo "_work/STATUS.md, its Now section (read the file when the task needs Next, Blocked or Known gaps):"
  awk '/^## /{now = /^## Now/} now' "$status" | head -c 7000
fi
exit 0
