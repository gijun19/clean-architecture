#!/bin/bash
# Claude Code status line: context in use, how near auto-compact, session cost, branch.
# Reads the session JSON on stdin. Yellow from 150K tokens, red from 300K: every call re-reads the whole
# conversation, so a long session pays for its history on every step. Red means: /wrap, then /clear.
IFS=$'\t' read -r tok pct cost dir < <(jq -r '[
  (.context_window.total_input_tokens // 0),
  (.context_window.used_percentage // 0 | floor),
  (.cost.total_cost_usd // 0),
  (.workspace.current_dir // .cwd // ".")
] | @tsv' 2>/dev/null)
tok=${tok:-0} pct=${pct:-0} cost=${cost:-0}
branch=$(git -C "${dir:-.}" branch --show-current 2>/dev/null)
line=$(printf '%dK ctx · %d%% to compact · $%.2f · %s' $(( (tok + 500) / 1000 )) "$pct" "$cost" "${branch:-no git}")
if (( tok >= 300000 )); then
  printf '\033[31m%s → /wrap, /clear\033[0m' "$line"
elif (( tok >= 150000 )); then
  printf '\033[33m%s\033[0m' "$line"
else
  printf '%s' "$line"
fi
