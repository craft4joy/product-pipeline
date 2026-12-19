#!/usr/bin/env bash
# F-11 migration: the plugin ships no hook any more; the git and secrets hooks live in the workspace.
# 1. writes .claude/hooks/block-dangerous-git.sh (the plugin's copy of the upstream git guard) and
#    .claude/hooks/protect-secrets.sh (the plugin's template) when missing, and wires both into
#    .claude/settings.json (PreToolUse) when not wired yet. An existing hook file is the user's: kept.
# 2. drops the `push` key from the write-code map of pipeline.yaml (push is always blocked).
# Run from the workspace root (or pass the workspace root as $1).
# Idempotent: a re-run changes nothing.
set -eu
PLUGIN="$(cd "$(dirname "$0")/.." && pwd)"
python3 - "${1:-$PWD}" "$PLUGIN" <<'PY'
import json, re, shutil, stat, sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
plugin = Path(sys.argv[2])

HOOKS = [
    ("block-dangerous-git.sh", plugin / "skills/git-guardrails-claude-code/scripts/block-dangerous-git.sh", "Bash"),
    ("protect-secrets.sh", plugin / "hook-templates/protect-secrets.sh", "Bash|Read|Edit|Write|MultiEdit|NotebookEdit|Grep|Glob|mcp__.*"),
]

hooks_dir = root / ".claude" / "hooks"
settings_path = root / ".claude" / "settings.json"
settings = {}
if settings_path.is_file():
    try:
        settings = json.loads(settings_path.read_text(encoding="utf-8"))
    except ValueError:
        print(".claude/settings.json is not valid JSON; hooks not wired, fix the file and run again")
        settings = None

for name, source, matcher in HOOKS:
    target = hooks_dir / name
    if target.exists():
        print(f".claude/hooks/{name}: exists, kept")
    else:
        hooks_dir.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)
        target.chmod(target.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
        print(f".claude/hooks/{name}: written")
    if settings is None:
        continue
    pre = settings.setdefault("hooks", {}).setdefault("PreToolUse", [])
    wired = any(name in h.get("command", "") for e in pre for h in e.get("hooks", []))
    if wired:
        print(f".claude/settings.json: {name} already wired")
    else:
        pre.append({"matcher": matcher, "hooks": [{"type": "command", "command": f'"$CLAUDE_PROJECT_DIR"/.claude/hooks/{name}'}]})
        print(f".claude/settings.json: {name} wired")

if settings is not None and settings_path.parent.is_dir():
    out = json.dumps(settings, indent=2, ensure_ascii=False) + "\n"
    if not settings_path.is_file() or settings_path.read_text(encoding="utf-8") != out:
        settings_path.write_text(out, encoding="utf-8")

profile = root / "pipeline.yaml"
if profile.is_file():
    text = profile.read_text(encoding="utf-8", errors="surrogateescape")
    lines = text.split("\n")
    out_lines, in_wc, changed = [], False, False
    for l in lines:
        if re.match(r"write-code:", l):
            in_wc = True
            m = re.search(r"\{(.*)\}", l)
            if m and "push:" in m.group(1):
                parts = [p for p in re.split(r",\s*(?![^{}]*\})", m.group(1).strip()) if not p.strip().startswith("push:")]
                l = l[:m.start()] + "{ " + ", ".join(p.strip() for p in parts) + " }" + l[m.end():]
                changed = True
        elif in_wc and l and not l.startswith((" ", "\t", "#")):
            in_wc = False
        elif in_wc and re.match(r"\s+push:", l):
            changed = True
            continue
        out_lines.append(l)
    if changed:
        profile.write_text("\n".join(out_lines), encoding="utf-8", errors="surrogateescape")
        print("pipeline.yaml: write-code.push removed (push is always blocked)")
    else:
        print("pipeline.yaml: no write-code.push; nothing to do")
PY
