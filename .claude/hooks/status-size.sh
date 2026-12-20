#!/bin/bash
# PostToolUse hook (matcher Edit|Write|Bash): after a change to _work/STATUS.md, tell the agent when the file is
# over its 6 KB limit (_work/AGENTS.md). An Edit or Write is checked by its file_path; a Bash command is checked
# when it names STATUS.md. `decision: block` puts the reason beside the tool result; the change itself stays.
input=$(cat)
f=$(jq -r '.tool_input.file_path // empty' <<<"$input" 2>/dev/null)
if [ -z "$f" ]; then
  case "$(jq -r '.tool_input.command // empty' <<<"$input" 2>/dev/null)" in *STATUS.md*) ;; *) exit 0 ;; esac
  cwd=$(jq -r '.cwd // empty' <<<"$input" 2>/dev/null)
  f="$(git -C "${cwd:-$PWD}" rev-parse --show-toplevel 2>/dev/null)/_work/STATUS.md"
fi
case "$f" in */_work/STATUS.md) ;; *) exit 0 ;; esac
[ -f "$f" ] || exit 0
n=$(wc -c < "$f" | tr -d ' ')
(( n > 6144 )) || exit 0
jq -n --arg r "_work/STATUS.md is now $n bytes, over its 6,144-byte limit (_work/AGENTS.md). Move detail to _work/LOG.md or a directory AGENTS.md and leave one line with a link; delete what is done; never cut a current fact. Check with wc -c. (.claude/hooks/status-size.sh)" \
  '{decision: "block", reason: $r}'
exit 0
