#!/usr/bin/env python3
"""Tests of status.py. Self-contained: every fixture is built from scratch in a temp dir.

  python3 test_status.py        one line per check; exit code 1 when a check fails
"""
import datetime
import importlib.util
import json
import time
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True  # loading status.py as a module leaves no __pycache__ in the skill
HERE = Path(__file__).resolve().parent
SCRIPT = HERE / "status.py"
PROFILE_DOC = HERE.parent.parent / "pipeline-rules" / "PROFILE.md"
SPEC_AT = "2026-12-09 10:00"   # the Generated string of the F-12 spec in the base fixture
fails, count = [], 0


# ---------- helpers ----------

def check(name, cond, shown=""):
    global count
    count += 1
    print(("PASS " if cond else "FAIL ") + name)
    if not cond:
        fails.append(name)
        if shown != "":
            print("     " + str(shown).replace("\n", "\n     "))


def ts(text):
    return datetime.datetime.strptime(text, "%Y-%m-%d %H:%M").timestamp()


def touch(path, when):
    os.utime(path, (ts(when), ts(when)))


def future_stamp(minutes=10):
    """A minute-precision stamp ahead of the real run moment (never a fixed date)."""
    return (datetime.datetime.now() + datetime.timedelta(minutes=minutes)).strftime("%Y-%m-%d %H:%M")


def today_stamp(hhmm="00:00"):
    return f"{datetime.date.today().isoformat()} {hhmm}"


def put(path, text, when="2026-12-09 09:00"):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    touch(path, when)
    return path


def sub(path, old, new):
    """Regex replace of the first match; the file time is kept."""
    text, keep = path.read_text(encoding="utf-8"), path.stat().st_mtime
    assert re.search(old, text, re.M), (path.name, old)
    path.write_text(re.sub(old, new, text, count=1, flags=re.M), encoding="utf-8")
    os.utime(path, (keep, keep))


def run(root, *args, code=0):
    r = subprocess.run([sys.executable, str(SCRIPT), *args, "--root", str(root)], capture_output=True, text=True)
    assert r.returncode == code, (r.returncode, r.stderr)
    return r.stdout


def feat(root, fid="F-12"):
    return json.loads(run(root, fid, "--json"))["features"][0]


def lines(out, word):
    return [l for l in out.splitlines() if word in l]


def items(f, bucket, word):
    return [i for i in f[bucket] if word in i["text"]]


def has(f, bucket, word, command="any"):
    """An item of that bucket holding the word; with `command`, carrying exactly that command (None = none)."""
    found = items(f, bucket, word)
    return bool(found) and (command == "any" or found[0]["command"] == command)


def nowhere(f, word):
    return not any(items(f, b, word) for b in ("act", "optional", "waiting", "leftover", "unknown")) \
        and not [x for x in f["facts"] if word in x]


def fact(f, word):
    return [x for x in f["facts"] if word in x]


# ---------- fixtures ----------

PROFILE = """downstream: [delivery, approval, released]

tracking-from: review
build-state: delivery
truth-handover: released

target-types:
  customer:     { route: tagged-backlog }
  product-part: { route: tagged-backlog, values: [billing, checkout] }
  feature:      { route: existing-feature }

issue-tracker: local
publish: { spec-issue: off, wiki: off }
tech-documentation: { use: off, kept-current-by: spec }
write-code: off
"""

MAP_12 = """# F-12 Partial periods charged per day

State: review
Targets: product-part: billing
Ideas: [0001](../../../ideas/closed/0001-per-day.md)
Depends on: F-7

## Destination

### Problem

Half-month steps.

### Proposed solution

Charged per day.

## Rounds

| Round | Kind | State stamp | Opened | Status |
|---|---|---|---|---|
| step-1 | step | specification | 2026-12-01 | resolved |
| request-1 | request | specification | 2026-12-04 | resolved |
| change-1 | change | review | 2026-12-08 | resolved |
| change-2 | change | review | 2026-12-10 | open |
| check-1 | check | review | 2026-12-10 | open |

## Decisions so far

- [01 What counts](tickets/closed/01-what-counts.md): start, end, plan change (D-1)

## Not yet specified

<!-- in-scope fog -->

- How a partial period is shown in the overview

## Out of scope

See [out-of-scope.md](out-of-scope.md).
"""

# number, slug, title, type, origin, round, blocked by, status, decision ids of the Answer
TICKETS_12 = [
    ("01", "what-counts", "What counts", "grilling", "pm", "step-1 · state: specification", "", "resolved", ["D-1"]),
    ("02", "how-others-round", "How others round", "research", "pm", "step-1 · state: specification", "", "resolved", []),
    ("03", "rounding-rule", "Rounding rule", "grilling", "pm", "step-1 · state: specification", "02", "resolved", ["D-2", "D-3"]),
    ("04", "plan-change", "Plan change", "grilling", "pm", "request-1 · state: specification", "", "resolved", ["D-4"]),
    ("05", "daily-rate", "Daily rate", "grilling", "review", "change-1 · state: review", "", "resolved", ["D-5"]),
    ("06", "month-length", "Month length", "grilling", "review", "change-1 · state: review", "", "resolved", ["D-6"]),
    ("07", "invoice-wording", "Invoice wording", "grilling", "review", "change-2 · state: review", "", "open", []),
    ("08", "revenue-overview", "Revenue overview", "grilling", "check", "check-1 · state: review", "07", "open", []),
]

REASONS_12 = """# Reasons — F-12

## D-1 A period is partial on start, end or plan change — active
source: tickets/closed/01-what-counts.md · 2026-12-01 · topics: billing
- Reason: the three events

## D-2 Charged per day on a 30-day basis — superseded by D-6
source: tickets/closed/03-rounding-rule.md · 2026-12-02 · topics: billing
- Reason: simplest

## D-3 Amounts are rounded to cents — active · core
source: tickets/closed/03-rounding-rule.md · 2026-12-02 · topics: billing, rounding
- Reason: a member can recalculate

## D-4 Each plan is charged for its own days — active
source: tickets/closed/04-plan-change.md · 2026-12-03 · topics: billing
- Reason: pays for what was available

## D-5 The invoice line shows days × daily rate — active
source: tickets/closed/05-daily-rate.md · 2026-12-04 · topics: billing
- Reason: can be checked

## D-6 The daily rate uses the actual days of the period — active
source: tickets/closed/06-month-length.md · 2026-12-08 · supersedes D-2 · topics: billing
- Reason: calendar
"""

CHANGELOG_12 = """# Changelog — F-12

## 2026-12-08 — change-1 · state: review

- The daily rate uses the actual days — [D-6](reasons.md)

## 2026-12-04 — request-1 · state: specification

Requested by: Dana

- The invoice line shows days × daily rate — [D-5](reasons.md)
"""


def ticket(number, title, kind, origin, round_, blocked, status, ids, resolved="2026-12-08 15:00", context="",
           superseded_by="", supersedes=""):
    head = [f"# {number} {title}", "", f"Type: {kind}", f"Origin: {origin}", f"Round: {round_}", "Driver: HITL",
            f"Blocked by: {blocked}", f"Status: {status}"]
    if status in ("resolved", "out-of-scope") and resolved:
        head.append(f"Resolved: {resolved}")
    if superseded_by:
        head.append(f"Superseded by: {superseded_by}")
    if supersedes:
        head.append(f"Supersedes: {supersedes}")
    body = ["", "## Question", "", "What holds?", "", "## Context", "", context, ""]
    if status == "resolved":
        body += ["## Answer", ""]
        for i in ids:
            body += [f"### Decision {i} ({i})", "", "As decided.", ""]
        if not ids:
            body += ["### Facts", "", "- a fact — stated by Dana, 2026-12-01", ""]
    return "\n".join(head + body)


def ticket_band(status):
    """Band a decision ticket sits in, from its Status: (open/claimed -> open; resolved/out-of-scope -> closed)."""
    return "closed" if status in ("resolved", "out-of-scope") else "open"


def idea(number, title, status, targets="", related="", demand=(), extra=""):
    rows = "".join(f"| {d} | {w} | call |\n" for d, w in demand)
    return (f"# {number} {title}\n\nStatus: {status}\nCategory: enhancement\nScope: {'specific' if targets else 'general'}\n"
            f"Targets: {targets}\nPicked up by:\nRelated to: {related}\n\n## Demand\n\n| Date | Who | Source |\n|---|---|---|\n{rows}{extra}")


def spec_text(fid, title, stamp=SPEC_AT, frozen=None, light=False):
    if frozen:
        head = f"True as of {frozen}; the code is the source of truth since.\nGenerated {stamp}."
    else:
        head = f"Generated {stamp} from the records. Do not edit; a change is a decision ticket."
    if light:
        head += "\nLight spec: the build shows screens and click paths."
    return f"# {fid} {title}\n\n{head}\n\n## Goal\n\n### Problem\n\nx\n\n## Behaviour rules\n\n- a rule (D-1)\n"


def interaction_text(fid, stamp=SPEC_AT, frozen=None, page=None):
    if frozen:
        head = f"True as of {frozen}; the code is the source of truth since.\nGenerated {stamp}."
    else:
        head = f"Generated {stamp} from the records. Do not edit; a change is a decision ticket."
    return (f"# {fid} Partial periods: interaction{', ' + page if page else ''}\n\n{head}\n\n"
            f"Behaviour rules: [{fid}-spec.md]({fid}-spec.md). This file shows how a user meets them.\n\n## Navigation\n\n- From the list (D-7)\n")


def user_doc(audience, as_of=SPEC_AT, status="draft", placeholders=0, closing_only=0):
    text = f"# Charge partial periods\n\nAudience: {audience}\nLanguage: en\n"
    if as_of:
        text += f"Spec as of: {as_of}\n"
    text += f"Status: {status}\n\n## Tasks\n\n### Change a plan\n<!-- from: D-4 -->\n\n1. Open the plan\n"
    kinds = ["[SCREENSHOT: the dialog]", "[LABEL: the button]", "[PATH: where plans are]", "[TO COMPLETE: a contact]"]
    text += "".join(f"{kinds[n % 4]}\n" for n in range(placeholders))
    if placeholders or closing_only:
        text += "\n## To complete before publishing\n\n" + "".join("- [ ] SCREENSHOT: the dialog [SCREENSHOT: the dialog]\n"
                                                                    for _ in range(placeholders + closing_only))
    return text


ROOTS = []


def fresh():
    """A repo with F-7 (frozen) and F-12 (in review; spec generated SPEC_AT; everything current and older)."""
    root = Path(tempfile.mkdtemp(prefix="status-test-"))
    ROOTS.append(root)
    put(root / "pipeline.yaml", PROFILE)
    f = root / "features" / "open" / "F-12"
    put(f / "map.md", MAP_12)
    for number, slug, title, kind, origin, round_, blocked, status, ids in TICKETS_12:
        extra = {"superseded_by": "D-2 → D-6"} if number == "03" else {"supersedes": "D-2"} if number == "06" else {}
        put(f / "tickets" / ticket_band(status) / f"{number}-{slug}.md", ticket(number, title, kind, origin, round_, blocked, status, ids, **extra))
    put(f / "reasons.md", REASONS_12)
    put(f / "CHANGELOG.md", CHANGELOG_12)
    put(f / "F-12-spec.md", spec_text("F-12", "Partial periods charged per day"))
    for kind in ("cross-effects", "quality"):
        put(f / "material" / f"check-{kind}-1.md", f"# Check {kind} 1 — F-12\n\nDate: 2026-12-09\nSpec as of: {SPEC_AT}\n\n## Findings\n")
    put(f / "material" / "review-ines.md", "# Review — Ines\n\n## 2026-12-10\n")
    put(f / "tests" / "test-plan.md", f"# Test plan — F-12\n\nSpec as of: {SPEC_AT}\n\n## 1 Area\n\n### T1.1 A case\n\n- Expected: 15 days\n\n"
                                      "## Unclear in the spec\n\n- T4.1: how is the range written in other languages?\n")
    g = root / "features" / "closed" / "F-7"
    old = "2026-10-01 09:00"
    put(g / "map.md", "# F-7 Invoice PDF\n\nState: released\nFrozen: 2026-10-02\nTargets: product-part: billing\n\n"
                      "## Rounds\n\n| Round | Kind | State stamp | Opened | Status |\n|---|---|---|---|---|\n"
                      "| step-1 | step | specification | 2026-09-01 | resolved |\n", old)
    put(g / "tickets/closed/01-what-a-pdf-contains.md",
        ticket("01", "What a PDF contains", "grilling", "pm", "step-1 · state: specification", "", "resolved", ["D-1"], "2026-09-02 10:00"), old)
    put(g / "reasons.md", "# Reasons — F-7\n\n## D-1 The PDF holds the lines — active\nsource: tickets/closed/01-what-a-pdf-contains.md · 2026-09-02 · topics: billing\n- Reason: x\n", old)
    put(g / "F-7-spec.md", spec_text("F-7", "Invoice PDF", "2026-10-02 09:00", frozen="2026-10-02"), old)
    put(root / "ideas" / "open" / "0004-pause.md", idea("0004", "Pause a subscription", "ready",
        demand=[("2026-12-01", "Acme"), ("2026-12-02", "Bolt"), ("2026-12-08", "Core")]))
    put(root / "ideas" / "open" / "0005-footer.md", idea("0005", "Custom invoice footer", "ready", targets="customer: Harbor Gym",
        demand=[("2026-11-28", "Harbor Gym")]))
    return root, f


