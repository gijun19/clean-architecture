#!/bin/bash
# UserPromptSubmit hook: every prompt carries the day and time, so no tool call is spent on `date`.
# Plain stdout on exit 0 is added to the agent's context.
cat > /dev/null
echo "Now: $(date '+%a %b %-d %Y, %-I:%M %p %Z')"
