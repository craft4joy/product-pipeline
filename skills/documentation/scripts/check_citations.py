#!/usr/bin/env python3
"""Citation check for a tech-documentation folder. Reads only; exit 1 on any problem.

Usage: check_citations.py tech-documentation/<product> [more folders] [--root <workspace root>]

Rules checked are listed in DOCUMENTATION-FORMAT.md -> "Citation check".
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path

NOT_TOPIC = {"index.md", "sources.md", "open-questions.md"}
TAG = re.compile(r"\[(seen|api|code|conflict|person:[^\]]*|spec:[^\]]*)\]")
PERSON = re.compile(r"person:\s*[^,\]]+,\s*\d{4}-\d{2}-\d{2}$")
SPEC = re.compile(r"spec:\s*\S+$")
CITE = re.compile(r"`([A-Za-z0-9_.@\-]+/[A-Za-z0-9_./@\-]+?)(?::(\d+)(?:-(\d+))?)?`")
LINK = re.compile(r"\]\(([^)#\s]+)?(#[^)\s]*)?\)")
BULLET = re.compile(r"^\s*(?:[-*+]|\d+\.)\s+(.*)$")
MAX_FACT_CHARS = 250  # warning only: one fact per line, one tag per fact


def git(path, *args):
    """Run git in path; return stdout bytes, or None when it fails."""
    try:
        out = subprocess.run(["git", "-C", str(path), *args], capture_output=True, check=True)
    except (OSError, subprocess.CalledProcessError):
        return None
    return out.stdout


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


class Repo:
    """A cited repo: where it is, which commit the tech-documentation records, and a cache of file lengths."""

    def __init__(self, path, commit):
        self.path, self.commit, self.lengths = path, commit, {}
        self.commit_ok = bool(path and commit and git(path, "cat-file", "-e", f"{commit}^{{commit}}") is not None)

    def length(self, rest):
        """Line count of the file at the recorded commit (working tree without a commit); None = no such file."""
        if rest not in self.lengths:
            if self.commit_ok:
                data = git(self.path, "show", f"{self.commit}:{rest}")
            else:
                target = self.path / rest
                data = target.read_bytes() if target.is_file() else None
            self.lengths[rest] = None if data is None else len(data.decode("utf-8", errors="ignore").splitlines())
        return self.lengths[rest]


def load_repos(folder, root):
    repos, notes = {}, []
    src = folder / "sources.md"
    if src.is_file():
        for row in table_rows(src.read_text(encoding="utf-8"), "Source versions"):
            if not row.get("repo"):
                continue
            path = (root / row["path"]).resolve() if row.get("path") else None
            path = path if path and path.is_dir() else None
            commit = row.get("commit") or None
            repo = Repo(path, commit)
            repos[row["repo"]] = repo
            if path and commit and not repo.commit_ok:
                notes.append(f"sources.md: recorded commit {commit} not found in {row['repo']} "
                             f"(shallow clone? run `git -C {row['path']} fetch --unshallow`); its citations are not verified")
            elif path and commit:
                ahead = git(path, "rev-list", "--count", f"{commit}..HEAD")
                if ahead is not None:
                    notes.append(f"info: {row['repo']} is {ahead.decode().strip()} commit(s) ahead of recorded {commit}")
    return repos, notes


def check_citation(match, repos, stats):
    """Return a problem text, or None."""
    path, first, last = match.group(1), match.group(2), match.group(3)
    repo_name, _, rest = path.partition("/")
    if repo_name not in repos:
        return f"repo '{repo_name}' is not listed in sources.md"
    repo = repos[repo_name]
    if first and (int(first) < 1 or (last and int(last) < int(first))):
        return f"invalid line range {first}{'-' + last if last else ''} in {path}"
    if repo.path is None or (repo.commit and not repo.commit_ok):
        stats["unverified"] += 1
        return None
    length = repo.length(rest)
    if length is None:
        where = f" at {repo.commit}" if repo.commit_ok else ""
        return f"cited file does not exist{where}: {path}"
    if first and int(last or first) > length:
        return f"cited line {last or first} is past the end of {path} ({length} lines)"
    stats["verified"] += 1
    return None


def fact_warnings(text, tags):
    out = []
    if len(text) > MAX_FACT_CHARS:
        out.append(f"fact line has {len(text)} characters (over {MAX_FACT_CHARS}): split it")
    if len(tags) > 1:
        out.append(f"fact line has {len(tags)} evidence tags: one fact, one tag")
    return out


def check_fact(text, repos, stats, warnings):
    problems = []
    tags = [m.group(1) for m in TAG.finditer(text)]
    if not tags:
        return ["fact without an evidence tag"]
    warnings += fact_warnings(text, tags)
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


def check_topic(path, repos, stats, warnings):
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
                found = []
                problems += [(no, p) for p in check_fact(body, repos, stats, found)]
                warnings += [(no, w) for w in found]
        elif line.lstrip().startswith("|"):
            intro = "none"
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if not in_table:
                in_table = True  # header row
            elif not all(re.fullmatch(r":?-+:?", c) for c in cells if c):
                stats["facts"] += 1
                found = []
                problems += [(no, p) for p in check_fact(line, repos, stats, found)]
                warnings += [(no, w) for w in found]
        elif intro in ("open", "in"):
            intro = "in"  # the line saying what the file covers
        else:
            problems.append((no, "prose that is neither heading, fact line nor diagram"))
    return problems


def dedupe(items):
    """Same problem text on several lines is shown once, at its first line, with a count."""
    seen = {}
    for where, text in items:
        seen.setdefault(text, []).append(where)
    return [(wheres[0], text + (f" (and {len(wheres) - 1} more line(s))" if len(wheres) > 1 else ""))
            for text, wheres in seen.items()]


def check_folder(folder, root):
    stats = {"facts": 0, "verified": 0, "unverified": 0}
    problems, warnings, notes = [], [], []
    if not folder.is_dir():
        return [f"{folder}: not a folder"], warnings, notes, stats
    repos, notes = load_repos(folder, root)
    problems += [n for n in notes if not n.startswith("info:")]
    notes = [n for n in notes if n.startswith("info:")]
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
        found, warned = [], []
        check = check_topic(topic, repos, stats, warned)
        found += [((topic.name, no), text) for no, text in check]
        problems += [f"{folder.name}/{n}:{no}: {t}" for (n, no), t in dedupe(found)]
        warnings += [f"{folder.name}/{topic.name}:{no}: {t}" for no, t in warned]
    return problems, warnings, notes, stats


def main():
    ap = argparse.ArgumentParser(description="Citation check for tech-documentation folders; reads only.")
    ap.add_argument("folders", nargs="+")
    ap.add_argument("--root", default=".", help="workspace root the Path column of sources.md is relative to")
    args = ap.parse_args()
    root = Path(args.root).resolve()
    total = 0
    for name in args.folders:
        folder = Path(name) if Path(name).is_absolute() else root / name
        problems, warnings, notes, stats = check_folder(folder, root)
        for line in notes + [f"warning: {w}" for w in warnings] + problems:
            print(line)
        total += len(problems)
        print(f"{folder.name}: {stats['facts']} fact lines, {stats['verified']} citations verified in code, "
              f"{stats['unverified']} not verified, {len(warnings)} warnings, {len(problems)} problems")
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
