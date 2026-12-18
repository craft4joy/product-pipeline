#!/bin/bash
# protect-secrets.sh — PreToolUse hook template (setup writes it into the workspace).
# An accident guard, not a security boundary: it stops an agent from reading, writing,
# changing or deleting env files that hold secrets by mistake. A determined agent can get
# round a text check (obfuscated names, other tools); host deny rules are the stronger layer.
#
# Looks at every string in the tool input (Bash command, file_path, notebook_path, path,
# glob, pattern, MCP paths) except content fields (content, new_string, old_string, new_source).
# Route it with the matcher: Bash|Read|Edit|Write|MultiEdit|NotebookEdit|Grep|Glob|mcp__.*
#
# Blocked, matched case-insensitively:
#   .env and .env.<suffix> (the name ends at a character that is not a letter, digit, _ or -)
#   <name>.env, for example prod.env
# Allowed: templates ending in .example, .sample or .template; .envrc; .environment;
#   process.env, import.meta.env, config.env.ts, environments/
# Secrets are read from the environment (for example "$TRACKER_TOKEN"), never from the file.
#
# Needs jq or python3 (python3 is the fallback when only jq is missing). With neither, the
# guard passes (fails open) and says so on stderr: install jq or python3.

SKIP='["content","new_string","old_string","new_source"]'
INPUT=$(cat)
if command -v jq >/dev/null 2>&1; then
  TARGET=$(printf '%s' "$INPUT" | jq -r --argjson skip "$SKIP" \
    '(.tool_input // {}) | del(.. | objects | select(true) | .[$skip[]]?) | [.. | strings] | join("\n")' 2>/dev/null)
elif command -v python3 >/dev/null 2>&1; then
  TARGET=$(printf '%s' "$INPUT" | SKIP="$SKIP" python3 -c 'import json,os,sys
skip=set(json.loads(os.environ["SKIP"]))
def walk(v):
    if isinstance(v,str): yield v
    elif isinstance(v,dict):
        for k,x in v.items():
            if k not in skip: yield from walk(x)
    elif isinstance(v,list):
        for x in v: yield from walk(x)
print("\n".join(walk(json.load(sys.stdin).get("tool_input") or {})))' 2>/dev/null)
else
  echo "WARNING: protect-secrets guard is inactive: neither jq nor python3 is installed. Install one of them." >&2
  exit 0
fi

# every mention of an env file; the second grep trims the boundary characters
HITS=$( {
  printf '%s\n' "$TARGET" | grep -oiE '(^|[^A-Za-z0-9_.-])\.env(\.[A-Za-z0-9_-]+)*($|[^A-Za-z0-9_-])'
  printf '%s\n' "$TARGET" | grep -oiE '(^|[^A-Za-z0-9_.-])[A-Za-z0-9_-]+\.env($|[^A-Za-z0-9_.-])'
} | grep -oiE '[A-Za-z0-9_-]*\.env(\.[A-Za-z0-9_-]+)*' || true)
for hit in $HITS; do
  case "$(printf '%s' "$hit" | tr 'A-Z' 'a-z')" in
    *.example|*.sample|*.template) ;;
    process.env|deno.env|bun.env) ;;
    *)
      echo "BLOCKED: direct access to '$hit' is not allowed (read, write, change, delete). Read secrets from the environment instead." >&2
      exit 2 ;;
  esac
done

exit 0
