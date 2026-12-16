#!/bin/bash
# block-workspace-scope.sh — PreToolUse guard for every path-bearing channel.
# The only allowed root is the folder the workspace is opened on, derived at run time:
# $CLAUDE_PROJECT_DIR (the session-start folder; it does not follow worktrees or cd),
# falling back to the input cwd when the variable is absent. Nothing path-shaped is hardcoded.
# Folders the PM explicitly added are inside too: permissions.additionalDirectories from
# the settings files, and folders added mid-session through /add-dir (recorded by
# record-added-dir.sh). The OS temp root is inside: /tmp, or $TMPDIR when set.
#
# Channels judged (spec D-01), by the path fields each carries:
# - file tools (Read/Write/Edit/MultiEdit/NotebookEdit): file_path, notebook_path
# - Glob: the search path and the pattern's static prefix (text before the first wildcard)
# - Grep: the search path only; `pattern` is a regex, never a path
# - Bash/PowerShell: the cwd and the path tokens of the command (absolute paths, ~ paths,
#   ./ and ../ tokens, slash-bearing relative tokens, --option=/path values)
# - any other tool (MCP, custom): every value under a path-bearing key, recursively
# Free-text values (prompts, regexes, labels) are never scanned as paths.
#
# Limits: it judges the tool calls it can see, not their effect.
# - A program run by a hook executes inside the hook process, outside PreToolUse's sight;
#   a hook program reached through the Bash tool is judged as a shell command
# - @file prompt mentions are inserted without a tool call, so no PreToolUse fires for them
# - --add-dir at launch does not fire DirectoryAdded; mirror those folders in
#   permissions.additionalDirectories or the plugin options
# - Relative plain words (cat notes.txt) are not paths to this guard; the cwd is judged

INPUT=$(cat)
if command -v jq >/dev/null 2>&1; then
  TOOL_NAME=$(printf '%s' "$INPUT" | jq -r '.tool_name // empty')
  INPUT_CWD=$(printf '%s' "$INPUT" | jq -r '.cwd // empty')
  FP=$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // .tool_input.path // .tool_input.notebook_path // empty')
