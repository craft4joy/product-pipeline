#!/usr/bin/env python3
"""Row-vs-diff check of UPSTREAM.md (maintainer tool, not shipped).

Usage: python3 scripts/upstream-rows.py --upstream DIR [--repo PATH] [--max-adapted-lines N]

DIR is a clone of the upstream repo checked out at the synced commit (its `skills/` folder).
Exit 0 = every row agrees with the diff; 1 = at least one `problem:` line; 2 = cannot run.

Kinds in the table: verbatim (equals upstream), adapted (small diff, every change listed),
rewritten (large diff, the row summarises). Problems:
  verbatim   a verbatim folder differs from upstream, or an adapted/rewritten one equals it
  adapted    diff larger than N lines (default 60): the row must be `rewritten`
  files      an adapted row does not name a differing file other than SKILL.md
  rows       a skill folder has no row (and is not listed as own), a row has no folder, or an
             upstream-derived skill lacks agents/openai.yaml (the one rule: kept for every skill upstream ships it for)
  synced     the clone is not at the Synced commit
"""
import argparse, difflib, re, subprocess, sys
from pathlib import Path


def folder_files(d):
    return {str(p.relative_to(d)): p for p in sorted(d.rglob("*")) if p.is_file() and "__pycache__" not in p.parts and p.name != ".DS_Store"}


def diff_lines(up, loc):
    uf, lf = (folder_files(up) if up.is_dir() else {}), folder_files(loc)
    total, files = 0, []
    for name in sorted(set(uf) | set(lf)):
        a = uf[name].read_text(errors="replace").splitlines() if name in uf else []
        b = lf[name].read_text(errors="replace").splitlines() if name in lf else []
        if a == b and (name in uf) == (name in lf):
            continue
        n = sum(1 for l in difflib.unified_diff(a, b, lineterm="", n=0) if l[:1] in "+-" and l[:3] not in ("+++", "---"))
        total += n
        files.append(name)
    return total, files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--upstream", required=True)
    ap.add_argument("--repo", default=".")
    ap.add_argument("--max-adapted-lines", type=int, default=60)
    a = ap.parse_args()
    repo, up = Path(a.repo).resolve(), Path(a.upstream).resolve()
    text = (repo / "UPSTREAM.md").read_text()
    if not (up / "skills").is_dir():
        print("cannot run: no skills/ in --upstream", file=sys.stderr); return 2
    synced = re.search(r"^Synced commit:\s*(\w+)", text, re.M).group(1)
    r = subprocess.run(["git", "-C", str(up), "rev-parse", "HEAD"], capture_output=True, text=True)
    problems = []
    if r.stdout.strip() != synced:
        problems.append(f"synced: clone is at {r.stdout.strip()[:7]}, UPSTREAM.md says {synced[:7]}")
    rows = {}
    for line in text.splitlines():
        c = [x.strip() for x in line.strip().strip("|").split("|")]
        if len(c) == 4 and c[2] in ("verbatim", "adapted", "rewritten"):
            rows[c[0].split("/")[-1]] = (c[1].strip("`"), c[2], c[3])
    skills = repo / "skills"
    own = set(re.findall(r"`([\w-]+)`", text.split("## Own skills")[1].split("##")[0])) if "## Own skills" in text else set()
    folders = {p.name for p in skills.iterdir() if p.is_dir()}
    for n in sorted(folders - set(rows) - own):
        problems.append(f"rows: skills/{n} has no row and is not listed as own")
    for n in sorted(set(rows) - folders):
        problems.append(f"rows: row {n} has no folder")
    for n in sorted(folders & set(rows)):
        if not (skills / n / "agents/openai.yaml").is_file():
            problems.append(f"rows: skills/{n}/agents/openai.yaml is missing")
    for n, (path, kind, changes) in sorted(rows.items()):
        if n not in folders:
            continue
        upd = up / path
        if not upd.is_dir():
            problems.append(f"rows: {n}: upstream path {path} not found"); continue
        total, files = diff_lines(upd, skills / n)
        if kind == "verbatim" and total:
            problems.append(f"verbatim: {n} differs from upstream in {', '.join(files)}")
        elif kind != "verbatim" and not total:
            problems.append(f"verbatim: {n} is {kind} but equals upstream")
        elif kind == "adapted":
            if total > a.max_adapted_lines:
                problems.append(f"adapted: {n} differs in {total} lines (max {a.max_adapted_lines}): make the row `rewritten`")
            for f in files:
                if (upd / f).is_file() and f != "SKILL.md" and f"`{f}`" not in changes and f"`{Path(f).name}`" not in changes:
                    problems.append(f"files: {n} row does not name `{f}`, which differs")
    for p in problems:
        print("problem:", p)
    print(f"{len(rows)} rows checked, {len(problems)} problem(s)")
    return 1 if problems else 0


sys.exit(main())
