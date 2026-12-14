#!/bin/bash
# protect-secrets.sh — PreToolUse guard for Bash and the file tools.
# Blocks any direct access (read, write, change, delete) to env files that hold secrets:
# the dot-env file and every dot-env file with a suffix, except the templates ending in
# .example, .sample or .template.
# Secrets are read from the environment (for example "$TRACKER_TOKEN"), never from the file.

INPUT=$(cat)
if command -v jq >/dev/null 2>&1; then
  CMD=$(printf '%s' "$INPUT" | jq -r '.tool_input.command // empty')
  FP=$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // .tool_input.path // empty')
else
  OUT=$(printf '%s' "$INPUT" | python3 -c 'import json,sys
t=(json.load(sys.stdin).get("tool_input") or {})
print(t.get("command") or ""); print(t.get("file_path") or t.get("path") or "")' 2>/dev/null)
  CMD=$(printf '%s\n' "$OUT" | sed -n 1p); FP=$(printf '%s\n' "$OUT" | sed -n 2p)
fi

TARGET="$CMD $FP"
NAME='\.env'
# every mention of an env file in the command or path
HITS=$(printf '%s' "$TARGET" | grep -oE "(^|[^A-Za-z0-9_.-])${NAME}(\.[A-Za-z0-9_-]+)*" | grep -oE "${NAME}(\.[A-Za-z0-9_-]+)*" || true)
for hit in $HITS; do
  case "$hit" in
    *.example|*.sample|*.template) ;;
    *)
      echo "BLOCKED: direct access to '$hit' is not allowed (read, write, change, delete). Read secrets from the environment instead." >&2
      exit 2 ;;
  esac
done

exit 0
