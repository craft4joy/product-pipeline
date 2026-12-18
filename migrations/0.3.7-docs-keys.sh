#!/usr/bin/env bash
# F-11 migration: baseline.kept-current-by build/team becomes docs + a `docs` key naming the performer.
# build -> docs.kept-current-by: builder, team -> pm; docs.home stays workspace (no file moves).
# Run from the workspace root (or pass the workspace root as $1).
# Idempotent: a re-run changes nothing.
set -eu
python3 - "${1:-$PWD}" <<'PY'
import re, sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
profile = root / "pipeline.yaml"
if not profile.is_file():
    print("pipeline.yaml not found; nothing to do")
    sys.exit(0)

PERFORMER = {"build": "builder", "team": "pm"}
text = profile.read_text(encoding="utf-8", errors="surrogateescape")
lines = text.split("\n")
has_docs = any(re.match(r"docs:", l) for l in lines)
KEY = re.compile(r"(kept-current-by:\s*)(build|team)\b")

found = None
for i, l in enumerate(lines):
    if re.match(r"baseline:", l):
        if "{" in l:
            m = KEY.search(l)
            if m:
                found = (i, m)
        else:
            j = i + 1
            while j < len(lines) and (lines[j].startswith((" ", "\t")) or not lines[j].strip()):
                m = KEY.search(lines[j])
                if m and not lines[j].lstrip().startswith("#"):
                    found = (j, m)
                    break
                j += 1
        break

if not found:
    print("no baseline.kept-current-by build or team; nothing to do")
    sys.exit(0)

i, m = found
performer = PERFORMER[m.group(2)]
lines[i] = KEY.sub(r"\1docs", lines[i], count=1)
if has_docs:
    print(f"pipeline.yaml: baseline.kept-current-by is now docs; the docs key exists and is not written (performer was {performer})")
else:
    # the docs key goes on the line after the baseline key (after its block in block form)
    at = next(k for k, l in enumerate(lines) if re.match(r"baseline:", l)) + 1
    if "{" not in lines[at - 1]:
        while at < len(lines) and lines[at].startswith((" ", "\t")):
            at += 1
    lines.insert(at, f"docs: {{ home: workspace, kept-current-by: {performer} }}")
    print(f"pipeline.yaml: baseline.kept-current-by is now docs; docs written with kept-current-by: {performer}")
out = "\n".join(lines)
profile.write_text(out, encoding="utf-8", errors="surrogateescape")
PY