def freeze(f, date="2026-12-10", stamp="2026-12-10 12:00"):
    """Bring F-12 over the handover with nothing open: rounds resolved, tickets settled, frozen spec header.

    `State: released` derives the closed band, so the folder moves to features/closed/<ID>/;
    returns the new folder path."""
    sub(f / "map.md", r"^State: review", f"State: released\nFrozen: {date}")
    for row in ("change-2", "check-1"):
        sub(f / "map.md", rf"^(\| {row} \|.*)\| open \|", r"\1| resolved |")
    for name in ("07-invoice-wording.md", "08-revenue-overview.md"):
        sub(f / "tickets/open" / name, r"^Status: open", "Status: out-of-scope\nResolved: 2026-12-10 09:00")
        (f / "tickets/open" / name).rename(f / "tickets/closed" / name)
    closed = f.parent.parent / "closed" / f.name
    closed.parent.mkdir(parents=True, exist_ok=True)
    f.rename(closed)
    put(closed / "F-12-spec.md", spec_text("F-12", "Partial periods charged per day", stamp, frozen=date))
    put(closed / "CHANGELOG.md", CHANGELOG_12 + "\n## 2026-12-10 — change-2 · state: review\n\n- x\n\n## 2026-12-10 — check-1 · state: review\n\n- x\n")
    return closed


def load_module():
    spec = importlib.util.spec_from_file_location("status_under_test", SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# ---------- existing behaviour ----------

def test_base():
    root, f = fresh()
    out = run(root, "status")
    check("base: spec stamp from the Generated line", f"spec: generated {SPEC_AT}" in out, out)
    check("base: frozen spec, Generated line under True as of", "spec: generated 2026-10-02 09:00 · true as of 2026-10-02" in out, out)
    check("base: records with the equal string are current (checks, plan)", "has no check" not in out and "test plan is not current" not in out, out)
    check("base: Not yet specified shown, comment dropped",
          bool(lines(out, "1 item(s) under Not yet specified on the map: How a partial period is shown in the overview → /wayfinder F-12")), out)
    check("base: unclear test cases shown", bool(lines(out, "1 test case(s) unclear in the spec: T4.1: how is the range written in other languages? → /spec-test plan F-12")), out)
    check("base: frontier to grill, blocked ticket waits",
          bool(lines(out, "1 decision ticket(s) on the frontier to grill: 07 Invoice wording → /grill-with-docs F-12"))
          and bool(lines(out, "decision ticket 08 Revenue overview is blocked by 07")), out)
    check("base: open review remark as fact, no line reports a round (legacy Rounds table ignored)",
          bool(lines(out, "1 open review remark(s): 07 Invoice wording")) and "round" not in "\n".join(l for l in out.splitlines() if "remove-round-entity" not in l).lower().replace("rounding", ""), out)
    check("base: frozen feature has no test run as leftover, no command",
          bool(lines(out.split("\nF-12 ")[0].split("Left over")[-1], "- no test run")) and "→ /spec-test run F-7" not in out, out)
    check("base: ticket counts on the meta line", "decision tickets: 2 open (1 blocked), 0 claimed, 6 resolved, 0 out of scope" in out, out)
    check("base: summary line without new flags", bool(lines(out, "F-12 Partial periods charged per day — state: review (changelog entries are written)")), out)
    check("base: unknown feature id exits 2", run(root, "F-99", code=2) == "")
    check("base: features sorted by numeric id across bands (closed F-7 before open F-12)",
          [x["id"] for x in json.loads(run(root, "status", "--json"))["features"]] == ["F-7", "F-12"], out)


def test_tickets_banded():
    root, f = fresh()
    put(f / "tickets/99-flat.md", ticket("99", "Flat", "grilling", "pm", "change-1 · state: review", "", "resolved", ["D-99"]))
    mod = load_module()
    tickets = mod.read_tickets(f, mod.Times(root))
    by_number = {t["number"]: t for t in tickets}
    check("tickets banded: both bands read, flat tickets/ file invisible",
          [t["number"] for t in tickets] == ["01", "02", "03", "04", "05", "06", "07", "08"] and "99" not in by_number,
          [t["file"] for t in tickets])
    check("tickets banded: file fields carry the band",
          (by_number.get("01") or {}).get("file") == "tickets/closed/01-what-counts.md"
          and (by_number.get("07") or {}).get("file") == "tickets/open/07-invoice-wording.md"
          and (by_number.get("01") or {}).get("band") == "closed" and (by_number.get("07") or {}).get("band") == "open",
          {n: t["file"] for n, t in by_number.items()})
    sub(f / "tickets/open/07-invoice-wording.md", r"^Status: open", "Status: claimed")
    claimed = {t["number"]: t for t in mod.read_tickets(f, mod.Times(root))}
    t07 = claimed.get("07") or {}
    check("tickets banded: claimed stays read from open/",
          t07.get("status") == "claimed" and t07.get("file") == "tickets/open/07-invoice-wording.md", t07)


def test_spec_time():
    root, f = fresh()
    spec, t06, plan = f / "F-12-spec.md", f / "tickets/closed/06-month-length.md", f / "tests/test-plan.md"
    touch(spec, "2026-12-10 08:00")
    out = run(root, "F-12")
    check("time: a later spec file time changes nothing", f"spec: generated {SPEC_AT}" in out and "does not hold" not in out and "not current" not in out, out)
    sub(plan, r"^Spec as of:.*$", "Spec as of: 2026-12-09")
    sub(f / "material/check-cross-effects-1.md", r"^Spec as of:.*$", "Spec as of: 2026-12-09 09:59")
    out = run(root, "F-12")
    check("time: plan with a same-day but different string is not current",
          bool(lines(out, f"test plan is not current: written on the spec of 2026-12-09; the spec is generated {SPEC_AT} → /spec-test plan F-12")), out)
    check("time: check record with another string is due", bool(lines(out, "cross-effects (last on the spec of 2026-12-09 09:59)")), out)

    # --- the Resolved: line decides, whatever the file says
    root, f = fresh()
    spec, t06, plan = f / "F-12-spec.md", f / "tickets/closed/06-month-length.md", f / "tests/test-plan.md"
    sub(t06, r"^Resolved:.*$", "Resolved: 2026-12-09 10:30")
    out = run(root, "F-12")
    check("Resolved: after the Generated minute → /to-spec, although the file is older",
          bool(lines(out, f"spec (generated {SPEC_AT}) does not hold 1 decision ticket(s) settled since: 06 (resolved, changed 2026-12-09 10:30) → /to-spec F-12")), out)
    check("Resolved: a stale spec is not also asked for a check", "has no check on this version" not in out, out)
    sub(t06, r"^Resolved:.*$", f"Resolved: {SPEC_AT}")
    touch(t06, "2026-12-10 18:00")
    check("Resolved: in the Generated minute with a much later file time → not stale", "does not hold" not in run(root, "F-12"))
    sub(t06, r"^Resolved:.*$", "Resolved: 2026-12-09")
    check("Resolved: a date alone counts as the end of that day → stale",
          bool(lines(run(root, "F-12"), "06 (resolved, changed 2026-12-09 23:59) → /to-spec F-12")))
    sub(t06, r"^Resolved:.*$", "Resolved: 2026-12-08 15:00")
    # date-only spec
    sub(spec, rf"^Generated {SPEC_AT}", "Generated 2026-12-09")
    sub(plan, r"^Spec as of:.*$", "Spec as of: 2026-12-09")
    sub(t06, r"^Resolved:.*$", "Resolved: 2026-12-09 23:00")
    out = run(root, "F-12")
    check("Resolved: spec dated to the day only, ticket of that day → not derivable, not stale",
          "spec: generated 2026-12-09 ·" in out and "does not hold" not in out
          and bool(lines(out.split("Not derivable")[-1], "dated to the day only (2026-12-09)")), out)
    check("time: date-only spec, plan `Spec as of: 2026-12-09` is current", "test plan is not current" not in out, out)
    sub(t06, r"^Resolved:.*$", "Resolved: 2026-12-10 00:10")
    check("Resolved: spec dated to the day only, ticket of a later day → stale", bool(lines(run(root, "F-12"), "06 (resolved, changed 2026-12-10) → /to-spec")))
    # no Generated line: the spec's file time stands in
    sub(spec, r"^Generated 2026-12-09.*\n", "")
    touch(spec, "2026-12-09 10:00")
    sub(t06, r"^Resolved:.*$", "Resolved: 2026-12-09 10:01")
    touch(t06, "2026-12-01 08:00")
    out = run(root, "F-12")
    check("time: no Generated line → file time, said so; Resolved: after it → stale",
          "spec: 2026-12-09, file time: no Generated line" in out and bool(lines(out, "06 (resolved, changed 2026-12-09 10:01)")), out)
    sub(t06, r"^Resolved:.*$", "Resolved: 2026-12-09 09:59")
    touch(t06, "2026-12-11 08:00")
    check("time: no Generated line, Resolved: before the spec's file time → not stale", "does not hold" not in run(root, "F-12"))

    # --- a decision ticket without a Resolved: line: its file time
    root, f = fresh()
    spec, t06 = f / "F-12-spec.md", f / "tickets/closed/06-month-length.md"
    sub(t06, r"^Resolved:.*\n", "")
    check("no Resolved: line, file older than the spec → not stale", "does not hold" not in run(root, "F-12"))
    touch(t06, "2026-12-09 10:30")
    check("no Resolved: line, file time after the Generated minute → /to-spec",
          bool(lines(run(root, "F-12"), "settled since: 06 (resolved, changed 2026-12-09 10:30) → /to-spec F-12")))
    touch(t06, "2026-12-09 10:00")
    check("no Resolved: line, file changed in the Generated minute → not stale", "does not hold" not in run(root, "F-12"))
    sub(spec, rf"^Generated {SPEC_AT}", "Generated 2026-12-09")
    touch(spec, "2026-12-09 10:00")
    touch(t06, "2026-12-09 23:00")
    check("no Resolved: line, date-only spec, same day after the spec file → not derivable",
          bool(lines(run(root, "F-12").split("Not derivable")[-1], "dated to the day only (2026-12-09)")))


def test_out_of_scope_no_round_lines():
    root, f = fresh()
    sub(f / "tickets/open/08-revenue-overview.md", r"^Status: open", "Status: out-of-scope\nResolved: 2026-12-10 11:00")
    (f / "tickets/open/08-revenue-overview.md").rename(f / "tickets/closed/08-revenue-overview.md")
    out = run(root, "F-12")
    check("out-of-scope ticket settled after the spec → /to-spec", bool(lines(out, "08 (out-of-scope, changed 2026-12-10 11:00) → /to-spec F-12")), out)
    check("no round line when the legacy Rounds row is open and all its decision tickets are settled",
          "round check-1" not in out and "needs `resolved`" not in out and not items(feat(root), "act", "round"), out)


def test_no_changelog_check():
    root, f = fresh()
    sub(f / "tickets/open/07-invoice-wording.md", r"^Status: open", "Status: resolved\nResolved: 2026-12-09 09:00")
    (f / "tickets/open/07-invoice-wording.md").rename(f / "tickets/closed/07-invoice-wording.md")
    (f / "CHANGELOG.md").write_text("# Changelog — F-12\n")
    f12, out = feat(root), run(root, "F-12")
    check("no changelog line, however the entries stand", "changelog entry" not in out and "changelog the rules" not in out
          and "changelog_missing" not in f12, out)


def test_frozen():
    root, f = fresh()
    sub(f / "map.md", r"^State: review", "State: released\nFrozen: 2026-12-10")
    (root / "features" / "closed").mkdir(parents=True, exist_ok=True)
    f.rename(root / "features" / "closed" / "F-12")
    f = root / "features" / "closed" / "F-12"
    put(f / "implementation-ticket/open/01-a.md", "# 01: A\n\nBlocked by: none\nStatus: open\nSpec rules: D-1, D-3\n")
    put(f / "implementation-ticket/closed/02-b.md", "# 02: B\n\nBlocked by: 01\nStatus: done\nSpec rules: D-4\n")
    sub(f / "tests/test-plan.md", r"^Spec as of:.*$", "Spec as of: 2026-12-08 10:00")
    out = run(root, "F-12")
    left = out.split("Left over")[-1]
    check("frozen: spec without `True as of` → /to-spec",
          bool(lines(out, "spec lacks the frozen header (`True as of 2026-12-10; …`) although the map says Frozen → /to-spec F-12")), out)
    check("frozen leftovers: open implementation tickets, no test run, plan not current, unclear cases; none with a command",
          "1 of 2 implementation tickets open: 01-a" in left and "no test run" in left and "test plan is not current" in left
          and "unclear in the spec" in left and "→" not in left.split("Ideas pointing")[0].split("Not derivable")[0], out)
    check("frozen leftovers: Not yet specified; open legacy rounds ignored", "round change-2" not in left and "Not yet specified" in left, out)
    l = lines(left, "that no implementation ticket names under `Spec rules:`")
    check("frozen leftovers: active decisions no implementation ticket names (D-5, D-6; not D-1, D-3, D-4, superseded D-2)",
          bool(l) and l[0].endswith("`Spec rules:`: D-5, D-6"), out)
    check("frozen: wording says no ticket is filed here", bool(lines(out, "frozen on 2026-12-10: the code is the source of truth; no ticket is filed here")), out)
    check("frozen: open decision tickets are listed as not derivable", bool(lines(out, "2 decision ticket(s) still open on a frozen feature")), out)
    check("frozen: a later wish is a new idea", bool(lines(out, "a later wish for this feature is a new idea linked to it → /triage")), out)
    sub(f / "F-12-spec.md", rf"^Generated {SPEC_AT}.*$", "True as of 2026-12-10; the code is the source of truth since.\nGenerated 2026-12-10 12:00.")
    sub(f / "tests/test-plan.md", r"^Spec as of:.*$", "Spec as of: 2026-12-10 12:00")
    put(f / "tests/test-run-1.md", "# Test run 1 — F-12\n\nDate: 2026-12-10\nSpec as of: 2026-12-10 12:00\n")
    (f / "implementation-ticket/open/01-a.md").rename(f / "implementation-ticket/closed/01-a.md")
    sub(f / "implementation-ticket/closed/01-a.md", r"^Status: open", "Status: done")
    out = run(root, "F-12")
    check("frozen: repaired header, run, plan and tickets are no longer listed",
          "lacks the frozen header" not in out and "no test run" not in out and "not current" not in out and "implementation tickets open" not in out
          and "spec: generated 2026-12-10 12:00 · true as of 2026-12-10" in out, out)
    # legacy round data and a missing changelog entry on a frozen feature: ignored
    root, f = fresh()
    f = freeze(f)
    put(f / "CHANGELOG.md", CHANGELOG_12)
    f12 = feat(root)
    check("frozen with round data: nothing about rounds or changelog entries",
          nowhere(f12, "round") and nowhere(f12, "changelog entry") and nowhere(f12, "changelog the rules"), f12)


def test_ideas():
    root, f = fresh()
    put(root / "ideas/open/0010-wish.md", idea("0010", "Wish for the invoice", "needs-triage", targets="feature: F-7", demand=[("2026-12-10", "PM")]))
    put(root / "ideas/open/0011-deferred.md", idea("0011", "Deferred thing", "ready", related="F-12",
                                             demand=[("2026-12-01", "F-12"), ("2026-12-02", "F-7"), ("2026-12-03", "Acme")]))
    put(root / "ideas/closed/0012-closed.md", "# 0012 Closed thing\n\nStatus: wontfix\nRelated to: F-12\n")
    put(root / "ideas/open/0013-waiting.md", idea("0013", "Waiting for an answer", "needs-info", demand=[("2026-01-02", "Acme")],
                                            extra="\n## Triage notes\n\n- asked Acme; follow-up 2026-01-10\n"))
    put(root / "ideas/0099-flat.md", idea("0099", "Flat file", "needs-triage", demand=[("2026-12-10", "PM")]))
    put(f / "implementation-ticket/open/01-a.md", "# 01: A\n\nBlocked by: none\nStatus: claimed\nSpec rules: D-1\n")
    out = run(root, "status")
    f7, f12 = out.split("\nF-12 ")[0], out.split("\nF-12 ")[1].split("\nIdeas —")[0]
    check("ideas: target `feature: F-7` shows under F-7", "Ideas pointing at this feature\n  - 0010 Wish for the invoice (needs-triage; target feature) → /triage" in f7, out)
    check("ideas: `Related to: F-12` shows under F-12; a closed idea does not", "- 0011 Deferred thing (ready; Related to)" in f12 and "0012" not in f12, out)
    check("ideas: needs-triage by number and title", "\n  - 0010 Wish for the invoice · feature: F-7\n" in out.split("To triage → /triage")[-1], out)
    check("ideas: follow-up date reached", "Follow-up date reached → /triage\n  - 0013 Waiting for an answer (follow-up 2026-01-10)" in out, out)
    l = lines(f12, "that no implementation ticket names under `Spec rules:`")
    check("implementation tickets: uncovered active decisions → /to-tickets", bool(l) and l[0].endswith("`Spec rules:`: D-3, D-4, D-5, D-6 → /to-tickets F-12"), out)
    check("implementation tickets: open ones as a fact", bool(lines(f12, "1 of 1 implementation tickets open: 01-a")), out)
    check("ideas: feature-id rows of Demand count as demand, not as reporters", bool(lines(out, "0011 Deferred thing — demand 3, 1 reporter(s) (+ F-12, F-7)")), out)
    check("ideas: backlog ranked by demand", out.index("0011 Deferred thing — demand 3") < out.index("0005 Custom invoice footer — demand 1")
          and bool(lines(out, "1. 0004 Pause a subscription — demand 3, 3 reporter(s), newest 2026-12-08")), out)
    mod = load_module()
    by_number = {i["number"]: i["file"] for i in mod.read_ideas(root, mod.load_profile(root))}
    check("ideas: read from both bands, file field carries the band",
          by_number.get("0004") == "ideas/open/0004-pause.md" and by_number.get("0012") == "ideas/closed/0012-closed.md", by_number)
    check("ideas: a flat idea file is invisible to the banded reader", "0099" not in by_number, by_number)
    put(root / "pipeline.yaml", PROFILE + "\nid-pattern: PROJ-{n}\n")
    check("ideas: id-pattern from the profile is used", bool(lines(run(root, "status"), "0011 Deferred thing — demand 3, 3 reporter(s),")))
    root, f = fresh()
    check("implementation tickets: none yet → no uncovered-decisions line", "no implementation ticket names" not in run(root, "F-12"))
    sub(f / "reasons.md", r"topics: billing\n- Reason: calendar", "topics: billing, known-gap\n- Reason: calendar")
    put(f / "implementation-ticket/open/01-a.md", "# 01: A\n\nStatus: open\nSpec rules: D-1, D-3, D-4, D-5\n")
    check("implementation tickets: a known gap needs no implementation ticket", "no implementation ticket names" not in run(root, "F-12"))


def test_profile():
    mod = load_module()
    block = re.search(r"## Default profile\s+```yaml\n(.*?)```", PROFILE_DOC.read_text(encoding="utf-8"), re.S).group(1)
    doc = mod.parse_yaml(block)
    extra = {k: v for k, v in mod.DEFAULTS.items() if k not in doc}
    check("profile: DEFAULTS equal the default block of PROFILE.md (+ the two Keys-table defaults)",
          all(mod.DEFAULTS.get(k) == v for k, v in doc.items()) and extra == {"feature-word": "feature", "id-pattern": "F-{n}"},
          {k: (v, mod.DEFAULTS.get(k)) for k, v in doc.items() if mod.DEFAULTS.get(k) != v} or extra)
    check("profile: the default block holds `git: { commits: by-hand }` and the two user-docs audiences",
          doc.get("git") == {"commits": "by-hand"} and mod.DEFAULTS["git"] == {"commits": "by-hand"}
          and list(doc.get("user-docs", {}).get("audiences", {})) == ["end-user", "internal"]
          and mod.DEFAULTS["user-docs"]["audiences"]["internal"] == {"language": "en", "internal-notes": "on"}, doc)
    root, f = fresh()
    os.remove(root / "pipeline.yaml")
    check("profile: runs without pipeline.yaml on the defaults", "no pipeline.yaml: defaults used" in run(root, "status"))
    check("profile: absent user-docs key → end-user and internal", mod.load_profile(root)["_audiences"] == ["end-user", "internal"])
    put(root / "pipeline.yaml", PROFILE + "\nuser-docs:\n  audiences:\n    admin: { language: de }\n    internal: { internal-notes: on }\n")
    check("profile: audiences named in the profile replace the built-in two, in their order", mod.load_profile(root)["_audiences"] == ["admin", "internal"])
    put(root / "pipeline.yaml", PROFILE + "\nuser-docs:\n  audiences:\n")
    check("profile: user-docs key that names no audience → the built-in two", mod.load_profile(root)["_audiences"] == ["end-user", "internal"])
    put(root / "pipeline.yaml", PROFILE.replace("build-state: delivery", "build-state: shipping"))
    check("profile: a marker naming an unknown state is said", "profile error: build-state names 'shipping', which is not a state" in run(root, "status"))


def test_json_and_target():
    root, f = fresh()
    j = json.loads(run(root, "status", "--json"))
    f12 = [x for x in j["features"] if x["id"] == "F-12"][0]
    check("--json: spec stamp, plan currency, checks as strings, ideas",
          f12["spec"] == SPEC_AT and f12["spec_source"] == "header" and f12["test_plan"]["current"] is True
          and f12["checks"]["cross-effects"] == SPEC_AT and "needs_triage" in j["ideas"], f12)
    check("--json: the new keys are there on a feature that uses none of them",
          f12["spec_weight"] == "full" and f12["interaction_spec"]["required"] is False and "catch_up" not in f12 and f12["user_docs"] == [], f12)
    check("--json: one feature", [x["id"] for x in json.loads(run(root, "F-7", "--json"))["features"]] == ["F-7"])
    out = run(root, "status", "--target", "customer: Harbor Gym")
    check("--target cuts features and ideas", "Features (0, target customer: Harbor Gym)" in out and "0005" in out and "0004" not in out, out)
    check("--target keeps matching features", "Features (2, target product-part: billing)" in run(root, "status", "--target", "product-part: billing"))


def test_git():
    if not shutil.which("git"):
        print("SKIP git: commit times (git not found)")
        return
    root, f = fresh()
    t06 = f / "tickets/closed/06-month-length.md"
    sub(t06, r"^Resolved:.*\n", "")
    env = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@t.invalid", GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@t.invalid",
               GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_SYSTEM=os.devnull)

    def git(*args, date=None):
        e = dict(env)
        if date:
            e["GIT_COMMITTER_DATE"] = e["GIT_AUTHOR_DATE"] = date
        subprocess.run(["git", "-C", str(root), *args], check=True, capture_output=True, env=e)

    git("init", "-q")
    git("add", "-A")
    git("commit", "-qm", "all", date="2026-12-09T11:00:00")
    out = run(root, "F-12")
    check("git: spec and ticket in one commit after the Generated minute → not stale", "does not hold" not in out, out)
    t06.write_text(t06.read_text() + "\n")
    git("add", "-A")
    git("commit", "-qm", "t", date="2026-12-09T12:00:00")
    out = run(root, "F-12")
    check("git: ticket without Resolved: committed after the spec's commit → stale", bool(lines(out, "06 (resolved, changed 2026-12-09 12:00) → /to-spec F-12")), out)
    t06.write_text(t06.read_text().replace("Status: resolved", "Status: resolved\nResolved: 2026-12-08 15:00"))
    git("add", "-A")
    git("commit", "-qm", "t2", date="2026-12-09T13:00:00")
    check("git: with a Resolved: line before the spec, a later commit of the ticket does not matter", "does not hold" not in run(root, "F-12"))


