#!/usr/bin/env python3
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import promotion_candidates as pc

fails = []


def check(name, ok):
    print(("PASS " if ok else "FAIL ") + name)
    if not ok:
        fails.append(name)


def entry(i, title, status, reason, extra=""):
    return f"## D-{i} {title} — {status}\nsource: tickets/closed/01-x.md · 2026-12-01 · topics: layout\n- Reason: {reason}\n{extra}\n"


root = Path(tempfile.mkdtemp())
for band, fid, body in (
    ("open", "F-01", entry(1, "Merge frozen", "active", "cleanup must not lose data")),
    ("closed", "F-02", entry(1, "Keep frozen as is", "active", "cleanup must not lose data ever") + entry(2, "Old", "superseded by D-1", "cleanup must not lose data")),
    ("closed", "F-03", entry(1, "Unrelated", "active", "colour palette is blue")
     + entry(2, "Ruled", "active", "cleanup must not lose data", "- Rule: rules/x.md#y")),
):
    d = root / "features" / band / fid
    d.mkdir(parents=True)
    (d / "reasons.md").write_text(f"# Reasons — {fid}\n\n{body}", encoding="utf-8")
groups = pc.candidates(pc.entries(root))
refs = sorted(e["ref"] for g in groups for e in g)
check("a repeated reason across an active and a closed feature is a candidate", refs == ["F-01 D-1", "F-02 D-1"])
check("superseded entries, entries with a Rule: and unrelated text are skipped", len(groups) == 1)
sys.exit(1 if fails else 0)
