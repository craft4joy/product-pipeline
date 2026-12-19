#!/usr/bin/env python3
"""Promotion pass: list reasons that repeat across (or inside) features. Reads files, writes nothing.

Usage: promotion_candidates.py [--root DIR] [--min-overlap 0.6]

Scans features/*/*/reasons.md (active, frozen and closed features alike). Superseded entries are skipped.
A candidate is two or more active entries that share a topic and whose Reason texts overlap
(word overlap), or that carry the same title words. Entries that already have a `Rule:` line are skipped.
The PM decides; this script only offers.
"""
import argparse
import re
import sys
from pathlib import Path

HEAD = re.compile(r"^## ([A-Za-z]+-\d+)\s+(.*?)\s+[—–-]+\s+(active|superseded)([^\n]*)$", re.M)
STOP = set("a an the of to in on for and or is are be it its that this we do not no per as by with at from".split())


def words(text):
    return {w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOP and len(w) > 2}


def entries(root):
    out = []
    for path in sorted(Path(root).glob("features/*/*/reasons.md")):
        fid = path.parent.name
        text = path.read_text(encoding="utf-8")
        heads = list(HEAD.finditer(text))
        for i, m in enumerate(heads):
            block = text[m.start():heads[i + 1].start() if i + 1 < len(heads) else len(text)]
            if m.group(3) == "superseded":
                continue
            if re.search(r"^- Rule:", block, re.M):
                continue
            topics = re.search(r"\btopics:\s*([^\n·]*)", block)
            reason = " ".join(re.findall(r"^- Reason:\s*(.*)$", block, re.M))
            out.append({"ref": f"{fid} {m.group(1)}", "title": m.group(2), "reason": reason,
                        "topics": {t.strip().lower() for t in topics.group(1).split(",") if t.strip()} if topics else set()})
    return out


def overlap(a, b):
    wa, wb = words(a), words(b)
    return len(wa & wb) / min(len(wa), len(wb)) if wa and wb else 0.0


def candidates(items, threshold=0.6):
    """Groups (connected pairs) of entries sharing a topic with overlapping reason or title text."""
    parent = list(range(len(items)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            a, b = items[i], items[j]
            if a["topics"] & b["topics"] and (overlap(a["reason"], b["reason"]) >= threshold or overlap(a["title"], b["title"]) >= 0.8):
                parent[find(i)] = find(j)
    groups = {}
    for i in range(len(items)):
        groups.setdefault(find(i), []).append(items[i])
    return [g for g in groups.values() if len(g) > 1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--min-overlap", type=float, default=0.6)
    args = ap.parse_args()
    found = candidates(entries(args.root), args.min_overlap)
    if not found:
        print("Promotion pass: 0 candidates")
        return 0
    print(f"Promotion pass: {len(found)} candidate(s)")
    for g in found:
        print("- " + "; ".join(f"{e['ref']} {e['title']}" for e in g))
        print(f"  topics: {', '.join(sorted(set.union(*(e['topics'] for e in g))))}")
        print(f"  reason: {g[0]['reason']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