# ---------- ahead stamps read unknown (T4.7, T4.8) ----------

def test_ahead_stamps():
    # T4.7: spec Generated (minute precision) ahead of the run moment
    root, f = fresh()
    future = future_stamp()
    sub(f / "F-12-spec.md", rf"^Generated {re.escape(SPEC_AT)}", f"Generated {future}")
    f12 = feat(root)
    check("T4.7: future spec stamp → unknown naming the stamp",
          has(f12, "unknown", f"spec Generated {future} is ahead", None), f12["unknown"])
    check("T4.7: future spec stamp is never current (plan, checks) and reads no stale/check-due Act",
          f12["test_plan"]["current"] is False and not items(f12, "act", "does not hold")
          and not items(f12, "act", "test plan is not current") and not items(f12, "act", "has no check on this version"), f12)
    # T4.8: decision ticket Resolved: (minute precision) ahead of the run moment
    root, f = fresh()
    future = future_stamp()
    sub(f / "tickets/closed/06-month-length.md", r"^Resolved:.*$", f"Resolved: {future}")
    f12 = feat(root)
    check("T4.8: future ticket stamp → unknown naming the stamp",
          has(f12, "unknown", f"decision ticket 06 Month length Resolved: {future} is ahead", None), f12["unknown"])
    check("T4.8: future ticket stamp is never unchanged: no stale Act for it",
          not items(f12, "act", "does not hold"), f12)
    # both stamps ahead: the ticket stamp is still named, not swallowed by the spec stamp
    root, f = fresh()
    spec_future, ticket_future = future_stamp(30), future_stamp(40)
    sub(f / "F-12-spec.md", rf"^Generated {re.escape(SPEC_AT)}", f"Generated {spec_future}")
    sub(f / "tickets/closed/06-month-length.md", r"^Resolved:.*$", f"Resolved: {ticket_future}")
    f12 = feat(root)
    check("both stamps ahead: unknown names the spec stamp and the ticket stamp",
          has(f12, "unknown", f"spec Generated {spec_future} is ahead", None)
          and has(f12, "unknown", f"decision ticket 06 Month length Resolved: {ticket_future} is ahead", None), f12["unknown"])
    # an ahead spec stamp does not suppress interaction-spec mismatch reporting
    root, f = with_interaction()
    put(f / "F-12-interaction.md", interaction_text("F-12", "2026-12-09 09:59"))
    sub(f / "F-12-spec.md", rf"^Generated {re.escape(SPEC_AT)}", f"Generated {future_stamp(50)}")
    check("ahead spec: interaction mismatch still reported",
          has(feat(root), "act", "interaction spec file F-12-interaction.md is not of the spec's run", "/to-spec F-12"), feat(root)["act"])
    # date-only legacy stamps must not false-flag same-day runs
    root, f = fresh()
    today = datetime.date.today().isoformat()
    sub(f / "F-12-spec.md", rf"^Generated {re.escape(SPEC_AT)}", f"Generated {today}")
    sub(f / "tests/test-plan.md", r"^Spec as of:.*$", f"Spec as of: {today}")
    sub(f / "tickets/closed/06-month-length.md", r"^Resolved:.*$", f"Resolved: {today} 00:00")
    out = run(root, "F-12")
    check("date-only spec today + ticket today 00:00 → same-day unknown, no ahead flag",
          "is ahead" not in out and bool(lines(out.split("Not derivable")[-1], f"dated to the day only ({today})")), out)
    sub(f / "F-12-spec.md", rf"^Generated {today}", f"Generated {today_stamp()}")
    sub(f / "tickets/closed/06-month-length.md", r"^Resolved:.*$", f"Resolved: {today}")
    out = run(root, "F-12")
    check("date-only ticket Resolved: today (end-of-day reading) is stale, never an ahead flag",
          "is ahead" not in out and bool(lines(out, "settled since: 06 (resolved, changed ")), out)


