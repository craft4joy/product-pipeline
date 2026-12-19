#!/usr/bin/env python3
"""Frontmatter lint of the skills (maintainer tool, not shipped).

Usage: python3 scripts/lint-frontmatter.py [--repo PATH]

Every skills/<name>/SKILL.md starts with a `---` block holding `name:` equal to the
folder name and a non-empty single-line `description:`. Exit 0 = clean; 1 = problems,
each printed as `problem: <file>: <what>`.
"""
import argparse, re, sys
from pathlib import Path


def lint(repo):
    problems = []
    for skill in sorted((repo / "skills").glob("*/SKILL.md")):
        rel = skill.relative_to(repo)
        lines = skill.read_text().split("\n")
        if not lines or lines[0] != "---" or "---" not in lines[1:]:
            problems.append(f"problem: {rel}: no frontmatter block")
            continue
        block = lines[1:lines.index("---", 1)]
        keys = {}
        for l in block:
            m = re.match(r"([A-Za-z][\w-]*):\s*(.*)$", l)
            if m:
                keys[m.group(1)] = m.group(2).strip()
        if keys.get("name") != skill.parent.name:
            problems.append(f"problem: {rel}: name `{keys.get('name')}` is not the folder name `{skill.parent.name}`")
        d = keys.get("description", "")
        if not d or d in (">", "|", ">-", "|-"):
            problems.append(f"problem: {rel}: description missing or empty")
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=str(Path(__file__).resolve().parent.parent))
    problems = lint(Path(ap.parse_args().repo))
    print("\n".join(problems) if problems else "frontmatter ok")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