else
  OUT=$(printf '%s' "$INPUT" | python3 -c 'import json,sys
t=json.load(sys.stdin); ti=t.get("tool_input") or {}
print(t.get("tool_name") or ""); print(t.get("cwd") or ""); print(ti.get("file_path") or ti.get("path") or ti.get("notebook_path") or "")' 2>/dev/null)
  TOOL_NAME=$(printf '%s\n' "$OUT" | sed -n 1p); INPUT_CWD=$(printf '%s\n' "$OUT" | sed -n 2p); FP=$(printf '%s\n' "$OUT" | sed -n 3p)
fi

ROOT="${CLAUDE_PROJECT_DIR:-$INPUT_CWD}"
[ -z "$ROOT" ] && exit 0

if command -v python3 >/dev/null 2>&1; then
  INPUT="$INPUT" ROOT="$ROOT" python3 -c '
import json, os, posixpath, re, sys, tempfile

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

def inside(target, root):
    t, r = canon(target, canon(root)), canon(root)
    if is_windows(t) or is_windows(r):
        t, r = t.lower(), r.lower()
    return t == r or r == "/" or t.startswith(r.rstrip("/") + "/")

def added_roots():
    roots = []
    home = os.path.expanduser("~")
    project = os.environ.get("CLAUDE_PROJECT_DIR") or os.environ["ROOT"]
    for path in (os.path.join(home, ".claude", "settings.json"),
                 os.path.join(project, ".claude", "settings.json"),
                 os.path.join(project, ".claude", "settings.local.json")):
        try:
            with open(path) as handle:
                entries = ((json.load(handle).get("permissions") or {}).get("additionalDirectories") or [])
            for entry in entries:
                if isinstance(entry, str) and entry.strip():
                    roots.append(canon(entry, project))
        except (OSError, ValueError):
            continue
    data_dir = os.environ.get("CLAUDE_PLUGIN_DATA") or ""
    session = str(data.get("session_id") or "session").translate(
        {ord(c): "_" for c in set(str(data.get("session_id") or "session")) if not (c.isalnum() or c in "_-")})
    state = os.path.join(data_dir, "added-dirs", session + ".txt") if data_dir else ""
    if state:
        try:
            with open(state) as handle:
                roots.extend(line.strip() for line in handle if line.strip())
        except OSError:
            pass
    return roots

def refuse(target, roots):
    print("BLOCKED: \x27%s\x27 is outside the opened folder (%s). File access outside the opened folder is not allowed." % (target, ", ".join(roots)), file=sys.stderr)
    sys.exit(2)

data = json.loads(os.environ.get("INPUT") or "{}")
tool = (data.get("tool_name") or "").lower()
ti = data.get("tool_input") or {}
cwd = data.get("cwd") or ""

PATH_KEYS = {"filepath", "file_path", "path", "notebookpath", "notebook_path",
             "dir", "directory", "cwd", "workdir", "work_dir", "working_directory", "root"}
DEVICES = {"/dev/null", "/dev/stdout", "/dev/stderr", "/dev/tty"}

def walk(value, found):
    if isinstance(value, list):
        for item in value:
            walk(item, found)
    elif isinstance(value, dict):
        for key, entry in value.items():
            if isinstance(entry, str) and key.strip().lower() in PATH_KEYS and entry.strip():
                found.append(entry)
            else:
                walk(entry, found)

def tokens(command):
    out, cur, quote, i = [], "", None, 0
    while i < len(command):
        ch = command[i]
        if quote:
            if ch == quote:
                quote = None
            else:
                cur += ch
        elif ch in "\x27\"":
            quote = ch
        elif ch == "\\" and i + 1 < len(command):
            i += 1
            cur += command[i]
        elif ch in " \t\r\n;&|()<>":
            if cur:
                out.append(cur)
            cur = ""
        else:
            cur += ch
        i += 1
    if cur:
        out.append(cur)
    return out

def shell_paths(command, base):
    home = os.path.expanduser("~")
    found = []
    for token in tokens(command):
        if not token:
            continue
        if re.match(r"^(https?|ftp|git|ssh)://", token) or token.startswith("git@"):
            continue
        if token.startswith("-") and "/" not in token:
            continue
        if token.startswith("-") and "=" in token:
            token = token.split("=", 1)[1]
        if token.startswith("~"):
            token = home + token[1:]
        token = token.replace("${HOME}", home).replace("$HOME", home)
        if "$" in token:
            continue
        if token in DEVICES:
            continue
        if token in (".", "..") or "/" in token:
            found.append(canon(token, base) if base else token)
    return found

found = []
walk(ti, found)
if tool == "glob":
    path = ti.get("path") or cwd
    pattern = ti.get("pattern") or ""
    m = re.match(r"[^*?\[{]+", pattern)
    prefix = (m.group(0) if m else "").rstrip("/")
    if prefix:
        found.append(canon(prefix, path) if path and not prefix.startswith("/") else prefix)
elif tool in ("bash", "powershell"):
    if cwd:
        found.append(cwd)
    found.extend(shell_paths(ti.get("command") or "", cwd))

roots = list(dict.fromkeys([os.environ["ROOT"]] + added_roots() + [tempfile.gettempdir()]))
if os.name == "posix" and "/tmp" not in roots:
    roots.append("/tmp")

# write-code.repo may not point outside the workspace: warn, and never carve it out.
try:
    with open(os.path.join(os.environ["ROOT"], "pipeline.yaml")) as handle:
        profile = handle.read()
    block = re.search(r"^write-code:[ \t]*$([\s\S]*?)(?=^\S|\Z)", profile, re.M)
    entry = re.search(r"^[ \t]+repo:[ \t]*(\S.*)$", block.group(1), re.M) if block else None
    if entry:
        value = entry.group(1).strip().strip("\x27\"").split()[0] if entry.group(1).strip() else ""
        if value and value != "off" and not inside(value, os.environ["ROOT"]):
            print("product-pipeline: write-code.repo \x27%s\x27 is outside the workspace; it is not allowed." % value, file=sys.stderr)
except OSError:
    pass

for candidate in found:
    if not any(inside(candidate, root) for root in roots):
        refuse(candidate, roots)
sys.exit(0)
'
  exit $?
fi

# Bash fallback when python3 is unavailable: the file tools only, lexical
# normalisation (realpath is used when the whole path already exists).
case "$TOOL_NAME" in
  Read|Write|Edit|MultiEdit|NotebookEdit) ;;
  *) exit 0 ;;
esac
[ -z "$FP" ] && exit 0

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
for candidate_root in "$ROOT" "${TMPDIR:-/tmp}" /tmp; do
  ROOT_NORM=$(normalise "$candidate_root")
  case "$TARGET" in
    "$ROOT_NORM"|"$ROOT_NORM"/*) exit 0 ;;
    /*) [ "$ROOT_NORM" = "/" ] && exit 0 ;;
  esac
done
echo "BLOCKED: '$FP' is outside the opened folder ($ROOT). File access outside the opened folder is not allowed." >&2
exit 2