# ---------- superseded trail (T3.7-T3.9, T3.12-T3.14) ----------
# D-22 (F-02 spec decision): compare the old entry's heading only where an old entry exists.

def _strip_trail_edges(f):
    """Ticket 03 loses its mapping, ticket 06 its claim; entry meta + heading stay."""
    sub(f / "tickets/closed/03-rounding-rule.md", r"^Superseded by:.*\n", "")
    sub(f / "tickets/closed/06-month-length.md", r"^Supersedes:.*\n", "")


def _strip_entry_heading(f):
    sub(f / "reasons.md", r"— superseded by D-6", "— active")


def _strip_entry_trail(f):
    _strip_entry_heading(f)
    sub(f / "reasons.md", r"supersedes D-2 · ", "")


def test_trail():
    # T3.7: the base fixture pair (header mapping + claim + entry meta + old heading) reports nothing.
    # The old entry heading state is part of the fixture, stated explicitly: D-2 reads superseded by D-6.
    root, f = fresh()
    check("T3.7 fixture: old entry heading states superseded by the successor",
          "## D-2 Charged per day on a 30-day basis — superseded by D-6" in (f / "reasons.md").read_text(encoding="utf-8"))
    f12 = feat(root)
    check("T3.7: consistent pair reports nothing", nowhere(f12, "superseded trail") and not items(f12, "act", "D-2 → D-6"), f12["act"])
    # D-22 heading missing: mapping + claim + entry meta present, old heading still active → Act now, heading only
    root, f = fresh()
    _strip_entry_heading(f)
    f12 = feat(root)
    check("D-22 heading missing: old heading active with mapping+claim+meta → Act now reports the missing heading only",
          any("D-2 → D-6" in i["text"] and "03 Rounding rule" in i["text"]
              and "the `superseded by` heading on the old entry" in i["text"]
              and "`Superseded by:` mapping" not in i["text"] and "`Supersedes:` claim" not in i["text"]
              and "`supersedes` meta" not in i["text"] and i["command"] == "/wayfinder F-12"
              for i in items(f12, "act", "superseded trail")), f12["act"])
    # D-22: where no old entry exists, no heading is required (mapping + claim + new meta present, D-2 entry absent)
    root, f = fresh()
    sub(f / "reasons.md", r"## D-2 [^\n]*\n[^\n]*\n- Reason: simplest\n\n", "")
    f12 = feat(root)
    check("D-22 no old entry: no heading required → no superseded trail Act now",
          "## D-2 " not in (f / "reasons.md").read_text(encoding="utf-8")
          and not items(f12, "act", "superseded trail")
          and not items(f12, "act", "`superseded by` heading"), f12["act"])
    # T3.8: one-sided mapping (claim + meta + heading, no mapping on the old decision ticket)
    root, f = fresh()
    sub(f / "tickets/closed/03-rounding-rule.md", r"^Superseded by:.*\n", "")
    f12 = feat(root)
    check("T3.8: missing old mapping → Act now naming the pair and the old decision ticket",
          has(f12, "act", "D-2 → D-6", "/wayfinder F-12")
          and bool(items(f12, "act", "03 Rounding rule")), f12["act"])
    # T3.8, claim only: no mapping, no entry trail; the header claim alone triggers
    root, f = fresh()
    sub(f / "tickets/closed/03-rounding-rule.md", r"^Superseded by:.*\n", "")
    _strip_entry_trail(f)
    f12 = feat(root)
    check("T3.8: claim with no mapping or entry trail → Act now naming claim and old decision ticket",
          bool(items(f12, "act", "03 Rounding rule")) and bool(items(f12, "act", "D-2")), f12["act"])
    check("T3.8 claim-only: names successor D-6, old D-2 and old decision ticket 03",
          any("D-6" in i["text"] and "D-2" in i["text"] and "03 Rounding rule" in i["text"] for i in items(f12, "act", "one-sided")), f12["act"])
    # reverse one-sided: mapping + entry trail, no reciprocal claim
    root, f = fresh()
    sub(f / "tickets/closed/06-month-length.md", r"^Supersedes:.*\n", "")
    check("trail: missing reciprocal claim → Act now naming the pair",
          has(feat(root), "act", "D-2 → D-6", "/wayfinder F-12"), feat(root)["act"])
    # entry trail only (no header lines): at least one structured claim, missing sides reported
    root, f = fresh()
    _strip_trail_edges(f)
    check("trail: entry-only pair (meta + heading, no headers) → Act now naming the pair",
          has(feat(root), "act", "D-2 → D-6", "/wayfinder F-12"), feat(root)["act"])
    # T3.9: no new check category verifies the trail
    check("T3.9: the check skill texts name no `Superseded by:` trail category",
          all("Superseded by:" not in p.read_text(encoding="utf-8")
              for p in (HERE.parent.parent / "check").glob("*.md")), "skills/check")
    # T3.14: a legacy pair recorded in prose only stands as recorded, unreported, unbackfilled
    root, f = fresh()
    _strip_trail_edges(f)
    _strip_entry_trail(f)
    sub(f / "tickets/closed/03-rounding-rule.md", r"^As decided\.$", "D-2 was replaced by D-6, per the session prose.")
    f12 = feat(root)
    check("T3.14: legacy prose pair → no Act now, no header lines appear",
          not items(f12, "act", "superseded trail") and not items(f12, "act", "one-sided")
          and "\nSuperseded by:" not in (f / "tickets/closed/03-rounding-rule.md").read_text(encoding="utf-8"), f12["act"])
    # T3.12, frozen-target lone claim (kept): resolution is the check; no old side is expected
    root, f = fresh()
    put(f / "tickets/closed/09-new-rule.md", ticket("09", "New rule", "grilling", "pm", "change-1 · state: review", "", "resolved", ["D-9"],
                                             supersedes="F-7 D-1"))
    f12 = feat(root)
    check("T3.12: frozen-target lone qualified claim resolving in the named feature → nothing",
          not items(f12, "act", "F-7 D-1") and not items(f12, "leftover", "F-7 D-1"), f12["act"])
    with open(f / "reasons.md", "a") as r:
        r.write("\n## D-9 New rule — active\nsource: tickets/closed/09-new-rule.md · 2026-12-08 · supersedes F-7 D-1 · topics: billing\n- Reason: x\n")
    check("T3.12: qualified entry meta to a frozen feature, claim + meta present → nothing",
          not items(feat(root), "act", "F-7 D-1"), feat(root)["act"])
    # T3.12, resolving-claim case: a complete pair (old mapping + old heading + claim + meta) → nothing in either feature
    root, f = fresh()
    g7 = root / "features" / "closed" / "F-7"
    sub(g7 / "map.md", r"^Frozen:.*\n", "")
    sub(g7 / "tickets/closed/01-what-a-pdf-contains.md", r"^Resolved:.*$", "Resolved: 2026-09-02 10:00\nSuperseded by: D-1 → F-12 D-9")
    sub(g7 / "reasons.md", r"## D-1 The PDF holds the lines — active", "## D-1 The PDF holds the lines — superseded by F-12 D-9")
    put(f / "tickets/closed/09-new-rule.md", ticket("09", "New rule", "grilling", "pm", "change-1 · state: review", "", "resolved", ["D-9"],
                                             supersedes="F-7 D-1"))
    with open(f / "reasons.md", "a") as r:
        r.write("\n## D-9 New rule — active\nsource: tickets/closed/09-new-rule.md · 2026-12-08 · supersedes F-7 D-1 · topics: billing\n- Reason: x\n")
    f12, f7 = feat(root), feat(root, "F-7")
    check("T3.12: complete pair resolving → nothing in either feature",
          not items(f12, "act", "F-7 D-1") and not items(f7, "act", "F-7 D-1 → F-12 D-9"), (f12["act"], f7["act"]))
    # T3.13: a qualified claim naming no Answer id of the named feature
    root, f = fresh()
    put(f / "tickets/closed/09-new-rule.md", ticket("09", "New rule", "grilling", "pm", "change-1 · state: review", "", "resolved", ["D-9"],
                                             supersedes="F-7 D-9"))
    f12 = feat(root)
    check("T3.13: unresolved qualified claim → Act now naming claim and missing target",
          has(f12, "act", "F-7 D-9", "/wayfinder F-12"), f12["act"])
    # cross-feature to a non-frozen feature still expects the old side
    root, f = fresh()
    sub(root / "features/closed/F-7/map.md", r"^Frozen:.*\n", "")
    put(f / "tickets/closed/09-new-rule.md", ticket("09", "New rule", "grilling", "pm", "change-1 · state: review", "", "resolved", ["D-9"],
                                             supersedes="F-7 D-1"))
    with open(f / "reasons.md", "a") as r:
        r.write("\n## D-9 New rule — active\nsource: tickets/closed/09-new-rule.md · 2026-12-08 · supersedes F-7 D-1 · topics: billing\n- Reason: x\n")
    f12, f7 = feat(root), feat(root, "F-7")
    check("trail x-feature: old side missing → Act now once, in the old feature with its command, not in the superseding feature",
          has(f7, "act", "F-7 D-1 → F-12 D-9", "/wayfinder F-7") and not items(f12, "act", "F-7 D-1 → F-12 D-9")
          and len(items(f7, "act", "F-7 D-1 → F-12 D-9")) + len(items(f12, "act", "F-7 D-1 → F-12 D-9")) == 1, (f12["act"], f7["act"]))
    # x-feature, new side missing only (old mapping + old heading + meta present, no reciprocal claim)
    root, f = fresh()
    g7 = root / "features" / "closed" / "F-7"
    sub(g7 / "map.md", r"^Frozen:.*\n", "")
    sub(g7 / "tickets/closed/01-what-a-pdf-contains.md", r"^Resolved:.*$", "Resolved: 2026-09-02 10:00\nSuperseded by: D-1 → F-12 D-9")
    sub(g7 / "reasons.md", r"## D-1 The PDF holds the lines — active", "## D-1 The PDF holds the lines — superseded by F-12 D-9")
    put(f / "tickets/closed/09-new-rule.md", ticket("09", "New rule", "grilling", "pm", "change-1 · state: review", "", "resolved", ["D-9"]))
    with open(f / "reasons.md", "a") as r:
        r.write("\n## D-9 New rule — active\nsource: tickets/closed/09-new-rule.md · 2026-12-08 · supersedes F-7 D-1 · topics: billing\n- Reason: x\n")
    f12, f7 = feat(root), feat(root, "F-7")
    check("trail x-feature: new claim missing → Act now once, in the new feature with its command, not in the old feature",
          has(f12, "act", "F-7 D-1 → F-12 D-9", "/wayfinder F-12") and not items(f7, "act", "F-7 D-1 → F-12 D-9"), (f12["act"], f7["act"]))
    # x-feature claim-only (no mapping/meta/heading anywhere): once, in the old feature, naming successor + old id + old ticket
    root, f = fresh()
    sub(root / "features/closed/F-7/map.md", r"^Frozen:.*\n", "")
    put(f / "tickets/closed/09-new-rule.md", ticket("09", "New rule", "grilling", "pm", "change-1 · state: review", "", "resolved", ["D-9"],
                                             supersedes="F-7 D-1"))
    f12, f7 = feat(root), feat(root, "F-7")
    check("trail x-feature claim-only: once in the old feature naming successor F-12 D-9, old F-7 D-1 and old decision ticket 01",
          any("F-12 D-9" in i["text"] and "F-7 D-1" in i["text"] and "01 What a PDF contains" in i["text"] and i["command"] == "/wayfinder F-7"
              for i in items(f7, "act", "one-sided"))
          and not items(f12, "act", "one-sided"), (f12["act"], f7["act"]))
    # trail items stay Act now even on a frozen feature (never routed to leftover)
    root, f = fresh()
    f = freeze(f)
    put(f / "tickets/closed/09-new-rule.md", ticket("09", "New rule", "grilling", "pm", "change-1 · state: review", "", "resolved", ["D-9"],
                                             supersedes="F-7 D-9"))
    f12 = feat(root)
    check("trail: unresolved claim on a frozen feature → Act now, not leftover",
          has(f12, "act", "F-7 D-9", "/wayfinder F-12") and not items(f12, "leftover", "F-7 D-9"), f12)


# ---------- 1 header parser, 2 flags ----------

