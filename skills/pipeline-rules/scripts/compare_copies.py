#!/usr/bin/env python3
"""Compares the copies of one truth that stay. Reads files, writes nothing.

Usage:
  compare_copies.py docs-agents [--root DIR]   docs/agents/ of a workspace against the setup templates and the profile
  compare_copies.py profile-defaults           status.py copies of the profile defaults against PROFILE.md
  compare_copies.py ask-matt                   every skill of skills/index.json is routed by ask-matt
  compare_copies.py restated                   rule sentences held by more than one skill folder
  compare_copies.py all [--root DIR]           all of them

Prints one line per finding; exit 1 when there is any finding.
"""
import argparse
import json
import re
import sys
from pathlib import Path

SKILLS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(SKILLS / "ask-matt" / "scripts"))
import status  # noqa: E402  (the one reader of the profile; its copies are what is compared)

HEADING = re.compile(r"^#{1,6}\s+(.*?)\s*$", re.M)
LAYOUT_LINE = re.compile(r"^Layout in use:.*$", re.M)
SENTENCE = re.compile(r"(?<=[.!?:;])\s+|\n")
MIN_RESTATED = 60


def headings(text):
    return HEADING.findall(re.sub(r"```.*?```", "", text, flags=re.S))


def wanted_docs(profile):
    """docs/agents/ files the profile uses -> the template names that may seed each."""
    tracker = str(profile.get("issue-tracker", "local"))
    wanted = {
        "issue-tracker.md": [f"issue-tracker-{tracker}.md" if tracker != "other" else "issue-tracker-other-example.md"],
        "domain.md": ["domain.md"],
    }
    if tracker != "local":
        wanted["triage-labels.md"] = ["triage-labels.md"]
    if (profile.get("publish") or {}).get("wiki") == "on":
        wanted["publish.md"] = ["publish-confluence.md", "publish.md"]
    return wanted


def compare_docs_agents(root):
    out = []
    templates = SKILLS / "setup-product-pipeline"
    folder = Path(root) / "docs" / "agents"
    profile = status.load_profile(Path(root))
    wanted = wanted_docs(profile)
    have = {p.name for p in folder.glob("*.md")} if folder.is_dir() else set()
    for name in sorted(have - set(wanted)):
        out.append(f"docs/agents/{name}: the profile does not use it")
    for name, seeds in wanted.items():
        if name not in have:
            out.append(f"docs/agents/{name}: the profile uses it, the file is missing (run /setup-product-pipeline)")
            continue
        text = (folder / name).read_text()
        if name == "domain.md":
            tpl = (templates / "domain.md").read_text()
            if LAYOUT_LINE.sub("", text).strip() != LAYOUT_LINE.sub("", tpl).strip():
                out.append("docs/agents/domain.md: differs from the template outside its `Layout in use:` line (re-run /setup-product-pipeline)")
            continue
        # a seed template is filled in: its headings stay, its body is the team's
        best = None
        for seed in seeds:
            missing = [h for h in headings((templates / seed).read_text()) if h not in headings(text)]
            if best is None or len(missing) < len(best):
                best = missing
        for h in best or []:
            out.append(f"docs/agents/{name}: template heading \"{h}\" is missing")
    return out


def compare_profile_defaults():
    out = []
    text = (SKILLS / "pipeline-rules" / "PROFILE.md").read_text()
    block = re.search(r"## Default profile\s+```yaml\n(.*?)```", text, re.S)
    if not block:
        return ["PROFILE.md: no default profile block"]
    documented = status.parse_yaml(block.group(1))
    copy = dict(status.DEFAULTS)
    # keys the Keys table gives a default for, outside the block
    for key in ("feature-word", "id-pattern"):
        row = re.search(rf"^\| `{key}` \|.*\| `(.*?)` \|$", text, re.M)
        if row:
            documented[key] = row.group(1)
    for key in sorted(set(documented) | set(copy)):
        if documented.get(key) != copy.get(key):
            out.append(f"status.py DEFAULTS[{key!r}] = {copy.get(key)!r}; PROFILE.md says {documented.get(key)!r}")
    example = status.parse_yaml((SKILLS / "setup-product-pipeline" / "profiles" / "default.yaml").read_text())
    for key in sorted(set(documented) & set(example)):  # an example profile is a preset: keys it omits are not drift
        if example.get(key) != documented.get(key):
            out.append(f"profiles/default.yaml {key!r} = {example.get(key)!r}; PROFILE.md says {documented.get(key)!r}")
    return out


def compare_ask_matt():
    names = [s["name"] for s in json.loads((SKILLS / "index.json").read_text())["skills"]]
    router = (SKILLS / "ask-matt" / "SKILL.md").read_text()
    out = [f"ask-matt/SKILL.md does not route `{n}` (a skill of index.json)" for n in names
           if n != "ask-matt" and not re.search(rf"`/?{re.escape(n)}\b", router)]
    for n in sorted(set(re.findall(r"`/([a-z][a-z-]+)", router))):
        if n not in names and n not in ("clear", "compact"):
            out.append(f"ask-matt/SKILL.md routes `/{n}`, which is no skill of index.json")
    return out


def verbatim_skills():
    path = SKILLS.parent / "UPSTREAM.md"
    if not path.exists():
        return set()
    return {m.group(1) for m in re.finditer(r"^\| (?:[a-z-]+/)?([a-z-]+) \|[^|]*\| verbatim \|", path.read_text(), re.M)}


def compare_restated():
    seen = {}
    skip = verbatim_skills()
    for path in sorted(SKILLS.glob("*/**/*.md")):
        skill = path.relative_to(SKILLS).parts[0]
        if skill in skip or skill == "setup-product-pipeline":  # seed templates repeat their output on purpose
            continue
        body = re.sub(r"```.*?```", "", path.read_text(), flags=re.S)
        for raw in SENTENCE.split(body):
            s = re.sub(r"\s+", " ", re.sub(r"^[\s>*\-\d.|#]+", "", raw)).strip()
            if len(s) < MIN_RESTATED or s.lower().startswith("read ") or "](" in s and s.startswith("["):
                continue
            seen.setdefault(s.lower(), {}).setdefault(skill, path.relative_to(SKILLS))
    out = []
    for s, where in sorted(seen.items()):
        if len(where) > 1:
            out.append(f"restated in {', '.join(str(p) for p in where.values())}: \"{s[:90]}\"")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["docs-agents", "profile-defaults", "ask-matt", "restated", "all"])
    ap.add_argument("--root", default=".")
    a = ap.parse_args()
    found = []
    if a.what in ("docs-agents", "all"):
        found += compare_docs_agents(a.root)
    if a.what in ("profile-defaults", "all"):
        found += compare_profile_defaults()
    if a.what in ("ask-matt", "all"):
        found += compare_ask_matt()
    if a.what in ("restated", "all"):
        found += compare_restated()
    print("\n".join(found) if found else "no differences")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
