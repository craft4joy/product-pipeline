#!/bin/bash
# block-dangerous-git.sh — PreToolUse(Bash) guard.
# Blocks git commands that lose work or rewrite shared history, and a push whose command names a default branch.
# Everything else (commit, add, push of a feature branch, branch, checkout <name>, ...) is allowed.
# Limits: it matches the command's text, not its effect.
# - A bare push while standing on the default branch is not seen; guard for that: branch protection on the git host
# - A command that merely mentions a pattern is blocked too

INPUT=$(cat)
if command -v jq >/dev/null 2>&1; then
  COMMAND=$(printf '%s' "$INPUT" | jq -r '.tool_input.command // empty')
else
  COMMAND=$(printf '%s' "$INPUT" | python3 -c 'import json,sys; print((json.load(sys.stdin).get("tool_input") or {}).get("command") or "")' 2>/dev/null)
fi
[ -z "$COMMAND" ] && exit 0

DANGEROUS_PATTERNS=(
  "push( .*)?( --force| --mirror| -f( |$)| \+)"
  "push .*\b(main|master|trunk)\b"
  "git reset --hard"
  "reset --hard"
  "git clean -f"
  "git branch -D"
  "git checkout \.( |$)"
  "git restore \.( |$)"
)

for pattern in "${DANGEROUS_PATTERNS[@]}"; do
  if printf '%s' "$COMMAND" | grep -qE -- "$pattern"; then
    echo "BLOCKED: this command matches the guarded pattern '$pattern'. The user has prevented you from running it; say so and let them run it themselves if it is wanted." >&2
    exit 2
  fi
done

exit 0