def test_header_and_flags():
    mod = load_module()
    title, h = mod.header("# F-1 Title\n\nState: review\nSpec weight: light\nInteraction spec: required · pages: invoice-list, invoice\n"
                          "Spec issue: #41\nWiki page: https://wiki.invalid/f-1\nCatch-up: change-3 · 2026-12-10\n\n## Destination\n\nLater: not a header line\n")
    check("header: `Catch-up:` parses (hyphen in the key)", h.get("catch-up") == "change-3 · 2026-12-10", h)
    check("header: `Spec weight:`, `Interaction spec:`, `Spec issue:`, `Wiki page:` parse; lines after the first ## do not",
          h.get("spec weight") == "light" and h.get("interaction spec") == "required · pages: invoice-list, invoice"
          and h.get("spec issue") == "#41" and h.get("wiki page") == "https://wiki.invalid/f-1" and "later" not in h and title == "F-1 Title", h)
    root, f = fresh()
    sub(f / "map.md", r"^State: review", "State: review\nSpec weight: light\nSpec issue: #41")
    out = run(root, "F-12")
    check("flags: `spec weight: light` in the summary line; spec issue still shown",
          bool(lines(out, "— state: review (spec weight: light; changelog entries are written)")) and "spec issue: #41" in out, out)
    f12 = feat(root)
    root, f = fresh()
    sub(f / "map.md", r"^State: review", "State: review\nSpec weight: full\nInteraction spec: required · pages: invoice-list, invoice")
    out = run(root, "F-12")
    check("flags: `interaction spec: required` with its pages; `Spec weight: full` is no flag",
          bool(lines(out, "— state: review (interaction spec: required · pages: invoice-list, invoice; changelog entries are written)")), out)
    sub(f / "map.md", r"^Interaction spec:.*$", "Interaction spec: required")
    check("flags: `interaction spec: required` without pages", bool(lines(run(root, "F-12"), "— state: review (interaction spec: required; changelog")))
    sub(f / "map.md", r"^Interaction spec:.*$", "Interaction spec: none")
    check("flags: `Interaction spec: none` is no flag", bool(lines(run(root, "F-12"), "— state: review (changelog entries are written)")))


# ---------- 3 interaction spec ----------

GRILLED = ("\n## D-7 The row menu opens the dialog — active\nsource: tickets/closed/06-month-length.md · 2026-12-08 · targets: product-part: billing · topics: billing, interaction\n- Reason: one way in\n")


def with_interaction(line="Interaction spec: required", grilled=True):
    root, f = fresh()
    sub(f / "map.md", r"^State: review", f"State: review\n{line}" if line else "State: review")
    if grilled:
        put(f / "reasons.md", REASONS_12 + GRILLED)
    return root, f


def test_interaction():
    root, f = with_interaction()
    f12 = feat(root)
    check("interaction: required, file missing → Act now /to-spec",
          has(f12, "act", "interaction spec file F-12-interaction.md is missing", "/to-spec F-12") and f12["interaction_spec"]["expected"] == ["F-12-interaction.md"], f12)
    check("interaction: an active entry with the topic → not 'not grilled'", nowhere(f12, "interaction not grilled yet"), f12)
    put(f / "F-12-interaction.md", interaction_text("F-12"))
    f12 = feat(root)
    check("interaction: file with the spec's Generated string → nothing to do", nowhere(f12, "interaction spec file") and nowhere(f12, "interaction not grilled"), f12)
    put(f / "F-12-interaction.md", interaction_text("F-12", "2026-12-09 09:59"))
    touch(f / "F-12-interaction.md", "2026-12-10 10:00")
    f12 = feat(root)
    check("interaction: Generated string differs from the spec's → Act now /to-spec (file time plays no part)",
          has(f12, "act", f"interaction spec file F-12-interaction.md is not of the spec's run: generated 2026-12-09 09:59; the spec is generated {SPEC_AT}", "/to-spec F-12"), f12)
    put(f / "F-12-interaction.md", "# F-12: interaction\n\nBehaviour rules: [F-12-spec.md](F-12-spec.md).\n\n## Navigation\n")
    check("interaction: file without a Generated line → Act now /to-spec", has(feat(root), "act", "F-12-interaction.md is not of the spec's run: it has no Generated line", "/to-spec F-12"))

    # pages
    root, f = with_interaction("Interaction spec: required · pages: invoice-list, invoice")
    put(f / "F-12-interaction-invoice.md", interaction_text("F-12", page="invoice"))
    put(f / "F-12-interaction.md", interaction_text("F-12"))
    f12 = feat(root)
    check("interaction: one file per page expected; the missing page → /to-spec, the present one not",
          f12["interaction_spec"]["expected"] == ["F-12-interaction-invoice-list.md", "F-12-interaction-invoice.md"]
          and has(f12, "act", "F-12-interaction-invoice-list.md is missing", "/to-spec F-12") and nowhere(f12, "F-12-interaction-invoice.md is"), f12)
    check("interaction: with pages, the single file is one the map does not call for → note: the next /to-spec removes it",
          bool(fact(f12, "interaction spec file(s) the map does not call for: F-12-interaction.md; the next /to-spec removes them")), f12)

    # not grilled
    root, f = with_interaction(grilled=False)
    put(f / "F-12-interaction.md", interaction_text("F-12"))
    f12 = feat(root)
    check("interaction: required, no active entry with the topic → Act now 'interaction not grilled yet' → /grill-with-docs",
          has(f12, "act", "interaction not grilled yet", "/grill-with-docs F-12") and f12["interaction_spec"]["grilled"] is False, f12)
    put(f / "reasons.md", REASONS_12 + GRILLED.replace("— active", "— superseded by D-8"))
    check("interaction: a superseded entry with the topic does not count", has(feat(root), "act", "interaction not grilled yet", "/grill-with-docs F-12"))

    # topic without the line
    for line, said in ((None, "has no `Interaction spec:` line"), ("Interaction spec: none", "says `Interaction spec: none`")):
        root, f = with_interaction(line)
        f12 = feat(root)
        check(f"interaction: topic `interaction` while the map {said} → Optional → /wayfinder",
              has(f12, "optional", f"1 active decision(s) with the topic `interaction` (D-7) while the map {said}", "/wayfinder F-12")
              and nowhere(f12, "is missing") and nowhere(f12, "not grilled"), f12)
    put(f / "F-12-interaction.md", interaction_text("F-12"))
    check("interaction: `none` on the map, file present → note: the next /to-spec removes it",
          bool(fact(feat(root), "the map does not call for: F-12-interaction.md; the next /to-spec removes them")))
    root, f = fresh()
    check("interaction: no line, no topic → no line at all", nowhere(feat(root), "nteraction"))

    # light spec
    root, f = with_interaction()
    sub(f / "map.md", r"^State: review", "State: review\nSpec weight: light")
    put(f / "F-12-interaction.md", interaction_text("F-12", "2026-12-01 08:00"))
    put(f / "reasons.md", REASONS_12)
    f12 = feat(root)
    check("interaction: `Spec weight: light` → not required: no missing file, no stamp, no 'not grilled'",
          f12["interaction_spec"]["required"] is False and nowhere(f12, "not of the spec's run") and nowhere(f12, "is missing") and nowhere(f12, "not grilled"), f12)
    check("interaction: light spec, a file present → note: the next /to-spec removes it",
          bool(fact(f12, "the map does not call for (a light spec has none): F-12-interaction.md; the next /to-spec removes them")), f12)
    check("interaction: light spec keeps both flags as the map says them",
          bool(lines(run(root, "F-12"), "(spec weight: light; interaction spec: required; changelog entries are written)")))

    # frozen
    root, f = with_interaction("Interaction spec: required · pages: list, invoice")
    f = freeze(f)
    put(f / "F-12-interaction-list.md", interaction_text("F-12", page="list"))                                        # no frozen header
    put(f / "F-12-interaction-invoice.md", interaction_text("F-12", "2026-12-10 12:00", frozen="2026-12-10", page="invoice"))
    f12 = feat(root)
    check("interaction: frozen, a file lacks the frozen header → /to-spec",
          has(f12, "act", "F-12-interaction-list.md lacks the frozen header (`True as of 2026-12-10; …`)", "/to-spec F-12"), f12)
    check("interaction: frozen, a file with the frozen header and the spec's stamp → nothing", nowhere(f12, "F-12-interaction-invoice.md"), f12)
    os.remove(f / "F-12-interaction-list.md")
    put(f / "F-12-interaction-invoice.md", interaction_text("F-12", "2026-12-09 08:00", frozen="2026-12-10", page="invoice"))
    put(f / "reasons.md", REASONS_12)
    put(f / "F-12-interaction.md", interaction_text("F-12", "2026-12-10 12:00", frozen="2026-12-10"))
    f12 = feat(root)
    check("interaction: frozen leftovers without command: missing file, other stamp, not grilled, file not called for",
          has(f12, "leftover", "F-12-interaction-list.md is missing", None) and has(f12, "leftover", "F-12-interaction-invoice.md is not of the spec's run", None)
          and has(f12, "leftover", "interaction not grilled yet", None)
          and has(f12, "leftover", "interaction spec file(s) the map does not call for: F-12-interaction.md", None)
          and not items(f12, "act", "nteraction"), f12)

    # an unknown value
    root, f = with_interaction("Interaction spec: maybe", grilled=False)
    check("interaction: a value that is neither `required` nor `none` → not derivable, read as none",
          has(feat(root), "unknown", "what `Interaction spec: maybe` on the map means", None) and feat(root)["interaction_spec"]["required"] is False)


# ---------- 4 catch-up suggestion ----------

def in_build():
    root, f = fresh()
    sub(f / "map.md", r"^State: review", "State: delivery")
    put(f / "implementation-ticket/open/01-a.md", "# 01: A\n\nStatus: open\nSpec rules: D-1, D-3, D-4, D-5, D-6\n")
    return root, f


def test_catch_up():
    root, f = in_build()
    f12 = feat(root)
    check("catch-up: in build, no collect log, implementation tickets → suggested",
          has(f12, "optional", "catch-up", "/wayfinder catch-up F-12"), f12)
    check("catch-up: no round fields, no `Catch-up:` reading", "catch_up" not in f12 and nowhere(f12, "round") and nowhere(f12, "without a snapshot"), f12)
    check("in build: collect is offered and a test run asked, as before",
          has(f12, "optional", "decisions made while building: never collected", "/collect F-12")
          and has(f12, "act", "at or past the build state (delivery) without a test run", "/spec-test run F-12"), f12)

    put(f / "material/collect-log.md", "# Collect log — F-12\n\n## 2026-12-05\n\nHarvested: 2026-12-05\nSince: 2026-12-01\nTickets: none\n")
    check("catch-up: a collect log exists → not suggested", nowhere(feat(root), "catch-up"), feat(root))

    root, f = fresh()
    sub(f / "map.md", r"^State: review", "State: delivery")
    check("catch-up: in build without implementation tickets → not suggested", nowhere(feat(root), "catch-up"), feat(root))

    root, f = fresh()
    put(f / "implementation-ticket/open/01-a.md", "# 01: A\n\nStatus: open\nSpec rules: D-1\n")
    check("catch-up: not in build → not suggested", nowhere(feat(root), "catch-up"), feat(root))

    root, f = in_build()
    sub(f / "map.md", r"^Depends on: F-7", "Depends on: F-7\nCatch-up: change-3 · 2026-12-10")
    check("catch-up: a legacy `Catch-up:` line is ignored; the suggestion follows the same rule",
          has(feat(root), "optional", "catch-up", "/wayfinder catch-up F-12") and nowhere(feat(root), "catch-up running"), feat(root))


# ---------- 5 user docs ----------

