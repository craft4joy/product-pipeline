#!/usr/bin/env python3
"""The one release check of the plugin repo (maintainer tool, not shipped).

Usage: python3 scripts/release-check.py [--base REF] [--repo PATH] [--released X.Y.Z]
                                        [--installed PATH] [--eval-run SKILL ...]
                                        [--stale-days N] [--json]

Exit 0 = no problem; 1 = at least one problem. Reports, never fails: words per
skill, merged and stale branches, installed vs released build.

Problems (each line starts with `problem:`):
  version     one source (package.json); marketplace entries equal it; never lower than BASE
  pins        version pins duplicated in mcp-atlassian.json and install-deps.sh differ
  files       skills/index.json files vs the files on disk, and skills vs folders
  bump        a skill changed since BASE without its index.json counter rising (or the plugin
              version not above BASE); a counter that fell
  tested      a skill changed since BASE with no test or eval case touched, and not named by --eval-run
  upstream    with --upstream DIR: every UPSTREAM.md row against the diff (scripts/upstream-rows.py)
  migration   a migration added or changed since BASE without tests/migration-<version>*.test.ts
BASE defaults to `main`. Other checks (ticket 11 and 28) call this script and read the
`problem:` lines or `--json`.
"""
import argparse, json, re, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path

RELEASED = "0.3.6"  # released baseline (decision 57)


def git(repo, *a):
    r = subprocess.run(["git", "-C", str(repo), *a], capture_output=True, text=True)
    return r.returncode, r.stdout


def ver(v):
    m = re.fullmatch(r"(\d+)\.(\d+)\.(\d+)", str(v))
    return tuple(int(x) for x in m.groups()) if m else None


def show_json(repo, ref, rel):
    c, out = git(repo, "show", f"{ref}:{rel}")
    if c:
        return None
    try:
        return json.loads(out)
    except ValueError:
        return None


def pins(text):
    return sorted(set(re.findall(r"[A-Za-z][\w.-]*==[\w.]+", text)))


