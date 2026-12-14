#!/usr/bin/env python3
"""Citation check for a baseline folder. Reads only; exit 1 on any problem.

Usage: check_citations.py baseline/<product> [more folders] [--root <repo root>]

Rules checked are listed in BASELINE-FORMAT.md -> "Citation check".
"""
import argparse
import re
import sys
from pathlib import Path

NOT_TOPIC = {"index.md", "sources.md", "open-questions.md"}
TAG = re.compile(r"\[(seen|api|code|conflict|person:[^\]]*|spec:[^\]]*)\]")
PERSON = re.compile(r"person:\s*[^,\]]+,\s*\d{4}-\d{2}-\d{2}$")
SPEC = re.compile(r"spec:\s*\S+$")
CITE = re.compile(r"`([A-Za-z0-9_.@\-]+/[A-Za-z0-9_./@\-]+?)(?::(\d+)(?:-(\d+))?)?`")
LINK = re.compile(r"\]\(([^)#\s]+)?(#[^)\s]*)?\)")
BULLET = re.compile(r"^\s*(?:[-*+]|\d+\.)\s+(.*)$")


def table_rows(text, heading):
    rows, head, inside = [], None, False
    for line in text.splitlines():
        if line.startswith("## "):
            inside, head = line[3:].strip().lower() == heading.lower(), None
            continue
        if not inside or not line.strip().startswith("|"):
            continue
        cells = [c.strip().strip("`") for c in line.strip().strip("|").split("|")]
        if head is None:
            head = [c.lower() for c in cells]
        elif not all(re.fullmatch(r":?-+:?", c) for c in cells if c):
            rows.append(dict(zip(head, cells)))
    return rows


def load_repos(folder, root):
    repos = {}
    src = folder / "sources.md"
    if src.is_file():
        for row in table_rows(src.read_text(encoding="utf-8"), "Source versions"):
            if row.get("repo"):
                path = (root / row["path"]).resolve() if row.get("path") else None
                repos[row["repo"]] = path if path and path.is_dir() else None
    return repos


def check_citation(match, repos, stats):
    """Return a problem text, or None."""
    path, first, last = match.group(1), match.group(2), match.group(3)
    repo, _, rest = path.partition("/")
    if repo not in repos:
        return f"repo '{repo}' is not listed in sources.md"
    if repos[repo] is None:
        stats["unverified"] += 1
        return None
    target = repos[repo] / rest
    if not target.is_file():
        return f"cited file does not exist: {path}"
    if first:
        with target.open(encoding="utf-8", errors="ignore") as fh:
            length = sum(1 for _ in fh)
        if int(last or first) > length:
            return f"cited line {last or first} is past the end of {path} ({length} lines)"
    stats["verified"] += 1
    return None


def check_fact(text, repos, stats):
    problems = []
    tags = [m.group(1) for m in TAG.finditer(text)]
    if not tags:
        return ["fact without an evidence tag"]
    cites = list(CITE.finditer(text))
    for tag in tags:
        if tag in ("seen", "api", "code") and not cites:
            problems.append(f"[{tag}] without a code citation")
        elif tag.startswith("person:") and not PERSON.match(tag):
            problems.append("[person: …] needs a name and a date (YYYY-MM-DD)")
        elif tag.startswith("spec:") and (not SPEC.match(tag) or not LINK.search(text)):
            problems.append("[spec: …] needs a feature id and a link to the spec")
    for cite in cites:
        problem = check_citation(cite, repos, stats)
        if problem:
            problems.append(problem)
    return problems


def check_topic(path, repos, stats):
    problems, fenced, in_table = [], False, False
    intro = "none"  # none | open (title seen) | in (inside the one paragraph under the title)
    for no, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.rstrip()
        if line.lstrip().startswith(("```", "~~~")):
            fenced = not fenced
            continue
        if fenced:
            continue
        if not line.strip():
            in_table = False
            intro = "none" if intro == "in" else intro
            continue
        if line.lstrip().startswith(("<!--", ">")):
            continue
        if line.startswith("#"):
            intro, in_table = ("open" if line.startswith("# ") else "none"), False
            continue
        bullet = BULLET.match(line)
        if bullet:
            intro, body = "none", bullet.group(1).strip()
            if body.endswith(":"):
                continue
            stats["facts"] += 1
            if "[conflict]" not in body:
                problems += [(no, p) for p in check_fact(body, repos, stats)]
        elif line.lstrip().startswith("|"):
            intro = "none"
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if not in_table:
                in_table = True  # header row
            elif not all(re.fullmatch(r":?-+:?", c) for c in cells if c):
                stats["facts"] += 1
                problems += [(no, p) for p in check_fact(line, repos, stats)]
        elif intro in ("open", "in"):
            intro = "in"  # the line saying what the file covers
        else:
            problems.append((no, "prose that is neither heading, fact line nor diagram"))
    return problems


def check_folder(folder, root):
    stats = {"facts": 0, "verified": 0, "unverified": 0}
    problems = []
    if not folder.is_dir():
        return [f"{folder}: not a folder"], stats
    repos = load_repos(folder, root)
    topics = sorted(p for p in folder.glob("*.md") if p.name not in NOT_TOPIC)
    index = folder / "index.md"
    if not index.is_file():
        problems.append(f"{folder.name}/index.md: missing")
        linked = set()
    else:
        linked = {m.group(1) for m in LINK.finditer(index.read_text(encoding="utf-8")) if m.group(1)}
        for name in sorted(linked):
            if "://" not in name and not (folder / name).exists():
                problems.append(f"{folder.name}/index.md: link to a file that does not exist: {name}")
    for name in ("sources.md", "open-questions.md"):
        if not (folder / name).is_file():
            problems.append(f"{folder.name}/{name}: missing")
    for topic in topics:
        if topic.name not in linked:
            problems.append(f"{folder.name}/{topic.name}: not in the routing table of index.md")
        for no, text in check_topic(topic, repos, stats):
            problems.append(f"{folder.name}/{topic.name}:{no}: {text}")
    return problems, stats


def main():
    ap = argparse.ArgumentParser(description="Citation check for baseline folders; reads only.")
    ap.add_argument("folders", nargs="+")
    ap.add_argument("--root", default=".", help="repo root the Path column of sources.md is relative to")
    args = ap.parse_args()
    root = Path(args.root).resolve()
    total = 0
    for name in args.folders:
        folder = Path(name) if Path(name).is_absolute() else root / name
        problems, stats = check_folder(folder, root)
        for problem in problems:
            print(problem)
        total += len(problems)
        print(f"{folder.name}: {stats['facts']} fact lines, {stats['verified']} citations verified in code, "
              f"{stats['unverified']} not verified (repo not found), {len(problems)} problems")
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