def test_user_docs():
    root, f = fresh()
    put(f / "user-docs/end-user.md", user_doc("end-user", "2026-12-08 09:00"))
    put(f / "user-docs/internal.md", user_doc("internal", as_of=None))
    f12 = feat(root)
    check("user docs: `Spec as of:` differs, before `finished` → Optional → /user-docs update",
          has(f12, "optional", f"user docs (end-user) not current: written on the spec of 2026-12-08 09:00; the spec is generated {SPEC_AT}", "/user-docs update F-12")
          and not items(f12, "act", "user docs"), f12)
    check("user docs: no `Spec as of:` line → under Not derivable",
          has(f12, "unknown", "whether user docs (internal) are current: user-docs/internal.md has no `Spec as of:` line", None)
          and "Not derivable from the files\n  - whether user docs (internal)" in run(root, "F-12"), f12)
    check("--json user_docs: audience, file, status, spec_as_of, current, placeholders",
          f12["user_docs"] == [{"audience": "end-user", "file": "user-docs/end-user.md", "status": "draft", "spec_as_of": "2026-12-08 09:00", "current": False, "placeholders": 0},
                               {"audience": "internal", "file": "user-docs/internal.md", "status": "draft", "spec_as_of": None, "current": None, "placeholders": 0}],
          f12["user_docs"])
    os.remove(f / "user-docs/internal.md")
    check("user docs: before `finished`, a profile audience without a file → no line", nowhere(feat(root), "no user docs yet"))

    sub(f / "map.md", r"^State: review", "State: finished")
    f12 = feat(root)
    check("user docs: not current at `finished` → Act now → /user-docs update", has(f12, "act", "user docs (end-user) not current", "/user-docs update F-12"), f12)
    check("user docs: at `finished`, a profile audience without a file → Optional → /user-docs create",
          has(f12, "optional", "no user docs yet for: internal", "/user-docs create F-12"), f12)
    sub(f / "map.md", r"^State: finished", "State: delivery")
    f12 = feat(root)
    check("user docs: past `finished` the same two lines", has(f12, "act", "user docs (end-user) not current", "/user-docs update F-12")
          and has(f12, "optional", "no user docs yet for: internal", "/user-docs create F-12"), f12)

    put(f / "user-docs/end-user.md", user_doc("end-user", placeholders=5, closing_only=2))
    put(f / "user-docs/internal.md", user_doc("internal", status="draft"))
    f12 = feat(root)
    check("user docs: current with open placeholders → Optional, no command; only those above the closing list count, all four kinds",
          has(f12, "optional", "user docs (end-user): 5 placeholder(s) to complete before publishing", None) and f12["user_docs"][0]["placeholders"] == 5
          and f12["user_docs"][0]["current"] is True, f12)
    check("user docs: current, no placeholders, `Status: draft` → Optional → /user-docs status",
          has(f12, "optional", "user docs (internal) current and complete, still `Status: draft`", "/user-docs status F-12"), f12)
    check("user docs: every audience has a file → no create line", nowhere(f12, "no user docs yet"), f12)
    put(f / "user-docs/end-user.md", user_doc("end-user", "2026-12-08 09:00", placeholders=2))
    f12 = feat(root)
    check("user docs: not current wins over placeholders", has(f12, "act", "user docs (end-user) not current", "/user-docs update F-12") and nowhere(f12, "placeholder(s)"), f12)
    put(f / "user-docs/end-user.md", user_doc("end-user", status="ready"))
    put(f / "user-docs/internal.md", user_doc("internal", status="ready"))
    put(f / "user-docs/partner.md", user_doc("partner", "2026-12-01 08:00", placeholders=3))
    f12 = feat(root)
    check("user docs: current, complete, `Status: ready` → no line", nowhere({**f12, "facts": []}, "user docs"), f12)
    check("user docs: a file whose stem is no profile audience → fact line only",
          f12["facts"].count("user docs for an audience the profile does not name: partner") == 1 and nowhere({**f12, "facts": []}, "partner")
          and [d["audience"] for d in f12["user_docs"]] == ["end-user", "internal", "partner"], f12)

    put(root / "pipeline.yaml", PROFILE + "\nuser-docs:\n  audiences:\n    partner: { language: en }\n    admin: { language: de, internal-notes: off }\n")
    f12 = feat(root)
    check("user docs: audiences from the profile: partner now counts, end-user and internal are strangers, admin is missing",
          has(f12, "act", "user docs (partner) not current", "/user-docs update F-12") and has(f12, "optional", "no user docs yet for: admin", "/user-docs create F-12")
          and bool(fact(f12, "the profile does not name: end-user, internal")), f12)

    root, f = fresh()
    os.remove(f / "F-12-spec.md")
    sub(f / "map.md", r"^State: review", "State: finished")
    put(f / "user-docs/end-user.md", user_doc("end-user", "2026-12-08 09:00", placeholders=1))
    f12 = feat(root)
    check("user docs: without a spec no line, the document still in --json",
          nowhere(f12, "user docs") and f12["user_docs"][0]["current"] is None and f12["user_docs"][0]["placeholders"] == 1, f12)

    root, f = fresh()
    f = freeze(f)
    put(f / "tests/test-run-1.md", "# Test run 1 — F-12\n\nDate: 2026-12-10\nSpec as of: 2026-12-10 12:00\n")
    put(f / "user-docs/end-user.md", user_doc("end-user", "2026-12-08 09:00", status="ready", placeholders=2))
    put(f / "user-docs/partner.md", user_doc("partner", as_of=None))
    f12 = feat(root)
    docs = fact(f12, "user docs")
    check("user docs, frozen: one fact line listing the documents",
          len(docs) == 1 and docs[0].startswith("user docs: end-user (ready), partner (draft)"), f12["facts"])
    check("user docs, frozen: no staleness, no placeholders, no create, nothing not derivable",
          nowhere({**f12, "facts": []}, "user docs") and nowhere(f12, "placeholder") and [d["current"] for d in f12["user_docs"]] == [None, None], f12)


def test_upstream_and_migrations():
    root, f = fresh()
    check("upstream: no line without UPSTREAM.md anywhere", "Upstream last checked" not in run(root, "status"))
    put(root / "repos/product-pipeline/UPSTREAM.md", "# Upstream\n\nLast checked: 2026-01-02\nSynced commit: abc\n")
    out = run(root, "status")
    check("upstream: date from the clone, hint names the workspace script",
          "Upstream last checked on 2026-01-02 → ./scripts/check_upstream.sh" in out and "/maintain" not in out, out)
    (root / "repos/product-pipeline/UPSTREAM.md").unlink()
    put(root / "UPSTREAM.md", "# Upstream\n\nLast checked: 2026-02-03\n")
    check("upstream: root UPSTREAM.md still read when there is no clone",
          "Upstream last checked on 2026-02-03" in run(root, "status"))
    mig_dir = HERE.parents[2] / "migrations"
    if mig_dir.is_dir() and any(re.match(r"^\d+\.\d+\.\d+-.+\.md$", p.name) for p in mig_dir.glob("*.md")):
        check("migrations: a workspace without pipeline-version reads as oldest; open migrations named",
              "Migrations open:" in run(root, "status") and "Migrations open:" in run(root, "F-12"))
    mod = load_module()
    check("migrations: version tuples sort semantically (0.10.0 after 0.9.0)",
          mod._ver_tuple("0.10.0") > mod._ver_tuple("0.9.0") and mod._ver_tuple("0.3.1") < mod._ver_tuple("0.10.0"))
    sub(root / "pipeline.yaml", r"^downstream:", "pipeline-version: 99.0.0\ndownstream:")
    out = run(root, "status")
    check("migrations: none open above pipeline-version", "Migrations open:" not in out, out)
    check("migrations: json carries the open list", json.loads(run(root, "status", "--json"))["migrations"] == [])


# ---------- banded reader: strict bands, mismatch reporting (F-03 ticket 05) ----------

def test_banded_mismatches():
    root, f = fresh()
    check("banded: a workspace in its derived bands reports no mismatch",
          not items(feat(root), "act", "band mismatch") and not items(feat(root, "F-7"), "act", "band mismatch")
          and json.loads(run(root, "status", "--json"))["ideas"]["band_mismatches"] == [], feat(root)["act"])
    # flat files are invisible everywhere, and are not mismatches
    put(root / "features/F-9/map.md", "# F-9 Flat\n\nState: review\n")
    put(root / "ideas/0020-flat-selected.md", idea("0020", "Flat selected", "selected"))
    put(f / "implementation-ticket/01-flat.md", "# 01: Flat\n\nStatus: done\nSpec rules: D-1\n")
    put(f / "issues/02-legacy.md", "# 02: Legacy\n\nStatus: open\nSpec rules: D-1\n")
    j = json.loads(run(root, "status", "--json"))
    mod = load_module()
    check("banded strict: flat feature folder invisible (discovery and single lookup)",
          [x["id"] for x in j["features"]] == ["F-7", "F-12"]
          and [p.name for p in mod.feature_folders(root)] == ["F-7", "F-12"]
          and run(root, "F-9", code=2) == "", [x["id"] for x in j["features"]])
    check("banded strict: flat idea, flat implementation ticket and legacy issues/ file invisible, not mismatches",
          "0020" not in {i["number"] for i in mod.read_ideas(root, mod.load_profile(root))}
          and [x for x in j["features"] if x["id"] == "F-12"][0]["implementation_tickets"]["total"] == 0
          and j["ideas"]["band_mismatches"] == []
          and not items(feat(root), "act", "band mismatch") and not items(feat(root), "act", "01-flat"), j["ideas"])
    # decision ticket: Status derives closed, file sits in open/
    root, f = fresh()
    sub(f / "tickets/open/07-invoice-wording.md", r"^Status: open", "Status: resolved\nResolved: 2026-12-09 09:00")
    f12 = feat(root)
    check("mismatch: decision ticket in the wrong band → Act now → /wayfinder, file not moved",
          has(f12, "act", "band mismatch: decision ticket 07 Invoice wording sits in tickets/open/ but Status: resolved derives tickets/closed/", "/wayfinder F-12")
          and (f / "tickets/open/07-invoice-wording.md").is_file()
          and not (f / "tickets/closed/07-invoice-wording.md").exists(), f12["act"])
    # feature: State derives closed, folder sits in open/ (and the reverse on F-7)
    root, f = fresh()
    sub(f / "map.md", r"^State: review", "State: released")
    check("mismatch: feature folder in the wrong band → Act now → /wayfinder, folder not moved",
          has(feat(root), "act", "band mismatch: feature F-12 sits in features/open/ but State: released derives features/closed/", "/wayfinder F-12")
          and f.is_dir(), feat(root)["act"])
    root, f = fresh()
    sub(root / "features/closed/F-7/map.md", r"^State: released", "State: review")
    check("mismatch: closed feature deriving open → Act now → /wayfinder F-7",
          has(feat(root, "F-7"), "act", "band mismatch: feature F-7 sits in features/closed/ but State: review derives features/open/", "/wayfinder F-7"),
          feat(root, "F-7")["act"])
    # the band follows the truth-handover marker, not the name `released`
    root, f = fresh()
    sub(root / "pipeline.yaml", r"^truth-handover: .*", "truth-handover: approval")
    sub(f / "map.md", r"^State: review", "State: approval")
    check("band: follows the truth-handover marker, not the state name `released`",
          has(feat(root), "act", "band mismatch: feature F-12 sits in features/open/ but State: approval derives features/closed/", "/wayfinder F-12"),
          feat(root)["act"])
    # an idea state is not a feature state
    check("states: idea states are not feature states", not {"idea", "backlog", "selected"} & set(mod.FIXED_STATES), mod.FIXED_STATES)
    # implementation tickets: done in open/, open in closed/
    root, f = fresh()
    put(f / "implementation-ticket/open/01-a.md", "# 01: A\n\nStatus: done\nSpec rules: D-1\n")
    put(f / "implementation-ticket/closed/02-b.md", "# 02: B\n\nStatus: open\nSpec rules: D-3\n")
    f12 = feat(root)
    check("mismatch: implementation tickets in the wrong band → Act now → /implement-spec, files not moved",
          has(f12, "act", "band mismatch: implementation ticket 01-a sits in implementation-ticket/open/ but Status: done derives implementation-ticket/closed/", "/implement-spec F-12")
          and has(f12, "act", "band mismatch: implementation ticket 02-b sits in implementation-ticket/closed/ but Status: open derives implementation-ticket/open/", "/implement-spec F-12")
          and (f / "implementation-ticket/open/01-a.md").is_file() and (f / "implementation-ticket/closed/02-b.md").is_file(), f12["act"])
    # frozen: a mismatch is Act now with its command, never a command-less leftover
    root, f = fresh()
    f = freeze(f)
    (f / "tickets/closed/01-what-counts.md").rename(f / "tickets/open/01-what-counts.md")
    put(f / "implementation-ticket/open/03-c.md", "# 03: C\n\nStatus: done\nSpec rules: D-1\n")
    f12 = feat(root)
    check("mismatch frozen: decision and implementation mismatches stay Act now with command, not leftover",
          has(f12, "act", "band mismatch: decision ticket 01 What counts", "/wayfinder F-12")
          and has(f12, "act", "band mismatch: implementation ticket 03-c", "/implement-spec F-12")
          and not items(f12, "leftover", "band mismatch"), f12)
    # ideas: workspace report only, command /triage; counts still by Status
    root, f = fresh()
    put(root / "ideas/open/0021-wrong.md", idea("0021", "Wrong band", "selected"))
    put(root / "ideas/closed/0022-back.md", idea("0022", "Back to open", "ready"))
    j = json.loads(run(root, "status", "--json"))
    mm = j["ideas"]["band_mismatches"]
    check("mismatch: ideas reported in the workspace ideas report → /triage, one line each",
          [(m["file"], m["band"], m["expected_band"], m["command"]) for m in mm]
          == [("ideas/open/0021-wrong.md", "open", "closed", "/triage"), ("ideas/closed/0022-back.md", "closed", "open", "/triage")]
          and all(m["text"].startswith("band mismatch: idea") for m in mm)
          and j["ideas"]["counts"].get("selected") == 1 and j["ideas"]["counts"].get("ready") == 3, mm)
    out = run(root, "status")
    check("mismatch: workspace text names each idea mismatch with /triage",
          "band mismatch: idea 0021 Wrong band" in out and "band mismatch: idea 0022 Back to open" in out and "→ /triage" in out, out)
    check("mismatch: idea mismatches are not per-feature Act items",
          not items(feat(root), "act", "band mismatch: idea"), feat(root)["act"])
    # an unknown Status derives no band: no mismatch line is guessed
    root, f = fresh()
    put(f / "tickets/open/12-weird.md", ticket("12", "Weird", "grilling", "pm", "change-1 · state: review", "", "weird", []))
    check("mismatch: unknown ticket Status derives no band → no mismatch line",
          not items(feat(root), "act", "12 Weird"), feat(root)["act"])


# ---------- the whole thing on an empty and on a damaged repo ----------

