#!/bin/bash
# block-workspace-scope.sh — PreToolUse guard for the file tools (Read/Write/Edit/MultiEdit).
# The only allowed root is the folder the workspace is opened on, derived at run time:
# $CLAUDE_PROJECT_DIR (the session-start folder; it does not follow worktrees or cd),
# falling back to the input cwd when the variable is absent. Nothing path-shaped is hardcoded.
# A file_path in the parent, a sibling or any other folder is outside and blocked.
# Other channels (shell, glob/grep, subagents, MCP) are judged by later tickets.

INPUT=$(cat)
if command -v jq >/dev/null 2>&1; then
  TOOL_NAME=$(printf '%s' "$INPUT" | jq -r '.tool_name // empty')
  FP=$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // .tool_input.path // empty')
  INPUT_CWD=$(printf '%s' "$INPUT" | jq -r '.cwd // empty')
else
  OUT=$(printf '%s' "$INPUT" | python3 -c 'import json,sys
t=json.load(sys.stdin); ti=t.get("tool_input") or {}
print(t.get("tool_name") or ""); print(ti.get("file_path") or ti.get("path") or ""); print(t.get("cwd") or "")' 2>/dev/null)
  TOOL_NAME=$(printf '%s\n' "$OUT" | sed -n 1p); FP=$(printf '%s\n' "$OUT" | sed -n 2p); INPUT_CWD=$(printf '%s\n' "$OUT" | sed -n 3p)
fi

case "$TOOL_NAME" in
  Read|Write|Edit|MultiEdit) ;;
  *) exit 0 ;;
esac
[ -z "$FP" ] && exit 0

ROOT="${CLAUDE_PROJECT_DIR:-$INPUT_CWD}"
[ -z "$ROOT" ] && exit 0

if command -v python3 >/dev/null 2>&1; then
  FP="$FP" ROOT="$ROOT" python3 -c '
import os, posixpath, sys

def finish(p):
    n = posixpath.normpath(p)
    return "/" + n.lstrip("/") if n.startswith("//") else n

def canon(p, base=None):
    p = (p or "").strip().replace("\\", "/")
    if not p:
        return ""
    is_drive = len(p) >= 3 and p[1] == ":" and p[2] == "/"
    if not p.startswith("/") and not is_drive and base:
        p = base.replace("\\", "/").rstrip("/") + "/" + p
    if p.startswith("/") and not is_drive:
        # Resolve symlinks at the nearest existing ancestor, then the rest lexically.
        cur, rest = p, []
        while True:
            if os.path.exists(cur):
                joined = os.path.realpath(cur).replace("\\", "/")
                if rest:
                    joined = joined.rstrip("/") + "/" + "/".join(rest)
                return finish(joined)
            if cur == "/":
                return finish(p)
            head, seg = posixpath.split(cur)
            if seg:
                rest.insert(0, seg)
            cur = head or "/"
    return finish(p)

def is_windows(p):
    return len(p) >= 3 and p[1] == ":" and p[2] == "/"

target = canon(os.environ["FP"], canon(os.environ["ROOT"]))
root = canon(os.environ["ROOT"])
if is_windows(target) or is_windows(root):
    target, root = target.lower(), root.lower()
if target == root or target.startswith(root.rstrip("/") + "/") or root == "/":
    sys.exit(0)
print("BLOCKED: \x27%s\x27 is outside the opened folder (%s). File access outside the opened folder is not allowed." % (os.environ["FP"], os.environ["ROOT"]), file=sys.stderr)
sys.exit(2)
'
  exit $?
fi

# Bash fallback when python3 is unavailable: lexical normalisation only
# (realpath is used when the whole path already exists, so symlinked
# non-existent files under an existing ancestor are missed here).
normalise() {
  local p="${1//\\//}" base="${2:-}"
  if [ -n "$base" ]; then
    case "$p" in
      /*|[A-Za-z]:/*) ;;
      *) p="${base//\\//}/$p" ;;
    esac
  fi
  case "$p" in
    /*) if [ -e "$p" ] && command -v realpath >/dev/null 2>&1; then p=$(realpath "$p" 2>/dev/null) || true; fi ;;
  esac
  local absolute=0 out="" seg
  case "$p" in
    /*) absolute=1 ;;
  esac
  local IFS='/'
  local segs
  read -r -a segs <<< "$p"
  for seg in "${segs[@]}"; do
    case "$seg" in
      ""|.) ;;
      ..)
        if [ -n "$out" ]; then
          case "$out" in
            */*) out="${out%/*}" ;;
            *) out="" ;;
          esac
        elif [ "$absolute" -eq 0 ]; then
          out=".."
        fi ;;
      *) out="${out:+$out/}$seg" ;;
    esac
  done
  if [ "$absolute" -eq 1 ]; then
    printf '/%s' "$out"
  else
    printf '%s' "${out:-.}"
  fi
}

TARGET=$(normalise "$FP" "$ROOT")
ROOT_NORM=$(normalise "$ROOT")
case "$TARGET" in
  "$ROOT_NORM"|"$ROOT_NORM"/*) exit 0 ;;
  /*) [ "$ROOT_NORM" = "/" ] && exit 0 ;;
esac
echo "BLOCKED: '$FP' is outside the opened folder ($ROOT). File access outside the opened folder is not allowed." >&2
exit 2
