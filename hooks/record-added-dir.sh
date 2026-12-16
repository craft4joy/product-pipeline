#!/bin/bash
# record-added-dir.sh — DirectoryAdded hook: remembers a folder the user added mid-session.
# /add-dir fires this hook; the row is appended to a per-session file under
# $CLAUDE_PLUGIN_DATA, which block-workspace-scope.sh reads as an allowed root.
# --add-dir at launch does not fire it (no hook input carries those folders):
# mirror those in permissions.additionalDirectories or the plugin options.

INPUT=$(cat)
if command -v jq >/dev/null 2>&1; then
  SESSION_ID=$(printf '%s' "$INPUT" | jq -r '.session_id // empty')
  DIRECTORY=$(printf '%s' "$INPUT" | jq -r '.directory // empty')
else
  OUT=$(printf '%s' "$INPUT" | python3 -c 'import json,sys
t=json.load(sys.stdin)
print(t.get("session_id") or ""); print(t.get("directory") or "")' 2>/dev/null)
  SESSION_ID=$(printf '%s\n' "$OUT" | sed -n 1p); DIRECTORY=$(printf '%s\n' "$OUT" | sed -n 2p)
fi

[ -z "$DIRECTORY" ] && exit 0
DIR="${CLAUDE_PLUGIN_DATA:-${TMPDIR:-/tmp}}/added-dirs"
mkdir -p "$DIR" || exit 0
FILE="$DIR/$(printf '%s' "${SESSION_ID:-session}" | tr -c 'A-Za-z0-9_-' '_').txt"
grep -qxF -- "$DIRECTORY" "$FILE" 2>/dev/null || printf '%s\n' "$DIRECTORY" >> "$FILE"
exit 0
