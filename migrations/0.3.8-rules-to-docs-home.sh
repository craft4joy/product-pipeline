#!/usr/bin/env bash
# F-11 migration (D-23): with docs.home: code-repo, the product rules move from the workspace rules/ to docs/rules/ of the write-code.repo checkout.
# Run from the workspace root (or pass the workspace root as $1).
# Idempotent: a file already at the destination is left, and a re-run moves nothing.
set -eu
python3 - "${1:-$PWD}" <<'PY'
import re, sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
profile = root / "pipeline.yaml"
if not profile.is_file():
    print("pipeline.yaml not found; nothing to do")
    sys.exit(0)
text = profile.read_text(encoding="utf-8", errors="surrogateescape")

def block(key):
    """The text of a top-level key: its inline map or its indented lines."""
    m = re.search(rf"^{key}:(.*(?:\n(?:[ \t]+.*|\s*))*)", text, re.M)
    return m.group(1) if m else ""

home = re.search(r"home:\s*([\w-]+)", block("docs"))
repo = re.search(r"repo:\s*(\S+)", block("write-code"))
if not home or home.group(1) != "code-repo" or not repo:
    print("docs.home is not code-repo with a write-code.repo; rules stay where they are")
    sys.exit(0)
src = root / "rules"
dst = (root / repo.group(1).strip("\"'")).resolve() / "docs" / "rules"
if not src.is_dir():
    print("no rules/ in the workspace; nothing to move")
    sys.exit(0)
moved = kept = 0
dst.mkdir(parents=True, exist_ok=True)
for f in sorted(src.iterdir()):
    if not f.is_file():
        continue
    target = dst / f.name
    if target.exists():
        print(f"kept {f.name}: already at {target}")
        kept += 1
        continue
    body = f.read_text(encoding="utf-8", errors="surrogateescape")
    # relative links: from rules/ they reach the workspace, from docs/rules/ they must go three folders further up
    def relink(m):
        rest = m.group(1)
        repo_rel = re.match(r"repos/[^/)]+/(.*)", rest)
        return "](../../" + repo_rel.group(1) if repo_rel else "](../../../../" + rest
    body = re.sub(r"\]\(\.\./(?!\.\./)([^)]*)", relink, body)
    target.write_text(body, encoding="utf-8", errors="surrogateescape")
    f.unlink()
    print(f"moved {f.name} -> {target}")
    moved += 1
if not any(src.iterdir()):
    src.rmdir()
    print("removed the empty rules/")
print(f"rules to the docs home: {moved} moved, {kept} kept")
PY