def check(repo, base, released, installed, eval_runs, stale_days):
    problems, reports = [], []
    pkg = json.loads((repo / "package.json").read_text())
    market = json.loads((repo / ".claude-plugin/marketplace.json").read_text())
    index = json.loads((repo / "skills/index.json").read_text())
    v = str(pkg.get("version"))

    # version: one source, entries equal it, never lower
    if ver(v) is None:
        problems.append(f"version: package.json version {v!r} is not x.y.z")
    if str(market.get("version")) != v:
        problems.append(f"version: marketplace.json version {market.get('version')} != package.json {v}")
    for p in market.get("plugins", []):
        if p.get("name") == "product-pipeline" and str(p.get("version")) != v:
            problems.append(f"version: marketplace plugin product-pipeline {p.get('version')} != package.json {v}")
    base_pkg = show_json(repo, base, "package.json")
    base_v = str((base_pkg or {}).get("version", ""))
    if base_pkg and ver(v) and ver(base_v) and ver(v) < ver(base_v):
        problems.append(f"version: {v} is lower than {base_v} at {base}")

    # pins duplicated across files
    d = repo / "skills/setup-product-pipeline"
    a, b = pins((d / "mcp-atlassian.json").read_text()), pins((d / "install-deps.sh").read_text())
    if a != b:
        problems.append(f"pins: mcp-atlassian.json {a} differs from install-deps.sh {b}")

    # files vs disk
    skills_dir = repo / "skills"
    named = {s["name"] for s in index["skills"]}
    for s in index["skills"]:
        root = skills_dir / s["name"]
        if not root.is_dir():
            problems.append(f"files: index.json lists {s['name']} but skills/{s['name']} does not exist")
            continue
        disk = sorted(str(f.relative_to(root)) for f in root.rglob("*")
                      if f.is_file() and "__pycache__" not in f.parts and f.suffix != ".pyc")
        listed = sorted(s.get("files", []))
        for f in sorted(set(disk) - set(listed)):
            problems.append(f"files: skills/{s['name']}/{f} is on disk, not in index.json")
        for f in sorted(set(listed) - set(disk)):
            problems.append(f"files: index.json lists skills/{s['name']}/{f}, not on disk")
    for f in sorted(skills_dir.iterdir()):
        if f.is_dir() and f.name not in named:
            problems.append(f"files: skills/{f.name} has no index.json entry")

    # bump per feature: skills changed since BASE
    c, out = git(repo, "diff", "--name-only", base)
    _, st = git(repo, "status", "--porcelain", "--untracked-files=all")
    changed = {x for x in out.split("\n") if x} | {l[3:].split(" -> ")[-1] for l in st.splitlines() if l}
    if c:
        problems.append(f"bump: cannot diff against {base}")
    changed_skills = sorted({m.group(1) for f in changed if (m := re.match(r"skills/([^/]+)/", f)) and (skills_dir / m.group(1)).is_dir()})
    base_idx = {s["name"]: s.get("version") for s in (show_json(repo, base, "skills/index.json") or {}).get("skills", [])}
    cur_idx = {s["name"]: s.get("version") for s in index["skills"]}
    for n, bv in base_idx.items():
        if n in cur_idx and str(cur_idx[n]).isdigit() and str(bv).isdigit() and int(cur_idx[n]) < int(bv):
            problems.append(f"bump: {n} counter fell from {bv} to {cur_idx[n]}")
    for n in changed_skills:
        if n in base_idx and str(cur_idx.get(n)) == str(base_idx[n]):
            problems.append(f"bump: skill {n} changed since {base} but its index.json counter is still {base_idx[n]}")
    if changed_skills and base_pkg and v == base_v:
        problems.append(f"bump: skills changed since {base} but the plugin version is still {v}")

    # changed skill without test or eval
    tests_touched = [f for f in changed if f.startswith("tests/") or re.search(r"(^|/)test_[^/]*\.py$", f)]
    for n in changed_skills:
        own = [f for f in tests_touched if f.startswith(f"skills/{n}/") or n in f]
        if not own and n not in eval_runs:
            problems.append(f"tested: skill {n} changed since {base} with no test or eval case changed and no --eval-run {n}")

    # untested migration (added or changed since BASE)
    for f in sorted(changed):
        m = re.fullmatch(r"migrations/(\d+\.\d+\.\d+)-.*\.sh", f)
        if m and not list((repo / "tests").glob(f"migration-{m.group(1)}*.test.*")):
            problems.append(f"migration: {f} has no tests/migration-{m.group(1)}*.test.ts")
    untested_old = [p.name for p in sorted((repo / "migrations").glob("*.sh"))
                    if not list((repo / "tests").glob(f"migration-{p.name.split('-')[0]}*.test.*"))]
    if untested_old:
        reports.append("migrations without a test (not changed since base): " + ", ".join(untested_old))

    # reports: words per skill, builds, branches
    words = {s["name"]: len((skills_dir / s["name"] / "SKILL.md").read_text().split())
             for s in index["skills"] if (skills_dir / s["name"] / "SKILL.md").exists()}
    reports.append("words per skill (SKILL.md): " + ", ".join(f"{k} {w}" for k, w in sorted(words.items(), key=lambda x: -x[1])))
    reports.append(f"build: this checkout {v}; released baseline {released}; installed {installed or 'not found'}")
    _, merged = git(repo, "branch", "--merged", base, "--format=%(refname:short)")
    merged = [b for b in merged.split() if b != base]
    _, refs = git(repo, "for-each-ref", "refs/heads", "--format=%(refname:short) %(committerdate:unix)")
    now = datetime.now(timezone.utc).timestamp()
    stale = [r.split()[0] for r in refs.splitlines() if r.split()[0] not in merged and r.split()[0] != base
             and now - int(r.split()[1]) > stale_days * 86400]
    reports.append(f"branches merged into {base}: " + (", ".join(merged) or "none"))
    reports.append(f"branches stale (> {stale_days} days, not merged): " + (", ".join(stale) or "none"))
    return problems, reports, words


def installed_version(explicit):
    cands = [Path(explicit)] if explicit else sorted(Path.home().glob(".claude/plugins/cache/*/product-pipeline/*/package.json"))
    best = None
    for c in cands:
        try:
            x = str(json.loads(c.read_text()).get("version"))
        except (OSError, ValueError):
            continue
        if ver(x) and (best is None or ver(x) > ver(best)):
            best = x
    return best


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="main")
    ap.add_argument("--repo", default=str(Path(__file__).resolve().parent.parent))
    ap.add_argument("--released", default=RELEASED)
    ap.add_argument("--installed", help="package.json of the installed build (default: newest in the Claude plugin cache)")
    ap.add_argument("--eval-run", nargs="*", default=[], help="skills whose evals ran this release")
    ap.add_argument("--stale-days", type=int, default=60)
    ap.add_argument("--upstream", help="clone of upstream at the synced commit: also run scripts/upstream-rows.py (every UPSTREAM.md row against the diff)")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    problems, reports, words = check(Path(a.repo), a.base, a.released, installed_version(a.installed),
                                     set(a.eval_run), a.stale_days)
    if a.upstream:
        r = subprocess.run([sys.executable, str(Path(__file__).resolve().parent / "upstream-rows.py"), "--upstream", a.upstream, "--repo", a.repo],
                           capture_output=True, text=True)
        problems += [l[len("problem: "):] for l in r.stdout.splitlines() if l.startswith("problem: ")]
        if r.returncode == 2:
            problems.append("upstream-rows: " + (r.stderr.strip() or "cannot run"))
    if a.json:
        print(json.dumps({"problems": problems, "reports": reports, "words": words}, indent=2))
    else:
        for p in problems:
            print("problem:", p)
        for r in reports:
            print("report:", r)
        print("release-check: " + ("ok" if not problems else f"{len(problems)} problem(s)"))
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