def test_docs_keys():
    mod = load_module()
    d = mod.DEFAULTS
    check("docs: defaults are workspace home and the PM as performer", d.get("docs") == {"home": "workspace", "kept-current-by": "pm"}, d.get("docs"))
    root, f = fresh()
    base = (root / "pipeline.yaml").read_text(encoding="utf-8")
    put(root / "pipeline.yaml", base.replace("tech-documentation: { use: off, kept-current-by: spec }", "tech-documentation: { use: on, kept-current-by: docs }"))
    out = run(root, "status")
    check("docs: tech-documentation.use on with no tech-documentation says so, with the place and the command",
          bool(lines(out, "tech-documentation.use is on but no tech-documentation exists in tech-documentation/")) and "/documentation create" in out, out)
    check("docs: the missing tech-documentation is in the json", json.loads(run(root, "status", "--json"))["tech_documentation_missing"] == "tech-documentation/")
    put(root / "tech-documentation/shop/sources.md", "# Sources\n\nLast checked: 2026-01-01\n")
    out = run(root, "status")
    check("docs: no missing-tech-documentation line once a tech-documentation exists", "no tech-documentation exists" not in out, out)
    put(root / "pipeline.yaml", base.replace("tech-documentation: { use: off, kept-current-by: spec }",
        "docs: { home: code-repo, kept-current-by: builder }\ntech-documentation: { use: on, kept-current-by: docs }").replace("write-code: off", "write-code:\n  repo: repos/app"))
    shutil.rmtree(root / "tech-documentation")
    out = run(root, "status")
    check("docs: with the code repo as home the tech-documentation is looked for in its docs/",
          bool(lines(out, "no tech-documentation exists in repos/app/docs/tech-documentation/")), out)
    put(root / "repos/app/docs/tech-documentation/sources.md", "# Sources\n\nLast checked: 2026-02-02\n")
    out = run(root, "status")
    check("docs: a tech-documentation in the code repo's docs/ is read", "Tech-documentation app — last checked 2026-02-02" in out and "no tech-documentation exists" not in out, out)
    put(root / "pipeline.yaml", base.replace("tech-documentation: { use: off, kept-current-by: spec }", "tech-documentation: { use: off, kept-current-by: spec }"))
    check("docs: tech-documentation.use off says nothing", "no tech-documentation exists" not in run(root, "status"))
    put(root / "pipeline.yaml", base.replace("tech-documentation: { use: off, kept-current-by: spec }", "tech-documentation: { use: on, kept-current-by: spec }"))
    check("docs: the fold check still reads the workspace tech-documentation folder",
          "no tech-documentation exists in tech-documentation/" in run(root, "status"))
    put(root / "pipeline.yaml", base.replace("tech-documentation: { use: off, kept-current-by: spec }", "baseline: { use: on, kept-current-by: spec }"))
    check("docs: an old baseline key is ignored: no missing line, no fold step",
          "no tech-documentation exists" not in run(root, "status"), run(root, "status"))
    check("docs: an old baseline key raises no profile flag", "baseline" not in run(root, "profile"), run(root, "profile"))


def test_robust():
    root = Path(tempfile.mkdtemp(prefix="status-test-"))
    ROOTS.append(root)
    check("robust: an empty folder", "Features (0)" in run(root, "status"))
    (root / "features/open/F-1").mkdir(parents=True)
    check("robust: a feature folder without a map → /wayfinder", bool(lines(run(root, "status"), "no map.md in the feature folder → /wayfinder F-1")))
    put(root / "features/open/F-1/map.md", "# F-1 X\n\nState: nowhere\nInteraction spec: required · pages:\nSpec weight: light\nCatch-up:\n")
    put(root / "features/open/F-1/user-docs/end-user.md", "")
    put(root / "features/open/F-1/F-1-interaction-x.md", "")
    put(root / "pipeline.yaml", "user-docs: off\ngit: by-hand\n")
    out = run(root, "status")
    check("robust: an unknown state, empty header values, empty files and a scalar `user-docs:` do not crash",
          "State 'nowhere' on the map is not a state of the profile" in out and "spec weight: light" in out, out)
    json.loads(run(root, "status", "--json"))


# ---------- small fixes (F-11 ticket 01) ----------

def test_small_fixes():
    # F1/F31: a "None" placeholder under "Unclear in the spec" is no unclear case
    root, f = fresh()
    sub(f / "tests/test-plan.md", r"^- T4\.1:.*$", "- None")
    check("unclear: a `None` line counts no unclear case", not items(feat(root), "act", "unclear") and feat(root)["test_plan"]["unclear"] == [], feat(root)["act"])
    sub(f / "tests/test-plan.md", r"^- None$", "- (none)")
    check("unclear: `(none)` counts no unclear case either", feat(root)["test_plan"]["unclear"] == [])
    # published copy: no line when no spec issue exists; the nag exists only with one
    sub(root / "pipeline.yaml", r"^publish:.*$", "publish: { spec-issue: on, wiki: on }")
    sub(f / "map.md", r"^State: review", "State: review\nSpec issue: #41")
    check("publish: a spec issue exists -> the published-copy line stands", has(feat(root), "unknown", "published copy matches"), feat(root)["unknown"])
    sub(root / "pipeline.yaml", r"^publish:.*$", "publish: { spec-issue: off, wiki: on }")
    check("publish: wiki only leaves no trace -> no published-copy line", not has(feat(root), "unknown", "published copy matches"), feat(root)["unknown"])
    # F2: "nothing open" not while a ticket is claimed
    d = Path(tempfile.mkdtemp(prefix="status-test-"))
    ROOTS.append(d)
    put(d / "pipeline.yaml", "downstream: [delivery, released]\ntracking-from: review\nbuild-state: delivery\ntruth-handover: released\n")
    put(d / "features/open/F-20/map.md", "# F-20 X\n\nState: specification\n\n## Tickets\n\n| 01 |\n")
    put(d / "features/open/F-20/tickets/open/01-t.md", "# 01 T\n\nType: grilling\nStatus: claimed\n")
    out = run(d, "F-20")
    check("nothing open: not said while a ticket is claimed", "nothing open" not in out and "is claimed" in out, out)
    # F3: no pipeline.yaml -> no migrations line
    (d / "pipeline.yaml").unlink()
    out = run(d, "status")
    check("migrations: no pipeline.yaml -> no migrations line", "Migrations open" not in out and json.loads(run(d, "status", "--json"))["migrations"] == [], out)
    # workspace without UPSTREAM.md and tech-documentation sources.md runs
    check("product workspace: no UPSTREAM.md, no tech-documentation sources.md -> runs, no such lines", "Upstream" not in out and "Tech-documentation" not in out, out)
    # F5: an idea picked up in full still in ideas/open/
    root, f = fresh()
    put(root / "ideas/open/0030-taken.md", idea("0030", "Taken", "ready"))
    sub(root / "ideas/open/0030-taken.md", r"^Picked up by:.*$", "Picked up by: F-12 (full)")
    mism = json.loads(run(root, "status", "--json"))["ideas"]["band_mismatches"]
    check("idea picked up in full in ideas/open/ -> band mismatch", len(mism) == 1 and mism[0]["expected_band"] == "closed", mism)
    sub(root / "ideas/open/0030-taken.md", r"\(full\)", "(part)")
    check("idea picked up in part stays open -> no mismatch", json.loads(run(root, "status", "--json"))["ideas"]["band_mismatches"] == [])
    # tier1-spec-test F10: a `Plan as of:` line in a test run has no reader
    root, f = fresh()
    sub(root / "pipeline.yaml", r"^build-state: .*$", "build-state: review")
    put(f / "tests/test-run-1.md", "# Test run 1 — F-12\n\nDate: 2026-12-09\nPlan as of: 2020-01-01 00:00\n")
    out = json.dumps(feat(root))
    check("test run: no `Plan as of` reading; a run without `Spec as of:` is unknown", "plan_as_of" not in out and "ran on the plan" not in out and "has no `Spec as of:` line" in out, out)
    check("fixture: no round-kinds in the profile", "round-kinds" not in PROFILE)


def test_next_mode():
    root, f = fresh()
    out = run(root, "next", "F-12")
    check("next: exactly one line, a skill and the feature id", len(out.splitlines()) == 1 and re.fullmatch(r"Next: /[a-z-]+ F-12\n", out) is not None, out)
    check("next: the same line when no id is given and one feature is open", run(root, "next") == out, run(root, "next"))
    check("next: the frozen feature points to a new idea, not a repair", run(root, "next", "F-7") == "Next: /triage\n", run(root, "next", "F-7"))
    run(root, "next", "F-99", code=2)
    put(root / "features" / "open" / "F-13" / "map.md", "# F-13 Other\n\nState: idea\n")
    check("next: several open features without an id name them", "F-12, F-13" in run(root, "next") and len(run(root, "next").splitlines()) == 1, run(root, "next"))


def test_move_checks():
    root, f = fresh()
    out = run(root, "move", "F-12", "finished")
    check("move: a jump to finished shows the open decision tickets as one reminder line with what it protects and how to go on",
          len(lines(out, "open-decisions")) == 1 and "protects:" in out and "to proceed:" in out, out)
    check("move: the count is shown", "check(s) to look at" in out.splitlines()[0], out)
    jump = run(root, "move", "F-12", "released")
    check("move: a jump past finished runs the finished checks too (no bypass)", "open-decisions" in jump, jump)
    check("move: a script-decided check is not an ask", "the PM answers" not in out, out)
    back = run(root, "move", "F-12", "specification")
    check("move: a move back checks nothing", "all checks passed" in back, back)
    data = json.loads(run(root, "move", "F-12", "finished", "--json"))
    check("move: json lists the failed checks with kind, text, protects, proceed",
          data["failed"] and all({"name", "kind", "text", "protects", "proceed"} <= set(c) for c in data["failed"]), data)
    check("move: the mover names no check for a state with nothing failing", "open-decisions" not in run(root, "move", "F-12", "review"))
    for name in ("07-invoice-wording.md", "08-revenue-overview.md"):
        sub(f / "tickets/open" / name, r"^Status: open", "Status: out-of-scope\nResolved: 2026-12-08 09:00")
        (f / "tickets/open" / name).rename(f / "tickets/closed" / name)
    settled = run(root, "move", "F-12", "finished")
    check("move: a settled decision ticket no longer reminds", "open-decisions" not in settled, settled)
    (f / "material" / "review-ines.md").unlink()
    check("move: no peer review is a reminder at finished", "no-peer-review" in run(root, "move", "F-12", "finished"))
    named = run(root, "move", "F-12", "finished")
    check("move: the peer-review reminder names the unreviewed decisions", "no-peer-review: decision(s) no peer review has seen: 01 " in named, named)
    check("peer review: the status nudge is there when the switch is on", "no peer review on record yet" in run(root, "F-12"))
    put(root / "pipeline.yaml", PROFILE + "peer-review: off\n")
    check("peer review: switch off, no reminder at the move", "no-peer-review" not in run(root, "move", "F-12", "finished"))
    check("peer review: switch off, no nudge in status", "peer review" not in run(root, "F-12"))
    put(root / "pipeline.yaml", PROFILE)
    put(f / "material" / "review-ines.md", "# Review — Ines\n\n## 2026-12-10\n")
    check("peer review: decisions settled before the newest review heading are not named", "no-peer-review" not in run(root, "move", "F-12", "finished"))
    sub(f / "tickets/closed/01-what-counts.md", r"^Resolved:.*$", "Resolved: 2026-12-11 09:00")
    later = run(root, "move", "F-12", "finished")
    check("peer review: a decision settled after the newest review heading is named, the older ones are not",
          "decision(s) no peer review has seen: 01 What counts;" in later, later)
    check("move: the map is not written by the check", "override" not in (f / "map.md").read_text(encoding="utf-8"))
    run(root, "move", "F-99", "finished", code=2)
    run(root, "move", "F-12", "nowhere", code=2)
    rel = run(root, "move", "F-12", "released")
    check("move: no promotion pass is a reminder at the handover", "no-promotion-pass" in rel, rel)
    with open(f / "map.md", "a", encoding="utf-8") as fh:
        fh.write("\n- 2026-12-19: promotion pass: 0 candidates\n")
    check("move: a promotion pass line on the map satisfies the check", "no-promotion-pass" not in run(root, "move", "F-12", "released"))
    check("move: no rules/ in the workspace, no process-rule checks", "version-bump" not in rel, rel)
    put(root / "rules" / "release.md", "# Release\n")
    put(root / "rules" / "pipeline-change.md", "# Change\n")
    rel2 = run(root, "move", "F-12", "released")
    check("move: a workspace with release.md asks about the version bump", "version-bump" in rel2 and "the PM answers" in rel2, rel2)
    st = run(root, "F-12")
    check("status: decisions are counted per feature", "decisions: " in st and "answered from the record" in st, st)
    check("move: a frozen feature is checked by the frozen rule, not here", "all checks passed" in run(root, "move", "F-7", "released"))


