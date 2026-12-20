#!/bin/bash
# What /wrap needs before it edits STATUS: the time, this checkout, how far this branch is from origin/main, what
# is uncommitted, and STATUS's size. Read-only apart from a fetch. Always exits 0: a failing `!` line would abort
# the skill.
# Usage: where.sh [dir] [--no-fetch]. The SessionStart hook passes --no-fetch to start fast: origin/main is then
# as of the last fetch, and the uncommitted list stops at 15 files.
cd "${1:-.}" 2>/dev/null || true
nofetch=$([ "${2:-}" = "--no-fetch" ] && echo 1)
echo "time: $(date '+%a %b %-d %Y, %-I:%M %p %Z')"
me=$(git branch --show-current 2>/dev/null)
echo "checkout: $(git rev-parse --show-toplevel 2>/dev/null) (branch ${me:-detached})"
if [ -z "$nofetch" ]; then
  git fetch -q origin 2>/dev/null || echo "fetch failed: origin/main below may be out of date"
fi
if counts=$(git rev-list --left-right --count "HEAD...origin/main" 2>/dev/null); then
  set -- $counts
  note=$([ -n "$nofetch" ] && echo " (as of the last fetch)")
  echo "vs origin/main$note: this branch is $2 behind, $1 ahead (unpushed)"
fi
echo "uncommitted:"
if [ -n "$nofetch" ]; then
  git status --short 2>/dev/null | awk 'NR<=15{print "  " $0} END{if (NR>15) print "  ... and " NR-15 " more"; if (NR==0) print "  none"}'
else
  git status --short 2>/dev/null | awk '{print "  " $0} END{if (NR==0) print "  none"}'
fi
[ -f _work/STATUS.md ] && echo "STATUS.md: $(wc -c < _work/STATUS.md | tr -d ' ') bytes (limit 6144)"
[ -f _work/LOG.md ] && echo "last LOG entry: $(grep '^- \*\*' _work/LOG.md | tail -1 | cut -c1-140)"
exit 0