def test_docs_move_checks():
    if not shutil.which("git"):
        print("SKIP docs move checks: git not found")
        return
    root, f = fresh()
    base = (root / "pipeline.yaml").read_text(encoding="utf-8")
    put(root / "pipeline.yaml", base.replace("write-code: off", "docs: { home: code-repo, kept-current-by: builder }\nwrite-code:\n  repo: repos/app"))
    repo = root / "repos" / "app"
    put(repo / "docs/GLOSSARY.md", "# Glossary\n")
    put(repo / "README.md", "# App\n")
    put(repo / "CONCEPT.md", "# Concept\n")
    env = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@t.invalid", GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@t.invalid",
               GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_SYSTEM=os.devnull)

    def git(*args, date=None):
        e = dict(env)
        if date:
            e["GIT_COMMITTER_DATE"] = e["GIT_AUTHOR_DATE"] = date
        subprocess.run(["git", "-C", str(repo), *args], check=True, capture_output=True, env=e)

    git("init", "-q")
    git("add", "-A")
    git("commit", "-qm", "all", date="2026-09-01T10:00:00")
    out = run(root, "move", "F-12", "released")
    check("docs move: no docs/ change since the spec is a reminder at the handover", "docs-not-kept" in out, out)
    check("docs move: README and CONCEPT untouched since the last release are one reminder naming both",
          len(lines(out, "concept-readme-stale")) == 1 and "README.md" in out and "CONCEPT.md" in out, out)
    check("docs move: the reminders are script-decided, not asks", "the PM answers" not in out, out)
    check("docs move: nothing before the handover", "docs-not-kept" not in run(root, "move", "F-12", "approval")
          and "concept-readme-stale" not in run(root, "move", "F-12", "approval"))
    put(repo / "docs/GLOSSARY.md", "# Glossary\n\nterm\n")
    put(repo / "README.md", "# App\n\nnew\n")
    git("add", "-A")
    git("commit", "-qm", "docs", date="2026-12-09T12:00:00")
    out = run(root, "move", "F-12", "released")
    check("docs move: a docs/ commit after the spec passes the docs check", "docs-not-kept" not in out, out)
    check("docs move: a README commit after the last release leaves only CONCEPT.md named",
          "concept-readme-stale" in out and "CONCEPT.md" in out and "README.md" not in lines(out, "concept-readme-stale")[0], out)
    put(root / "pipeline.yaml", (root / "pipeline.yaml").read_text(encoding="utf-8").replace("kept-current-by: builder", "kept-current-by: pm"))
    sub(f / "F-12-spec.md", r"^Generated .*$", "Generated 2026-12-20 10:00")
    check("docs move: with the PM as performer the docs check stays silent", "docs-not-kept" not in run(root, "move", "F-12", "released"))
    shutil.rmtree(repo / ".git")
    check("docs move: a code repo without git history is not guessed at", "concept-readme-stale" not in run(root, "move", "F-12", "released"))


def test_collect_before_freeze():
    root, f = in_build()
    t = f / "implementation-ticket/open/01-a.md"
    put(t, "# 01: A\n\nStatus: open\nSpec rules: D-1\n\n## Decisions during the build\n\n<one dated line per behaviour>\n\n- 2026-12-09 rounds up\n\n## Test deviations\n")
    out = run(root, "move", "F-12", "approval")
    first = out.splitlines()[1]
    check("collect: leaving build lists the uncollected build decisions first, with the lines",
          "uncollected" in first and "01-a: - 2026-12-09 rounds up" in first and "placeholder" not in out and "<one dated" not in out, out)
    f12 = feat(root)
    check("collect: --json carries the uncollected lines", f12["uncollected_decisions"] == ["01-a: - 2026-12-09 rounds up"], f12)
    put(f / "material/collect-log.md", "# Collect log \u2014 F-12\n\n## 2026-12-10\n\nHarvested: 2026-12-10\nSince: all\nTickets: none\n")
    check("collect: a decision dated before the last harvest is collected", "uncollected" not in run(root, "move", "F-12", "approval"), run(root, "move", "F-12", "approval"))
    put(t, "# 01: A\n\nStatus: open\nSpec rules: D-1\n\n## Decisions during the build\n\n- 2026-12-11 later\n")
    check("collect: a decision dated after the last harvest is listed again", "01-a: - 2026-12-11 later" in run(root, "move", "F-12", "approval"))

    root, f = in_build()
    put(f / "implementation-ticket/open/01-a.md", "# 01: A\n\nStatus: open\nSpec rules: D-1\n")
    check("stale: an open ticket naming only active decisions is not flagged", "no longer active" not in json.dumps(feat(root)), feat(root))
    sub(f / "reasons.md", r"^(## D-1 .*) \u2014 active", "\\1 \u2014 superseded by D-2")
    f12 = feat(root)
    check("stale: an open ticket naming a decision no longer active is flagged, names it, points at /to-tickets",
          has(f12, "act", "01-a (D-1)", "/to-tickets F-12") and f12["implementation_tickets"]["stale"] == {"01-a": ["D-1"]}, f12)


def test_links_mode():
    root, f = fresh()
    for rec in ("map.md",):  # the base fixture's own dangling links are not under test
        sub(f / rec, r"\(\.\./\.\./\.\./ideas/closed/0001-per-day\.md\)", "(../../../ideas/open/0004-pause.md)")
        sub(f / rec, r"\]\(out-of-scope\.md\)", "](reasons.md)")
    clean = run(root, "links")
    check("links: a clean repo reports nothing to fix", "all relative links resolve" in clean, clean)
    put(f / "material" / "note.md", "See [ticket](../tickets/open/07-invoice-wording.md) and [moved](../tickets/open/99-gone.md#x), "
        "`[code](../nope.md)`, [web](https://example.com), [anchor](#a), [line](../map.md:3).\n\n```\n[fenced](../nope.md)\n```\n")
    out = run(root, "links", "F-12")
    check("links: one unresolved relative link is reported with file, line and link",
          "material/note.md:1: ../tickets/open/99-gone.md#x" in out and "1 link(s) not resolved" in out, out)
    check("links: urls, anchors, code spans, fenced code and path:line pointers are not links to check",
          "nope.md" not in out and "example.com" not in out and "map.md" not in out, out)
    g = root / "features" / "closed" / "F-7"
    put(root / "features" / "open" / "F-12" / "tickets" / "closed" / "x.md", "[frozen](../../../../open/F-7/F-7-spec.md)\n")
    check("links: an inbound link to a feature that moved to closed/ is found",
          "F-7/F-7-spec.md" in run(root, "links", "F-7"), run(root, "links", "F-7"))
    (f / "implementation-ticket" / "open").mkdir(parents=True)
    put(f / "implementation-ticket" / "01-flat.md", "# flat\n")
    out = run(root, "links", "F-12")
    check("links: an empty band folder and a flat leftover are reported",
          "empty band folder" in out and "flat leftover" in out, out)
    (g.parent.parent / "open" / "F-7").mkdir(parents=True)
    check("links: a feature folder left empty in the other band is reported", "feature folder left in the other band" in run(root, "links", "F-7"))
    data = json.loads(run(root, "links", "F-12", "--json"))
    check("links: json lists broken_links and leftovers", data["broken_links"] and data["leftovers"], data)
    check("links: the check writes nothing", (f / "implementation-ticket" / "open").exists())
    run(root, "links", "F-99", code=2)


def test_profile_checks():
    mod = load_module()
    table = re.search(r"## Keys\n(.*?)\n## ", PROFILE_DOC.read_text(encoding="utf-8"), re.S).group(1)
    keys = re.findall(r"^\| `([a-z-]+)` \|", table, re.M)
    check("profile checks: PROFILE_KEYS equal the Keys table", keys == mod.PROFILE_KEYS, keys)
    root, f = fresh()
    out = run(root, "profile")
    check("profile checks: a coherent profile passes", "Profile: all checks passed" in out, out)
    check("profile checks: status prints no profile note for it", "profile check" not in run(root, "status"))
    both = PROFILE.replace("downstream: [delivery, approval, released]", "downstream: []").replace("build-state: delivery", "build-state: finished").replace("truth-handover: released", "truth-handover: finished")
    put(root / "pipeline.yaml", both)
    out = run(root, "profile")
    check("profile checks: handover not after build (the old minimal) is marker-order", "marker-order" in out and "protects:" in out, out)
    check("profile checks: the failure is also a status note", "Note: profile check marker-order" in run(root, "status"))
    put(root / "pipeline.yaml", PROFILE.replace("tracking-from: review", "tracking-from: released"))
    check("profile checks: tracking-from after build-state", "marker-order" in run(root, "profile"))
    put(root / "pipeline.yaml", PROFILE + "\ngrilling: on\npush: allowed\n")
    out = run(root, "profile")
    check("profile checks: dropped keys are unknown keys", "'grilling'" in out and "'push'" in out, out)
    put(root / "pipeline.yaml", PROFILE + "\nissue-tracker: gitlab\npublish: { wiki: on, space: <SPACE_KEY> }\n")
    out = run(root, "profile")
    check("profile checks: placeholder and tracker without remote and wiki without publish.md",
          all(w in out for w in ("placeholders", "<SPACE_KEY>", "tracker-remote", "no-performer")), out)
    put(root / "pipeline.yaml", PROFILE + "\ndocs: { home: workspace, kept-current-by: builder }\n")
    check("profile checks: builder with write-code off has no performer", "no-performer" in run(root, "profile"))
    put(root / "pipeline.yaml", PROFILE + "\ngates:\n  nowhere: a question?\n")
    check("profile checks: a gate on no state", "gate-state" in run(root, "profile"))
    for name in ("default", "minimal"):
        shutil.copy(HERE.parent.parent / "setup-product-pipeline" / "profiles" / f"{name}.yaml", root / "pipeline.yaml")
        check(f"profile checks: the {name} preset is coherent", "all checks passed" in run(root, "profile"), run(root, "profile"))


def test_record_checks():
    root, f = in_build()
    sub(f / "map.md", r"^State: delivery", "State: review")
    mv = lambda to: run(root, "move", "F-12", to)
    # unticked boxes in a done ticket, closed/ with Status: open, stale claim
    put(f / "implementation-ticket/closed/02-b.md", "# 02: B\n\nStatus: done\nSpec rules: D-3\n\n## Acceptance criteria\n\n- [x] a\n- [ ] b\n- [ ] c\n")
    put(f / "implementation-ticket/closed/03-c.md", "# 03: C\n\nStatus: open\nSpec rules: D-4\n")
    out = mv("released")
    check("record: unticked boxes in a done ticket are one reminder with the count", len(lines(out, "unticked-boxes")) == 1 and "2 acceptance box" in out, out)
    check("record: a closed/ ticket with Status: open is a reminder", "closed-ticket-open" in mv("delivery") and "03-c" in out, out)
    check("record: unticked boxes are only a handover check", "unticked-boxes" not in mv("delivery"))
    old = time.time() - 30 * 86400
    os.utime(f / "implementation-ticket/open/01-a.md", (old, old))
    sub(f / "implementation-ticket/open/01-a.md", r"^Status: open", "Status: claimed")
    os.utime(f / "implementation-ticket/open/01-a.md", (old, old))
    check("record: a claim untouched for over 7 days is stale", "stale-claimed" in mv("delivery") and "01-a" in mv("delivery"), mv("delivery"))
    # test plan older than the spec
    sub(f / "tests/test-plan.md", r"Spec as of: .*", "Spec as of: 2020-01-01 00:00")
    check("record: a stale test plan reminds at finished", "stale-test-plan" in mv("finished"), mv("finished"))
    # Tickets: list against the folder
    put(f / "material/check-lint-1.md", "# Check lint 1 — F-12\n\nDate: 2026-12-09\nSpec as of: x\nTickets: 07, 99\n")
    check("record: a Tickets: number with no file is drift, a present one is not", "99" in "".join(lines(mv("finished"), "tickets-list-drift")) and "lists 07" not in mv("finished"), mv("finished"))
    # entering build: blocked by a missing ticket, all blocked
    root, f = in_build()
    sub(f / "map.md", r"^State: delivery", "State: finished")
    put(f / "implementation-ticket/open/01-a.md", "# 01: A\n\nBlocked by: 05\nStatus: open\nSpec rules: D-1\n")
    out = run(root, "move", "F-12", "delivery")
    check("record: entering build with a ticket blocked by a missing one reminds", "blocked-tickets" in out and "no-startable-ticket" in out, out)
    put(f / "implementation-ticket/open/01-a.md", "# 01: A\n\nBlocked by: none\nStatus: open\nSpec rules: D-1\n")
    out = run(root, "move", "F-12", "delivery")
    check("record: a startable ticket passes both", "blocked-tickets" not in out and "no-startable-ticket" not in out, out)
    # five checks only in a workspace with rules/pipeline-change.md
    check("record: no five-checks reminder without rules/pipeline-change.md", "five-checks" not in out, out)
    put(root / "rules/pipeline-change.md", "# Pipeline change\n")
    check("record: five-checks reminds when the validate record is short", "five-checks" in run(root, "move", "F-12", "delivery"))
    put(f / "material/validate-2026-12-14.md", "# Validate\n\n" + "".join(f"- Check {i} ok\n" for i in range(5)))
    check("record: five lines pass", "five-checks" not in run(root, "move", "F-12", "delivery"))


def main():
    try:
        for test in (test_base, test_tickets_banded, test_spec_time, test_ahead_stamps, test_trail, test_out_of_scope_no_round_lines, test_no_changelog_check, test_frozen, test_ideas, test_profile,
                     test_json_and_target, test_git, test_header_and_flags, test_interaction, test_catch_up, test_user_docs,
                     test_upstream_and_migrations, test_banded_mismatches, test_docs_keys, test_robust, test_small_fixes, test_next_mode, test_move_checks, test_docs_move_checks, test_collect_before_freeze, test_links_mode, test_profile_checks, test_record_checks):
            test()
    finally:
        for root in ROOTS:
            shutil.rmtree(root, ignore_errors=True)
    print(f"\n{count - len(fails)} of {count} checks passed")
    for name in fails:
        print(f"FAILED: {name}")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
