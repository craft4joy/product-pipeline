#!/usr/bin/env python3
"""Derived status of the product pipeline. Reads files, writes nothing.

Usage:
  status.py F-12                 one feature: where it stands, what is still to do
  status.py status               every feature, the ideas and the backlog
  status.py profile              profile coherence checks: marker order, keys, placeholders, tracker, performers
  status.py next [F-12]          one line: the next skill and its argument (no id: the one open feature)
  status.py links [F-12]         after a band move: relative links that do not resolve, empty band folders, flat leftovers
  status.py status --target "customer: Acme"
Options:
  --root DIR   repo root (default: current directory)
  --target T   only features and ideas carrying this "type: value" pair
  --json       machine-readable output

Formats read: pipeline-rules/PROFILE.md, wayfinder/MAP-FORMAT.md,
wayfinder/TICKET-FORMAT.md, triage/IDEA-FORMAT.md, to-spec/SPEC-TEMPLATE.md (header lines),
to-spec/INTERACTION-TEMPLATE.md (header lines), domain-modeling/REASONS-FORMAT.md (headings, topics),
wayfinder/CATCH-UP.md, check/RUN-RECORD.md, spec-test/TEST-PLAN-FORMAT.md, spec-test/TEST-RUN-FORMAT.md,
collect/COLLECT-LOG-FORMAT.md, to-tickets/SKILL.md, user-docs/DOC-TEMPLATE.md (header lines, placeholders),
user-docs/AUDIENCES.md, documentation/DOCUMENTATION-FORMAT.md (sources.md), UPSTREAM.md.

Time: the spec's timestamp is its own `Generated YYYY-MM-DD HH:MM` line (file time only without one).
A record is current when its `Spec as of:` equals that string; an interaction spec file when its own
`Generated` string does. A decision ticket's `Resolved:` line is compared against the spec's timestamp;
without that line, its file or commit time. A stamp ahead of this run (a minute-precision spec
`Generated` or decision ticket `Resolved:`) reads unknown, naming the stamp, and is never current;
date-only stamps compare at day grain and never flag a same-day run.
"""
import argparse
import datetime
import json
import os
import re
import subprocess
import sys
from pathlib import Path

FIXED_STATES = ["specification", "review", "finished"]  # feature states; idea states are not feature states
DEFAULTS = {
    "downstream": ["delivery", "approval", "released"],
    "tracking-from": "review",
    "build-state": "delivery",
    "truth-handover": "released",
    "gates": {},
    "target-types": {},
    "deferred-outcome": "new idea",
    "issue-tracker": "local",
    "publish": {"spec-issue": "off", "wiki": "off"},
    "peer-review": "on",
    "tech-documentation": {"use": "off", "kept-current-by": "spec"},
    "docs": {"home": "workspace", "kept-current-by": "pm"},
    "write-code": "off",
    "git": {"commits": "by-hand"},
    "user-docs": {"audiences": {
        "end-user": {"language": "en", "internal-notes": "off"},
        "internal": {"language": "en", "internal-notes": "on"},
    }},
    # in the Keys table of PROFILE.md, not in its default block
    "feature-word": "feature",
    "id-pattern": "F-{n}",
}
MARKERS = ["tracking-from", "build-state", "truth-handover"]
# the Keys table of pipeline-rules/PROFILE.md (a test keeps the two equal)
IGNORED_KEYS = {"baseline"}  # the key before the rename to tech-documentation: ignored, no migration, no flag (F-11 D-21)
PROFILE_KEYS = ["downstream", "tracking-from", "build-state", "truth-handover", "gates", "target-types", "deferred-outcome",
                "issue-tracker", "publish", "peer-review", "tech-documentation", "docs", "write-code", "git", "user-docs", "feature-word", "id-pattern",
                "pipeline-version"]
DONE_WORDS = {"done", "closed"}
STALE_CLAIM_DAYS = 7  # a claim not touched for this long is stale (record checks, D-02)
UNTICKED = re.compile(r"^\s*[-*]\s+\[ \]", re.M)
TICKETS_LINE = re.compile(r"^Tickets:\s*(.*)$", re.M)
CHECK_KINDS = ("cross-effects", "quality")  # the per-feature kinds of the check skill
DATE = re.compile(r"\d{4}-\d{2}-\d{2}")
SETTLED = ("resolved", "out-of-scope")  # both change the spec: an exclusion lands in its Out of Scope
IDEA_EXITS = ("wontfix", "already-exists", "merged")
BANDS = ("open", "closed")
# The band is the projection of the recorded status; a status outside a map derives no band.
IDEA_BAND = {"needs-triage": "open", "needs-info": "open", "ready": "open",
             "selected": "closed", "wontfix": "closed", "already-exists": "closed", "merged": "closed"}
TICKET_BAND = {"open": "open", "claimed": "open", "resolved": "closed", "out-of-scope": "closed"}
ISSUE_BAND = {"open": "open", "claimed": "open", "done": "closed"}
GENERATED = re.compile(r"^Generated\s+(\d{4}-\d{2}-\d{2})(?:[ T]+(\d{1,2}:\d{2}))?", re.M)
TRUE_AS_OF = re.compile(r"^True as of\s+(\d{4}-\d{2}-\d{2})", re.M)
# a section's "nothing here" placeholder ("None", "n/a", "-", "(none)") is no item
NO_ITEM = re.compile(r"^[\s(*_`-]*(none|nothing|n/?a|no[ -]one|-+)?[\s).*_`-]*$", re.I)
DECISION_ID = re.compile(r"\b[A-Za-z]+-\d+\b")
REASON_HEAD = re.compile(r"^## ([A-Za-z]+-\d+)\s+(.*?)\s+[—–-]+\s+((?:active|superseded)[^\n]*)\n?([^\n]*)", re.M)
REASON_ID = re.compile(r"^## ([A-Za-z]+-\d+)\b", re.M)
ANSWER_ID = re.compile(r"^### .*\(([A-Za-z]+-\d+)\)\s*$", re.M)
PLACEHOLDER = re.compile(r"\[(SCREENSHOT|LABEL|PATH|TO COMPLETE): [^\]]*\]")
DOCS_CLOSING = re.compile(r"^## To complete before publishing\s*$", re.M)


# ---------- tolerant parser for the YAML subset a profile uses ----------

def _strip_comment(line):
    out, quote = [], None
    for i, ch in enumerate(line):
        if quote:
            if ch == quote:
                quote = None
        elif ch in "\"'":
            quote = ch
        elif ch == "#" and (i == 0 or line[i - 1] in " \t"):
            break
        out.append(ch)
    return "".join(out).rstrip()


def _split_top(text, sep=","):
    parts, depth, quote, cur = [], 0, None, []
    for ch in text:
        if quote:
            cur.append(ch)
            if ch == quote:
                quote = None
            continue
        if ch in "\"'":
            quote = ch
        elif ch in "[{":
            depth += 1
        elif ch in "]}":
            depth -= 1
        if ch == sep and depth == 0:
            parts.append("".join(cur))
            cur = []
        else:
            cur.append(ch)
    if "".join(cur).strip():
        parts.append("".join(cur))
    return parts


def _scalar(text):
    text = text.strip()
    if text.startswith("[") and text.endswith("]"):
        return [_scalar(p) for p in _split_top(text[1:-1])]
    if text.startswith("{") and text.endswith("}"):
        out = {}
        for part in _split_top(text[1:-1]):
            if ":" in part:
                k, v = part.split(":", 1)
                out[k.strip().strip("\"'")] = _scalar(v)
        return out
    if len(text) >= 2 and text[0] == text[-1] and text[0] in "\"'":
        return text[1:-1]
    if text.lower() in ("true", "yes"):
        return "on"
    if text.lower() in ("false", "no"):
        return "off"
    return text


def parse_yaml(text):
    lines = []
    for raw in text.splitlines():
        line = _strip_comment(raw)
        if line.strip() and line.strip() != "---":
            lines.append((len(line) - len(line.lstrip(" ")), line.strip()))

    def block(i, indent):
        if i < len(lines) and lines[i][1].startswith("- "):
            items = []
            while i < len(lines) and lines[i][0] == indent and lines[i][1].startswith("- "):
                items.append(_scalar(lines[i][1][2:]))
                i += 1
            return items, i
        out = {}
        while i < len(lines) and lines[i][0] == indent:
            body = lines[i][1]
            if ":" not in body:
                i += 1
                continue
            key, rest = body.split(":", 1)
            key, rest = key.strip().strip("\"'"), rest.strip()
            i += 1
            if rest:
                out[key] = _scalar(rest)
            elif i < len(lines) and lines[i][0] > indent:
                out[key], i = block(i, lines[i][0])
            elif i < len(lines) and lines[i][0] == indent and lines[i][1].startswith("- "):
                out[key], i = block(i, indent)
            else:
                out[key] = ""
        return out, i

    return block(0, lines[0][0])[0] if lines else {}


def load_profile(root):
    path = root / "pipeline.yaml"
    notes, given = [], {}
    if path.is_file():
        try:
            given = parse_yaml(path.read_text(encoding="utf-8"))
            if not isinstance(given, dict):
                given = {}
        except Exception as exc:  # a broken profile must not hide the status
            notes.append(f"pipeline.yaml could not be read ({exc}); defaults used")
    else:
        notes.append("no pipeline.yaml: defaults used; /setup-product-pipeline writes one")
    profile = dict(DEFAULTS)
    for key, value in given.items():
        if isinstance(DEFAULTS.get(key), dict) and isinstance(value, dict):
            profile[key] = {**DEFAULTS[key], **value}
        else:
            profile[key] = value
    docs = profile.get("user-docs")
    audiences = docs.get("audiences") if isinstance(docs, dict) else None
    if not isinstance(audiences, dict) or not audiences:  # no key, or no audience named: the built-in two
        audiences = DEFAULTS["user-docs"]["audiences"]
    profile["_audiences"] = [str(a) for a in audiences]
    if not isinstance(profile["downstream"], list):
        profile["downstream"] = [profile["downstream"]] if profile["downstream"] else []
    states = FIXED_STATES + [s for s in profile["downstream"] if s not in FIXED_STATES]
    for marker in MARKERS:
        if profile.get(marker) not in states:
            if marker in given:
                notes.append(f"profile error: {marker} names '{profile.get(marker)}', which is not a state")
            else:
                notes.append(f"{marker} is not set in the profile and its default is not one of the states")
            profile[marker] = None
    profile["_states"] = states
    profile["_given"] = given
    profile["_notes"] = notes
    profile["_checks"] = profile_checks(root, profile) if path.is_file() else []
    notes.extend(f"profile check {c['name']}: {c['text']}; protects: {c['protects']}; to proceed: {c['proceed']}" for c in profile["_checks"])
    return profile


# ---------- profile coherence checks (same shape as move_checks; D-02) ----------

def profile_checks(root, profile, bump=False):
    """The failed coherence checks of pipeline.yaml: [{name, kind, text, protects, proceed}]. Writes nothing."""
    given, states, failed = profile.get("_given") or {}, profile["_states"], []

    def fail(name, text, protects, proceed):
        failed.append({"name": name, "kind": "script", "text": text, "protects": protects, "proceed": proceed})

    edit = "edit pipeline.yaml, or /setup-product-pipeline"
    tf, bs, th = (profile.get(m) for m in MARKERS)
    if tf and bs and th:
        pos = states.index
        if pos(bs) < pos("finished"):
            fail("build-state", f"build-state '{bs}' is before `finished`", "a spec is built only once it is finished", edit)
        elif pos(th) <= pos(bs):
            fail("marker-order", f"truth-handover '{th}' is not after build-state '{bs}': the spec freezes before it is built",
                 "a build needs a spec that is still open to repair", edit)
        elif pos(tf) > pos(bs):
            fail("marker-order", f"tracking-from '{tf}' is after build-state '{bs}'", "the changelog covers the build", edit)
    for key in given:
        if key not in PROFILE_KEYS and key not in IGNORED_KEYS:
            fail("unknown-key", f"key '{key}' is not in the Keys table of PROFILE.md", "an unknown key is read by no skill", f"remove '{key}' from pipeline.yaml")
    text = ""
    try:
        text = (root / "pipeline.yaml").read_text(encoding="utf-8")
    except OSError:
        pass
    left = sorted({m for line in text.splitlines() for m in re.findall(r"<[^<>\n]+>", _strip_comment(line))})
    agents = root / "docs" / "agents"
    for md in sorted(agents.glob("*.md")) if agents.is_dir() else []:
        left += [f"{md.name}: {m}" for m in sorted(set(re.findall(r"<[A-Z][A-Z0-9_]*>", read(md))))]
    if left:
        fail("placeholders", "unresolved placeholder(s): " + ", ".join(left), "a placeholder is no setting", "/setup-product-pipeline fills them")
    tracker = str(profile.get("issue-tracker"))
    if tracker in ("github", "gitlab"):
        r = subprocess.run(["git", "-C", str(root), "remote"], capture_output=True, text=True)
        if r.returncode or not r.stdout.strip():
            fail("tracker-remote", f"issue-tracker is '{tracker}' but the repo has no git remote", "tickets cannot reach the tracker", f"add the remote, or set issue-tracker: local")
    wc, docs, base = profile.get("write-code"), profile.get("docs") or {}, profile.get("tech-documentation") or {}
    writes = isinstance(wc, dict)
    if isinstance(docs, dict) and docs.get("kept-current-by") == "builder" and not writes:
        fail("no-performer", "docs.kept-current-by is builder but write-code is off: no build step runs", "permanent docs get no writer", "set write-code, or docs.kept-current-by: pm")
    if isinstance(docs, dict) and docs.get("home") == "code-repo" and not (writes and wc.get("repo")):
        fail("no-performer", "docs.home is code-repo but write-code.repo is not set", "the docs have no home", "set write-code.repo, or docs.home: workspace")
    if writes and not wc.get("repo"):
        fail("no-performer", "write-code is a map without repo", "the write-code skills have no checkout to work in", "set write-code.repo")
    if isinstance(profile.get("publish"), dict) and profile["publish"].get("wiki") == "on" and not (root / "docs/agents/publish.md").is_file():
        fail("no-performer", "publish.wiki is on but docs/agents/publish.md is missing", "nothing says how to publish", "/setup-product-pipeline")
    for state in (profile.get("gates") or {}) if isinstance(profile.get("gates"), dict) else []:
        if state not in states:
            fail("gate-state", f"gate for '{state}', which is not a state", "a gate on no state is never asked", edit)
    rc = root / "scripts" / "release-check.py"
    if bump and rc.is_file():  # slow (git): only the `profile` mode
        r = subprocess.run([sys.executable, str(rc), "--repo", str(root)], capture_output=True, text=True)
        for line in r.stdout.splitlines():
            if line.startswith("problem:") and "bump" in line:
                fail("version-bump", line[len("problem:"):].strip(), "a changed skill reaches users under its old version", "./scripts/versions.sh")
    return failed


# ---------- file helpers ----------

class Times:
    """Last change of a file: commit time when tracked and unchanged, else mtime."""

    def __init__(self, root):
        self.root, self.commit = root, {}
        dirty = set()
        try:
            top = subprocess.run(["git", "-C", str(root), "rev-parse", "--show-toplevel"],
                                 capture_output=True, text=True, timeout=20)
            if top.returncode != 0:
                return
            top_dir = Path(top.stdout.strip())
            st = subprocess.run(["git", "-C", str(root), "status", "--porcelain", "--", "."],
                                capture_output=True, text=True, timeout=30)
            for line in st.stdout.splitlines():
                dirty.add(line[3:].split(" -> ")[-1].strip('"'))
            log = subprocess.run(["git", "-C", str(root), "log", "--format=@%ct", "--name-only", "--", "."],
                                 capture_output=True, text=True, timeout=60)
            stamp = None
            for line in log.stdout.splitlines():
                if line.startswith("@"):
                    stamp = int(line[1:])
                elif line and line not in dirty:
                    self.commit.setdefault((top_dir / line).resolve(), stamp)
        except (OSError, subprocess.SubprocessError):
            self.commit = {}

    def of(self, path):
        path = Path(path)
        if not path.exists():
            return None
        return self.commit.get(path.resolve()) or int(path.stat().st_mtime)

    def committed(self, path):
        """True when of() answers with a commit time, which is only an upper bound of the change."""
        return bool(self.commit.get(Path(path).resolve()))


def day(ts):
    return datetime.date.fromtimestamp(ts).isoformat() if ts else None


def stamp_of(ts, spec=None):
    """A file time, as precise as the spec's own timestamp allows comparing."""
    if not ts:
        return "?"
    if spec and spec["source"] == "header" and spec["minute"] is None:
        return day(ts)
    return datetime.datetime.fromtimestamp(ts).strftime("%Y-%m-%d %H:%M")


def read(path):
    try:
        return Path(path).read_text(encoding="utf-8", errors="replace")
    except OSError:
        return ""


def header(text):
    """Title and the `Key: value` lines before the first `##` heading."""
    title, fields = "", {}
    for line in text.splitlines():
        if line.startswith("## "):
            break
        if line.startswith("# ") and not title:
            title = line[2:].strip()
        m = re.match(r"^([A-Z][A-Za-z -]+):\s*(.*)$", line)
        if m:
            fields[m.group(1).strip().lower()] = m.group(2).strip()
    return title, fields


def section(text, name):
    out, inside = [], False
    for line in text.splitlines():
        if line.startswith("## "):
            inside = line[3:].strip().lower() == name.lower()
            continue
        if inside:
            out.append(line)
    return "\n".join(out)


def table(text):
    rows, head = [], None
    for line in text.splitlines():
        line = line.strip()
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip("|").split("|")]
        if all(re.fullmatch(r":?-+:?", c) for c in cells if c) and head:
            continue
        if head is None:
            head = [c.lower() for c in cells]
        else:
            rows.append(dict(zip(head, cells)))
    return rows


def targets_of(value):
    return [t.strip().lower() for t in re.split(r"[·,;]", value or "") if t.strip()]


def has_target(value, wanted):
    return not wanted or re.sub(r"\s+", " ", wanted.strip().lower()) in [re.sub(r"\s+", " ", t) for t in targets_of(value)]


def banded_files(collection):
    """`*.md` exactly one band below a collection, by filename across bands; flat files invisible."""
    return sorted((p for band in BANDS for p in (collection / band).glob("*.md") if p.is_file()),
                  key=lambda p: p.name)


def feature_band(state, states, handover):
    """The band a feature's `State:` derives: closed at the profile's truth-handover state, open before it; None for an unknown state."""
    return ("closed" if state == handover else "open") if state in states else None


# ---------- spec header, ideas ----------

def spec_info(path, times):
    """The spec's own timestamp: its `Generated` line; file time only without one."""
    if not Path(path).is_file():
        return None
    head = re.split(r"^## ", read(path), maxsplit=1, flags=re.M)[0]
    file_time = times.of(path)
    gen, true = GENERATED.search(head), TRUE_AS_OF.search(head)
    info = {"file_time": file_time, "true_as_of": true.group(1) if true else None,
            "date": None, "minute": None}
    if gen:
        info["date"] = gen.group(1)
        if gen.group(2):
            info["stamp"], info["source"] = f"{gen.group(1)} {gen.group(2).zfill(5)}", "header"
            try:
                info["minute"] = datetime.datetime.strptime(info["stamp"], "%Y-%m-%d %H:%M").timestamp()
            except ValueError:
                info["minute"] = None
        else:
            info["stamp"], info["source"] = gen.group(1), "header"
    else:
        info["stamp"], info["source"] = day(file_time), "file time"
    info["label"] = (f"generated {info['stamp']}" if gen else f"{info['stamp']}, file time: no Generated line")
    return info


def squash(value):
    return " ".join((value or "").split())


def changed_after_spec(ticket, spec, times):
    """'yes', 'no', or 'same-day' (spec dated to the day only: the files cannot tell).

    The rule "resolved newer than the spec" is owned by wayfinder/STATE.md, "Rules owned here"; this is its one implementation.
    """
    done = ticket.get("resolved_at")
    if done:
        # the decision ticket's own Resolved: line beats any file or commit time
        if spec["source"] == "file time":
            return "yes" if done.timestamp() > (spec["file_time"] or 0) else "no"
        if spec["minute"] is not None:
            return "yes" if done.timestamp() > spec["minute"] else "no"
        if done.date().isoformat() > spec["date"]:
            return "yes"
        return "same-day" if done.date().isoformat() == spec["date"] else "no"
    changed = ticket["changed"]
    if not changed:
        return "no"
    file_time = spec["file_time"] or 0
    # a commit time is only an upper bound of the change: a spec committed with or after it may hold it
    if times.committed(ticket["path"]) and changed <= file_time:
        return "no"
    if spec["source"] == "file time":
        return "yes" if changed > file_time else "no"
    if spec["minute"] is not None:
        return "yes" if changed >= spec["minute"] + 60 else "no"
    if day(changed) > spec["date"]:
        return "yes"
    return "same-day" if day(changed) == spec["date"] and changed > file_time else "no"


def id_regex(profile):
    pattern = str(profile.get("id-pattern") or DEFAULTS["id-pattern"])
    return r"\d+".join(re.escape(p) for p in pattern.split("{n}"))


def read_ideas(root, profile):
    fid_re = id_regex(profile)
    is_feature = re.compile(rf"^{fid_re}(?![\w-])", re.I)
    types = profile.get("target-types") if isinstance(profile.get("target-types"), dict) else {}
    feature_types = {str(profile.get("feature-word") or "feature").lower(), "feature"}
    feature_types |= {str(k).lower() for k, v in types.items() if isinstance(v, dict) and v.get("route") == "existing-feature"}
    ideas = []
    paths = banded_files(root / "ideas")
    for path in paths:
        text = read(path)
        title, f = header(text)
        demand = [r for r in table(section(text, "Demand")) if DATE.search(" ".join(r.values()))]
        who = [r.get("who", "").strip() for r in demand]
        follow = None
        for line in section(text, "Triage notes").splitlines():
            if re.search(r"follow[- ]?up", line, re.I) and DATE.search(line):
                follow = DATE.search(line).group(0)
        points = {}
        for m in re.finditer(rf"(?<![\w-]){fid_re}(?![\w-])", f.get("related to", ""), re.I):
            points.setdefault(m.group(0).upper(), []).append("Related to")
        for t in targets_of(f.get("targets", "")):
            kind, _, value = t.partition(":")
            if kind.strip() in feature_types and re.fullmatch(fid_re, value.strip(), re.I):
                points.setdefault(value.strip().upper(), []).append(f"target {kind.strip()}")
        num = re.match(r"(\d+)", path.name)
        ideas.append({"file": f"ideas/{path.parent.name}/{path.name}", "number": num.group(1) if num else path.stem, "title": title,
                      "band": path.parent.name, "expected_band": IDEA_BAND.get((f.get("status") or "needs-triage").lower()),
                      "status": (f.get("status") or "needs-triage").lower(),
                      "scope": f.get("scope", ""), "targets": f.get("targets", ""), "picked_up_by": f.get("picked up by", ""),
                      "related_to": f.get("related to", ""), "points_at": points,
                      "demand": len(demand),
                      "reporters": len({w.lower() for w in who if w and not is_feature.match(w)}),
                      "from_features": sorted({w for w in who if is_feature.match(w)}),
                      "newest": max((DATE.search(" ".join(r.values())).group(0) for r in demand), default=""),
                      "follow_up": follow})
    return ideas


def ideas_status(ideas, wanted, today):
    ideas = [i for i in ideas if has_target(i["targets"], wanted)]
    counts = {}
    for i in ideas:
        counts[i["status"]] = counts.get(i["status"], 0) + 1
    backlog = sorted((i for i in ideas if i["status"] == "ready"),
                     key=lambda i: (i["demand"], i["reporters"], i["newest"]), reverse=True)
    overdue = [i for i in ideas if i["status"] == "needs-info" and i["follow_up"] and i["follow_up"] <= today]
    mismatches = [{"text": f"band mismatch: idea {i['title'] or i['number']} sits in ideas/{i['band']}/ "
                           f"but Status: {i['status']} derives ideas/{i['expected_band']}/",
                   "command": "/triage", "file": i["file"], "number": i["number"], "status": i["status"],
                   "band": i["band"], "expected_band": i["expected_band"]}
                  for i in ideas if i.get("expected_band") and i.get("band") != i["expected_band"]]
    # picked up in full by a feature: the idea is selected and filed under closed/ (part keeps it open)
    mismatches += [{"text": f"band mismatch: idea {i['title'] or i['number']} is picked up in full ({i['picked_up_by']}) "
                            f"but sits in ideas/{i['band']}/ with Status: {i['status']}; it derives ideas/closed/",
                    "command": "/triage", "file": i["file"], "number": i["number"], "status": i["status"],
                    "band": i["band"], "expected_band": "closed"}
                   for i in ideas if i.get("band") == "open" and re.search(r"\(full\)", i.get("picked_up_by", ""), re.I)
                   and i.get("expected_band") == "open"]
    return {"counts": counts, "needs_triage": [i for i in ideas if i["status"] == "needs-triage"],
            "backlog": backlog, "needs_info_overdue": overdue, "band_mismatches": mismatches}


# ---------- feature ----------

def parse_stamp(text):
    """A `Resolved:` value as (moment, has_minute, stamp as written); a date alone reads as its day's end."""
    m = re.match(r"\s*(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}:\d{2}))?", text or "")
    if not m:
        return None, False, ""
    stamp = f"{m.group(1)} {m.group(2)}" if m.group(2) else m.group(1)
    try:
        return datetime.datetime.strptime(f"{m.group(1)} {m.group(2) or '23:59'}", "%Y-%m-%d %H:%M"), bool(m.group(2)), stamp
    except ValueError:
        return None, False, stamp


def _claims(value, default_feature):
    """`D-11 · F-01 D-02` → [(feature, decision id)] upper-cased; a qualified claim parses whole, never as two bare ids."""
    out = []
    for seg in (value or "").split("·"):
        seg = seg.strip().strip("`").rstrip(".,;")
        if not seg:
            continue
        m = re.match(r"^([A-Za-z]+-\d+)\s+([A-Za-z]+-\d+)$", seg)
        if m:
            out.append((m.group(1).upper(), m.group(2).upper()))
            continue
        m = re.match(r"^([A-Za-z]+-\d+)$", seg)
        if m and default_feature:
            out.append((default_feature.upper(), m.group(1).upper()))
    return out


def _superseded_by(value, feature):
    """`D-01 → D-22 · D-02 → F-03 D-01` → {(old feature, old id): (successor feature, successor id)}."""
    out = {}
    for seg in (value or "").split("·"):
        old_s, sep, new_s = seg.partition("→")
        if not sep:
            old_s, sep, new_s = seg.partition("->")
        if not sep:
            continue
        old, new = _claims(old_s, feature), _claims(new_s, feature)
        if old and new:
            out[old[0]] = new[0]
    return out


def _stamp_ahead(moment, has_minute, stamp, run_at):
    """A minute-precision stamp ahead of the run moment; a date alone compares at day grain."""
    if not run_at:
        return False
    if has_minute:
        return moment is not None and moment.timestamp() > run_at.timestamp()
    return bool(stamp) and stamp[:10] > run_at.date().isoformat()


def _spec_ahead(spec, run_at):
    """The spec's Generated stamp reads ahead of the run moment."""
    if not spec:
        return False
    moment = datetime.datetime.fromtimestamp(spec["minute"]) if spec["minute"] is not None else None
    return _stamp_ahead(moment, spec["minute"] is not None, spec["date"] or "", run_at)


def _ticket_ahead(ticket, run_at):
    """A settled decision ticket's Resolved: stamp reads ahead of the run moment."""
    return _stamp_ahead(ticket.get("resolved_at"), bool(ticket.get("resolved_has_minute")),
                        ticket.get("resolved_stamp") or "", run_at)


def _ahead_lists(spec, in_spec, run_at):
    """(spec ahead?, ahead settled decision tickets) — both computed whatever the other stamp reads."""
    return _spec_ahead(spec, run_at), [t for t in in_spec if _ticket_ahead(t, run_at)]


def _report_ahead_stamps(add, unknown, spec, spec_ahead, ahead_tickets, in_spec, run_at):
    if spec_ahead:
        add(unknown, f"spec Generated {spec['stamp']} is ahead of this status run ({run_at:%Y-%m-%d %H:%M}): "
                     f"whether the spec holds {len(in_spec)} settled decision ticket(s) is not derivable")
    for ticket in ahead_tickets:
        add(unknown, f"decision ticket {ticket['number']} {ticket['title']} Resolved: {ticket['resolved_stamp']} is ahead of this status run "
                     f"({run_at:%Y-%m-%d %H:%M}): whether the spec holds it is not derivable")


def read_tickets(folder, times):
    tickets = []
    for path in banded_files(folder / "tickets"):
        text = read(path)
        title, f = header(text)
        m = re.match(r"(\d+)", path.name)
        resolved_at, resolved_minute, resolved_stamp = parse_stamp(f.get("resolved", ""))
        answer = section(text, "Answer")
        tickets.append({
            "number": m.group(1) if m else path.stem,
            "title": re.sub(r"^\d+\s+", "", title) or path.stem,
            "file": f"tickets/{path.parent.name}/{path.name}",
            "band": path.parent.name,
            "path": path,
            "type": (f.get("type") or "grilling").lower(),
            "origin": (f.get("origin") or "").lower(),
            "driver": f.get("driver", ""),
            "blocked_by": re.findall(r"\d+", f.get("blocked by", "")),
            "status": (f.get("status") or "open").lower(),
            "expected_band": TICKET_BAND.get((f.get("status") or "open").lower()),
            "changed": times.of(path),
            "resolved_at": resolved_at, "resolved_has_minute": resolved_minute, "resolved_stamp": resolved_stamp,
            "taken_over": bool(re.search(r"^\s*Taken over:", section(text, "Context"), re.M)),
            "superseded_by_map": _superseded_by(f.get("superseded by", ""), folder.name),
            "supersedes_claims": _claims(f.get("supersedes", ""), folder.name),
            "answer_ids": [i.upper() for i in ANSWER_ID.findall(answer)],
            "marker_ids": [i.upper() for i in re.findall(r"^\s*-\s*([A-Za-z]+-\d+):\s*no reason recorded", answer, re.M | re.I)],
            "record_ids": [i.upper() for i in re.findall(r"^\s*-\s*([A-Za-z]+-\d+):\s*answered from the record", answer, re.M | re.I)],
        })
    return tickets


def read_reasons(folder):
    """The entries of reasons.md: id, active or not, topics, meta line; and every id that has a heading.

    Also the trail claims: the heading's successor and the meta `supersedes`. REASON_HEAD reads the
    meta from the line after the heading only, so both are taken from the whole entry block instead
    (a blank line after a heading must not silently drop them)."""
    text = read(folder / "reasons.md")
    fid = folder.name
    entries = []
    heads = list(REASON_HEAD.finditer(text))
    for i, m in enumerate(heads):
        meta = m.group(4) or ""
        block = text[m.start():heads[i + 1].start() if i + 1 < len(heads) else len(text)]
        topics = re.search(r"\btopics:\s*(.*)$", meta, re.I) or re.search(r"\btopics:\s*([^\n]*)", block, re.I)
        supersedes = []
        for line in block.splitlines()[1:]:
            sm = re.search(r"\bsupersedes\s+([^·\n]+)", line)
            if sm:
                supersedes = _claims(sm.group(1), fid)
                break
            if line.startswith("- "):
                break
        succ = None
        hm = re.match(r"superseded by\s+(.+)$", m.group(3), re.I)
        if hm:
            found = _claims(hm.group(1), fid)
            succ = found[0] if found else None
        entries.append({"id": m.group(1).upper(), "active": m.group(3).lower().startswith("active"), "meta": meta,
                        "supersedes": supersedes, "superseded_by": succ,
                        "topics": [t.strip().lower() for t in re.split(r"[,;]", topics.group(1).split("·")[0]) if t.strip()]
                        if topics else []})
    return entries, {i.upper() for i in REASON_ID.findall(text)}


def feature_folders(root):
    """Feature folders at features/<band>/<ID>/ (open and closed), sorted by numeric id across bands."""
    folders = [p for band in BANDS for p in (root / "features" / band).glob("*") if p.is_dir()]
    return sorted(folders, key=lambda p: ([int(n) for n in re.findall(r"\d+", p.name)] or [0], p.parent.name, p.name))


def trail_index(root, times):
    """Every superseded pair in the workspace, from structured claims only (headers, entry meta/headings).

    Prose, comments and map lines are never parsed: a pair recorded only there is legacy and stays
    silent. A `Supersedes:` header claim is ticket-level, so it corroborates the pair whose
    successor id that decision ticket holds; a claim matching no pair is checked on its own.
    """
    feats = {}
    for folder in feature_folders(root):
        fid = folder.name.upper()
        _, head = header(read(folder / "map.md"))
        tickets = read_tickets(folder, times)
        reasons, _ = read_reasons(folder)
        feats[fid] = {"folder": folder, "frozen": bool(head.get("frozen")), "tickets": tickets,
                      "reasons": reasons, "entry_ids": {r["id"] for r in reasons}}
    by_decision = {}
    for fid, f in feats.items():
        for t in f["tickets"]:
            for did in t["answer_ids"]:
                by_decision.setdefault((fid, did), t)
    pairs = {}

    def pair(old, new):
        return pairs.setdefault((old, new), {"old": old, "new": new, "sources": set()})

    for fid, f in feats.items():
        for t in f["tickets"]:
            for old, new in t["superseded_by_map"].items():
                pair(old, new)["sources"].add("old_header")
        for r in f["reasons"]:
            if r["superseded_by"]:
                pair((fid, r["id"]), r["superseded_by"])["sources"].add("old_heading")
            for old in r["supersedes"]:
                pair(old, (fid, r["id"]))["sources"].add("new_meta")
    unmatched = []
    for fid, f in feats.items():
        for t in f["tickets"]:
            for old in t["supersedes_claims"]:
                matched = [p for p in pairs.values()
                           if p["old"] == old and p["new"][0] == fid and p["new"][1] in t["answer_ids"]]
                if matched:
                    for p in matched:
                        p["sources"].add("new_header")
                else:
                    unmatched.append({"feature": fid, "ticket": t, "old": old})
    out = []
    for p in pairs.values():
        old_f, old_id = p["old"]
        new_f, new_id = p["new"]
        p["old_ticket"] = by_decision.get(p["old"])
        p["old_frozen"] = feats.get(old_f, {}).get("frozen", False)
        p["new_entry"] = new_id in feats.get(new_f, {}).get("entry_ids", set())
        p["old_entry"] = old_id in feats.get(old_f, {}).get("entry_ids", set())
        missing, owners = [], []

        def own(feat_id):
            if feat_id not in owners:
                owners.append(feat_id)

        if not p["old_frozen"] and "old_header" not in p["sources"]:
            missing.append("the `Superseded by:` mapping on the old decision ticket")
            own(old_f)
        if "new_header" not in p["sources"]:
            missing.append("the reciprocal `Supersedes:` claim on the new decision ticket")
            own(new_f)
        if p["new_entry"] and "new_meta" not in p["sources"]:
            missing.append("the `supersedes` meta on the new entry")
            own(new_f)
        if p["old_entry"] and not p["old_frozen"] and "old_heading" not in p["sources"]:
            missing.append("the `superseded by` heading on the old entry")
            own(old_f)
        if p["old"] not in by_decision:
            missing.append(f"the target {old_f} {old_id} exists in no Answer of {old_f}")
            own(old_f)
        if p["new"] not in by_decision:
            missing.append(f"the successor {new_f} {new_id} exists in no Answer of {new_f}")
            own(new_f)
        p["missing"] = missing
        p["report_feature"] = next((o for o in owners if o in feats), owners[0] if owners else None)
        out.append(p)
    return {"features": feats, "by_decision": by_decision, "pairs": out, "unmatched": unmatched}


def _report_trail(trail, this_fid, act, add):
    """Act now items for the superseded trail, added directly even on a frozen feature.

    A cross-feature pair is reported once, in the feature owning the missing side (its report_feature; a
    claim-only pair's missing mapping lives on the old side), with that feature's command. An unresolved
    claim is reported in the claiming feature."""
    for pair in trail["pairs"]:
        if not pair["missing"] or pair.get("report_feature") != this_fid:
            continue
        old_t = pair["old_ticket"]
        where = (f"old decision ticket {old_t['number']} {old_t['title']}"
                 if old_t else f"no decision ticket in {pair['old'][0]} holds {pair['old'][1]}")
        pair_txt = (f"{pair['old'][0]} {pair['old'][1]} → {pair['new'][0]} {pair['new'][1]}"
                    if pair["old"][0] != pair["new"][0] else f"{pair['old'][1]} → {pair['new'][1]}")
        add(act, f"superseded trail incomplete: {pair_txt} ({where} in {pair['old'][0]}): "
                 f"missing {'; '.join(pair['missing'])}", f"/wayfinder {this_fid}")
    for claim in trail["unmatched"]:
        ticket, old_f, old_id, claiming_f = claim["ticket"], claim["old"][0], claim["old"][1], claim["feature"]
        target = trail["by_decision"].get(claim["old"])
        if not target:
            if claiming_f != this_fid:
                continue
            claim_txt = f"{old_f} {old_id}" if old_f != this_fid else old_id
            add(act, f"unresolved `Supersedes:` claim: decision ticket {ticket['number']} {ticket['title']} claims {claim_txt} "
                     f"but {claim_txt} exists in no Answer of {old_f}", f"/wayfinder {this_fid}")
        elif not trail["features"][old_f]["frozen"] and old_f == this_fid:
            cross = old_f != claiming_f
            successor = ", ".join(f"{claiming_f} {i}" if cross else i for i in ticket["answer_ids"]) or "(no successor id in its Answer)"
            old_txt = f"{old_f} {old_id}" if cross else old_id
            add(act, f"one-sided `Supersedes:` claim: {old_txt} → {successor} — decision ticket {ticket['number']} {ticket['title']} "
                     f"in {claiming_f} claims {old_txt} (successor {successor}) "
                     f"(old decision ticket {target['number']} {target['title']} in {old_f}) with no `Superseded by:` "
                     f"mapping, entry meta or heading naming a successor there", f"/wayfinder {this_fid}")


def interaction_line(value):
    """The map's `Interaction spec:` value → (required, pages, value when it is neither `required` nor `none`)."""
    value = squash(value)
    first = value.split("·")[0].strip().lower()
    pages = re.search(r"pages:\s*(.*)$", value, re.I)
    pages = [p.strip() for p in re.split(r"[,·]", pages.group(1)) if p.strip()] if pages else []
    if first.split(" ")[0] == "required":
        return True, pages, None
    return False, [], None if first in ("", "none") else value


def bullets(text):
    """The content lines of a section: its bullets, or its plain lines when it has none; comments dropped."""
    lines = [l.strip() for l in re.sub(r"<!--.*?-->", "", text, flags=re.S).splitlines() if l.strip()]
    items = [re.sub(r"^[-*]\s+", "", l) for l in lines if re.match(r"[-*]\s+", l)]
    return [i for i in (items or [l for l in lines if not l.startswith("#")]) if not NO_ITEM.match(i)]


def feature_status(folder, profile, times, root, ideas=(), run_at=None, trail=None):
    fid = folder.name
    run_at = run_at or datetime.datetime.now()
    states = profile["_states"]
    map_text = read(folder / "map.md")
    title, head = header(map_text)
    state = head.get("state", "").lower()
    out = {"id": fid, "title": re.sub(rf"^{re.escape(fid)}\s*", "", title), "state": state or None,
           "frozen": head.get("frozen") or None,
           "targets": head.get("targets", ""), "spec_issue": head.get("spec issue") or None,
           "wiki_page": head.get("wiki page") or None,
           "spec_weight": "light" if head.get("spec weight", "").lower().startswith("light") else "full",
           "act": [], "optional": [], "waiting": [], "leftover": [], "related_ideas": [], "unknown": [], "facts": []}
    act, optional, waiting, leftover, unknown, facts = (out[k] for k in ("act", "optional", "waiting", "leftover", "unknown", "facts"))
    frozen = bool(out["frozen"])

    def add(bucket, text, command=None):
        bucket.append({"text": text, "command": command})

    def todo(bucket, text, command=None):
        """Something a skill repairs; on a frozen feature a leftover, without a command."""
        if frozen:
            add(leftover, text)
        else:
            add(bucket, text, command)

    # ideas pointing at this feature
    for i in ideas:
        how = i["points_at"].get(fid.upper())
        if how and i["status"] not in IDEA_EXITS:
            out["related_ideas"].append({"text": f"{i['title']} ({i['status']}; {', '.join(how)})", "file": i["file"],
                                         "status": i["status"],
                                         "command": "/triage" if i["status"] in ("needs-triage", "needs-info") else None})

    if not map_text:
        add(act, "no map.md in the feature folder", f"/wayfinder {fid}")
        return out
    if state not in states:
        add(act, f"State '{state}' on the map is not a state of the profile ({', '.join(states)})", f"/wayfinder {fid}")
        pos = -1
    else:
        pos = states.index(state)

    def at_or_past(marker):
        name = profile.get(marker)
        return name is not None and pos >= states.index(name)

    out["tracked"] = at_or_past("tracking-from")
    out["in_build"] = at_or_past("build-state")

    # Band mismatches (D-11, D-22): reported, never moved here; add() directly, also when frozen.
    feature_expected = feature_band(state, states, profile.get("truth-handover"))
    if feature_expected and folder.parent.name in BANDS and folder.parent.name != feature_expected:
        add(act, f"band mismatch: feature {fid} sits in features/{folder.parent.name}/ but State: {state} "
                 f"derives features/{feature_expected}/", f"/wayfinder {fid}")

    # decision tickets
    tickets = read_tickets(folder, times)
    settled = {t["number"] for t in tickets if t["status"] in SETTLED}
    open_ = [t for t in tickets if t["status"] == "open"]
    frontier = [t for t in open_ if all(b.zfill(2) in settled or b in settled for b in t["blocked_by"])]
    blocked = [t for t in open_ if t not in frontier]
    claimed = [t for t in tickets if t["status"] == "claimed"]
    resolved = [t for t in tickets if t["status"] == "resolved"]
    in_spec = [t for t in tickets if t["status"] in SETTLED]  # an exclusion changes the spec's Out of Scope
    out["tickets"] = {"open": len(open_), "claimed": len(claimed), "blocked": len(blocked),
                      "resolved": len(resolved), "out_of_scope": sum(t["status"] == "out-of-scope" for t in tickets),
                      "frontier": [f"{t['number']} {t['title']} ({t['type']})" for t in frontier]}
    out["tickets"]["stale_claimed"] = [t["number"] for t in claimed if t["changed"] and run_at.timestamp() - t["changed"] > STALE_CLAIM_DAYS * 86400]
    # a check run's `Tickets:` list against the ticket folder (check/RUN-RECORD.md): a number with no file is drift
    on_disk = {t["number"].zfill(2) for t in tickets}
    drift = []
    for rec in sorted((folder / "material").glob("check-*.md")):
        listed = TICKETS_LINE.search(read(rec))
        for n in re.findall(r"\d+", listed.group(1) if listed else ""):
            if n.zfill(2) not in on_disk:
                drift.append(f"{rec.stem} lists {n.zfill(2)}")
    out["check_ticket_drift"] = drift
    out["validate_lines"] = max((len(re.findall(r"^\s*[-*]\s+\S", read(v), re.M)) for v in (folder / "material").glob("validate-*.md")), default=0)
    label = lambda ts: ", ".join(f"{t['number']} {t['title']}" for t in ts)
    # The claiming/resolving session's skill cannot be derived from the files; /wayfinder owns map and tickets.
    for t in tickets:
        if t.get("expected_band") and t["band"] != t["expected_band"]:
            add(act, f"band mismatch: decision ticket {t['number']} {t['title']} sits in tickets/{t['band']}/ "
                     f"but Status: {t['status']} derives tickets/{t['expected_band']}/", f"/wayfinder {fid}")

    spec = spec_info(folder / f"{fid}-spec.md", times)
    out["spec"] = spec["stamp"] if spec else None
    out["spec_source"] = spec["source"] if spec else None
    out["spec_label"] = spec["label"] if spec else None
    out["true_as_of"] = spec["true_as_of"] if spec else None

    if frozen:
        facts.append(f"frozen on {out['frozen']}: the code is the source of truth; no ticket is filed here")
        add(optional, "a later wish for this feature is a new idea linked to it", "/triage")
        if open_ or claimed:
            add(unknown, f"{len(open_) + len(claimed)} decision ticket(s) still open on a frozen feature: {label(open_ + claimed)}")
        if not spec:
            add(act, "frozen without a spec file; the last run renders it with the frozen header", f"/to-spec {fid}")
        elif not spec["true_as_of"]:
            add(act, f"spec lacks the frozen header (`True as of {out['frozen']}; …`) although the map says Frozen", f"/to-spec {fid}")
        # fold condition: pipeline-rules/LIFECYCLE.md, "Source of truth", at the handover (the one home)
        base = profile["tech-documentation"]
        if base.get("use") == "on" and base.get("kept-current-by") == "spec":
            tag = f"[spec: {fid}"
            bdir = tech_documentation_dir(root, profile)
            folded = any(tag in read(p) for p in bdir.rglob("*.md")) if bdir.is_dir() else False
            if not folded:
                add(act, "spec facts are not folded into the tech-documentation yet", f"/documentation fold {fid}")
    else:
        # what can be worked now
        if not tickets and pos <= states.index("specification"):
            add(act, "map has no decision tickets yet", f"/wayfinder {fid}")
        grill = [t for t in frontier if t["type"] == "grilling"]
        other = [t for t in frontier if t["type"] != "grilling"]
        if grill:
            add(act, f"{len(grill)} decision ticket(s) on the frontier to grill: {label(grill)}", f"/grill-with-docs {fid}")
        if other:
            kinds = ", ".join(f"{t['number']} {t['title']} ({t['type']}, {t['driver'] or 'driver not set'})" for t in other)
            add(act, f"{len(other)} decision ticket(s) on the frontier of another type: {kinds}", f"/wayfinder {fid}")
        reviews = [t for t in open_ + claimed if t["origin"] == "review"]
        if reviews:
            facts.append(f"{len(reviews)} open review remark(s): {label(reviews)}")
        for t in claimed:
            add(waiting, f"decision ticket {t['number']} {t['title']} is claimed (changed {day(t['changed'])})")
        for t in blocked:
            missing = [b for b in t["blocked_by"] if b.zfill(2) not in settled and b not in settled]
            add(waiting, f"decision ticket {t['number']} {t['title']} is blocked by {', '.join(missing)}")

    fog = bullets(section(map_text, "Not yet specified"))
    out["not_yet_specified"] = fog
    if fog:
        shown = "; ".join(fog[:3]) + (f"; … {len(fog) - 3} more" if len(fog) > 3 else "")
        todo(optional, f"{len(fog)} item(s) under Not yet specified on the map: {shown}", f"/wayfinder {fid}")

    # spec
    stale, spec_ahead, ahead_tickets, stamp_ahead = False, False, [], False
    if not spec:
        if not frozen and in_spec and not open_ and not claimed:
            add(act, "every decision ticket is settled and there is no spec yet", f"/to-spec {fid}")
        elif not frozen and in_spec:
            add(optional, "no spec yet; a draft can be generated from what is settled so far", f"/to-spec {fid}")
    else:
        # a stamp ahead of this run reads unknown, never current or unchanged, each ahead stamp named
        spec_ahead, ahead_tickets = _ahead_lists(spec, in_spec, run_at)
        stamp_ahead = spec_ahead or bool(ahead_tickets)
        _report_ahead_stamps(add, unknown, spec, spec_ahead, ahead_tickets, in_spec, run_at)
        verdicts = [(t, changed_after_spec(t, spec, times)) for t in in_spec
                    if not spec_ahead and t not in ahead_tickets]
        newer = [t for t, v in verdicts if v == "yes"]
        same_day = [t for t, v in verdicts if v == "same-day"]
        # the time that decided: the ticket's own Resolved: line, else its file or commit time
        when = lambda t: stamp_of(t["resolved_at"].timestamp() if t["resolved_at"] else t["changed"], spec)
        tell = lambda ts: ", ".join(f"{t['number']} ({t['status']}, changed {when(t)})" for t in ts)
        if newer:
            stale = True
            out["spec_behind"] = len(newer)
            todo(act, f"spec ({spec['label']}) does not hold {len(newer)} decision ticket(s) settled since: {tell(newer)}", f"/to-spec {fid}")
        elif same_day:
            add(unknown, f"spec is dated to the day only ({spec['stamp']}) and {len(same_day)} decision ticket(s) changed that day after "
                         f"the spec file did: {label(same_day)}; whether the spec holds them" + ("" if frozen else f"; if not → /to-spec {fid}"))

    def current(as_of):
        return bool(spec) and not spec_ahead and bool(as_of) and squash(as_of) == squash(spec["stamp"])

    def current_or_ahead(as_of):
        """Current, or not derivable because the spec stamp is ahead — the one spec-ahead currency guard."""
        return spec_ahead or current(as_of)

    # spec weight, interaction spec
    light = out["spec_weight"] == "light"
    wants, pages, odd = interaction_line(head.get("interaction spec", ""))
    reasons, reason_ids = read_reasons(folder)
    # superseded trail: the caller supplies the workspace trail index
    _report_trail(trail, fid.upper(), act, add)
    grilled = [r["id"] for r in reasons if r["active"] and "interaction" in r["topics"]]
    required = wants and not light  # a light spec has no interaction spec, whatever the line says
    expected = ([f"{fid}-interaction-{p}.md" for p in pages] or [f"{fid}-interaction.md"]) if required else []
    present = sorted(q.name for q in folder.glob("*-interaction*.md") if q.name.startswith(f"{fid}-interaction"))
    out["interaction_spec"] = {"line": "required" if wants else "none", "pages": pages, "required": required,
                               "expected": expected, "present": present, "grilled": bool(grilled)}
    if odd:
        add(unknown, f"what `Interaction spec: {odd}` on the map means: neither `required` nor `none`; read as none")
    if required and not grilled:
        todo(act, "interaction not grilled yet: the map requires an interaction spec and no active decision in "
                  "reasons.md has the topic `interaction`", f"/grill-with-docs {fid}")
    if grilled and not wants and not odd:
        todo(optional, f"{len(grilled)} active decision(s) with the topic `interaction` ({', '.join(grilled)}) while the map "
                       f"{'says `Interaction spec: none`' if head.get('interaction spec') else 'has no `Interaction spec:` line'}: "
                       "the map should say whether an interaction spec is required", f"/wayfinder {fid}")
    if spec:
        for name in expected:
            info = spec_info(folder / name, times)
            if not info:
                todo(act, f"interaction spec file {name} is missing although the map requires it", f"/to-spec {fid}")
            elif frozen and not info["true_as_of"]:
                # like the spec itself: the last /to-spec run renders the frozen header in every file
                add(act, f"{name} lacks the frozen header (`True as of {out['frozen']}; …`) although the map says Frozen", f"/to-spec {fid}")
            elif info["source"] != "header" or spec["source"] != "header" or squash(info["stamp"]) != squash(spec["stamp"]):
                was = f"generated {info['stamp']}" if info["source"] == "header" else "it has no Generated line"
                todo(act, f"interaction spec file {name} is not of the spec's run: {was}; the spec is {spec['label']}", f"/to-spec {fid}")
    extra = [n for n in present if n not in expected]
    if extra:
        cause = " (a light spec has none)" if light and wants else ""
        if frozen:
            add(leftover, f"interaction spec file(s) the map does not call for{cause}: {', '.join(extra)}")
        else:
            facts.append(f"interaction spec file(s) the map does not call for{cause}: {', '.join(extra)}; the next /to-spec removes them")

    if spec and not frozen:
        due, out["checks"] = [], {}
        for kind in CHECK_KINDS:
            records = sorted((folder / "material").glob(f"check-{kind}-*.md"),
                             key=lambda p: int(re.findall(r"\d+", p.stem)[-1]) if re.findall(r"\d+", p.stem) else 0)
            as_of = squash(header(read(records[-1]))[1].get("spec as of", "")) if records else None
            out["checks"][kind] = as_of
            if not current(as_of):
                due.append(f"{kind} ({'never run' if not records else 'last on the spec of ' + as_of if as_of else 'last record names no spec'})")
        out["checks_due"] = [d.split(" (")[0] for d in due]
        if due and not stale and not stamp_ahead:
            add(act if pos >= states.index("review") else optional,
                f"spec ({spec['label']}) has no check on this version: {', '.join(due)}", f"/check {fid}")
        reviews = list((folder / "material").glob("review-*.md"))
        out["peer_review"] = bool(reviews)
        out["peer_review_on"] = str(profile.get("peer-review", "on")).strip().lower() != "off"
        # decisions settled after the newest review heading (all of them when no review exists); review-born tickets are the reviewer's own
        seen = max((d for p in reviews for d in re.findall(r"^##\s+(\d{4}-\d{2}-\d{2})", read(p), re.M)), default="")
        out["unreviewed"] = [f"{t['number']} {t['title']}" for t in resolved
                             if t["origin"] != "review" and (not seen or (t["resolved_at"] and t["resolved_at"].date().isoformat() > seen))]
        if out["peer_review_on"] and state == "review" and not out["peer_review"]:
            add(optional, "no peer review on record yet", f"/spec-review {fid}")

    # tests
    plan_path = folder / "tests" / "test-plan.md"
    runs = sorted((folder / "tests").glob("test-run-*.md"),
                  key=lambda p: int(re.findall(r"\d+", p.stem)[-1]) if re.findall(r"\d+", p.stem) else 0)
    out["test_plan"], out["test_runs"] = None, len(runs)
    plan_as_of = None
    if plan_path.is_file():
        plan_text = read(plan_path)
        plan_as_of = squash(header(plan_text)[1].get("spec as of", "")) or None
        unclear = bullets(section(plan_text, "Unclear in the spec"))
        if not unclear:
            unclear = [m.group(1).strip() for m in re.finditer(r"^### (.+)\n(?:(?!^#).*\n)*?- Expected:\s*unclear", plan_text, re.M | re.I)]
        out["test_plan"] = {"spec_as_of": plan_as_of, "current": current(plan_as_of), "unclear": unclear,
                            "stale": bool(spec) and not current_or_ahead(plan_as_of)}
        if spec and not current_or_ahead(plan_as_of):
            was = f"written on the spec of {plan_as_of}" if plan_as_of else "names no spec (`Spec as of:`)"
            todo(act, f"test plan is not current: {was}; the spec is {spec['label']}", f"/spec-test plan {fid}")
        if unclear:
            shown = "; ".join(unclear[:3]) + (f"; … {len(unclear) - 3} more" if len(unclear) > 3 else "")
            todo(act, f"{len(unclear)} test case(s) unclear in the spec: {shown}", f"/spec-test plan {fid}")
    elif spec and not frozen:
        add(act if pos >= states.index("finished") else optional, "no test plan", f"/spec-test plan {fid}")
    if spec and (frozen or out["in_build"]):
        if not runs:
            todo(act, "no test run" if frozen else f"at or past the build state ({profile['build-state']}) without a test run", f"/spec-test run {fid}")
        elif not frozen:
            run_head = header(read(runs[-1]))[1]
            ran_spec = squash(run_head.get("spec as of", ""))
            out["last_test_run"] = {"file": f"tests/{runs[-1].name}", "spec_as_of": ran_spec or None}
            if ran_spec:
                if not current_or_ahead(ran_spec):
                    add(optional, f"newest test run ({runs[-1].stem}) ran on the spec of {ran_spec}; the spec is {spec['label']}", f"/spec-test run {fid}")
            else:
                add(unknown, f"which spec the newest test run ({runs[-1].stem}) ran on: it has no `Spec as of:` line")

    # user docs
    audiences = profile["_audiences"]
    finished = pos >= states.index("finished")
    docs = out["user_docs"] = []
    for path in sorted((folder / "user-docs").glob("*.md")):
        text = read(path)
        fields = header(text)[1]
        as_of = squash(fields.get("spec as of", "")) or None
        docs.append({"audience": path.stem, "file": f"user-docs/{path.name}",
                     "status": (fields.get("status") or "").lower() or None, "spec_as_of": as_of,
                     "current": current(as_of) if spec and as_of and not frozen else None,
                     "placeholders": len(PLACEHOLDER.findall(DOCS_CLOSING.split(text, maxsplit=1)[0]))})
    if frozen:
        if docs:
            facts.append("user docs: " + ", ".join(f"{d['audience']} ({d['status'] or 'no Status line'})" for d in docs)
                         + "; they describe shipped behaviour, the spec stamp is not compared")
    else:
        strangers = [d["audience"] for d in docs if d["audience"] not in audiences]
        if strangers:
            facts.append(f"user docs for an audience the profile does not name: {', '.join(strangers)}")
        if spec:
            for d in docs:
                who = f"user docs ({d['audience']})"
                if d["audience"] not in audiences:
                    continue
                if not d["spec_as_of"]:
                    add(unknown, f"whether {who} are current: {d['file']} has no `Spec as of:` line")
                elif not current_or_ahead(d["spec_as_of"]):
                    add(act if finished else optional,
                        f"{who} not current: written on the spec of {d['spec_as_of']}; the spec is {spec['label']}", f"/user-docs update {fid}")
                elif d["placeholders"]:
                    add(optional, f"{who}: {d['placeholders']} placeholder(s) to complete before publishing")
                elif d["status"] == "draft":
                    add(optional, f"{who} current and complete, still `Status: draft`; say so when it is ready", f"/user-docs status {fid}")
            missing = [a for a in audiences if a not in {d["audience"] for d in docs}]
            if missing and finished:
                add(optional, f"no user docs yet for: {', '.join(missing)}", f"/user-docs create {fid}")

    # implementation tickets
    issues = banded_files(folder / "implementation-ticket")
    open_issues = []
    build_lines = []   # (ticket, line) under `## Decisions during the build`, local tracker only
    if profile["issue-tracker"] == "local":
        named = set()
        detail = {"claimed": [], "stale_claimed": [], "closed_open": [], "unticked": {}, "blocked_missing": [], "startable": 0}
        number_of = lambda p: re.match(r"\d+", p.name).group(0).zfill(2) if re.match(r"\d+", p.name) else p.stem
        status_of = {number_of(p): header(read(p))[1].get("status", "open").lower() for p in issues}
        done_numbers = {n for n, st in status_of.items() if st in DONE_WORDS}
        for path in issues:
            text = read(path)
            fields = header(text)[1]
            build_lines += [(path.stem, l.strip()) for l in section(text, "Decisions during the build").splitlines()
                            if l.strip() and not l.strip().startswith("<")]
            named |= {d.upper() for d in DECISION_ID.findall(fields.get("spec rules", ""))}
            status = fields.get("status", "open").lower()
            if status not in DONE_WORDS:
                open_issues.append(path.stem)
            # the facts the move checks read (record checks, D-02): claims, closed-but-open, unticked boxes, blockers
            if status == "claimed":
                detail["claimed"].append(path.stem)
                if (path_time := times.of(path)) and run_at.timestamp() - path_time > STALE_CLAIM_DAYS * 86400:
                    detail["stale_claimed"].append(path.stem)
            if status == "open" and path.parent.name == "closed":
                detail["closed_open"].append(path.stem)
            boxes = len(UNTICKED.findall(section(text, "Acceptance criteria")))
            if status in DONE_WORDS and boxes:
                detail["unticked"][path.stem] = boxes
            if status not in DONE_WORDS:
                blockers = [b.zfill(2) for b in re.findall(r"\d+", fields.get("blocked by", ""))]
                detail["blocked_missing"] += [f"{path.stem} (blocked by {b})" for b in blockers if b not in status_of]
                if all(b in done_numbers for b in blockers) and status == "open":
                    detail["startable"] += 1
            # The build session that sets the status moves the file: wayfinder/TICKET-FORMAT.md, "Implementation ticket lifecycle".
            if ISSUE_BAND.get(status) and ISSUE_BAND[status] != path.parent.name:
                add(act, f"band mismatch: implementation ticket {path.stem} sits in implementation-ticket/{path.parent.name}/ "
                         f"but Status: {status} derives implementation-ticket/{ISSUE_BAND[status]}/", f"/implement-spec {fid}")
        out["implementation_tickets"] = {"total": len(issues), "open": len(open_issues), **detail}
        if open_issues:
            text = f"{len(open_issues)} of {len(issues)} implementation tickets open: {', '.join(open_issues)}"
            add(leftover, text) if frozen else facts.append(text)
        if issues:
            # a spec changed after the tickets exist: an open ticket that names a decision no longer active is stale
            inactive = {r["id"] for r in reasons if not r["active"]}
            stale = {}
            for path in issues:
                if path.name in {p + ".md" for p in open_issues}:
                    ids = sorted({d.upper() for d in DECISION_ID.findall(header(read(path))[1].get("spec rules", ""))} & inactive)
                    if ids:
                        stale[path.stem] = ids
            out["implementation_tickets"]["stale"] = stale
            if stale:
                todo(act, "implementation ticket(s) name a decision that is no longer active: "
                          + "; ".join(f"{k} ({', '.join(v)})" for k, v in sorted(stale.items())), f"/to-tickets {fid}")
            active = [(r["id"], "known-gap" in r["meta"].lower()) for r in reasons if r["active"]]
            # a known gap is "left as it is": nothing to build, so no implementation ticket has to name it
            bare = [d for d, gap in active if d not in named and not gap]
            out["implementation_tickets"]["decisions_not_named"] = bare
            if bare:
                todo(act, f"{len(bare)} active decision(s) that no implementation ticket names under `Spec rules:`: {', '.join(bare)}", f"/to-tickets {fid}")
    else:
        links = [l for l in section(map_text, "Implementation tickets").splitlines() if l.strip().startswith(("-", "*", "|"))]
        out["implementation_tickets"] = {"total": len(links), "open": None}
        if links:
            add(unknown, f"{len(links)} implementation ticket(s) linked on the map; their states are in the issue tracker (docs/agents/issue-tracker.md)")
    if frozen:
        return out
    if spec and pos >= states.index("finished") and not out["implementation_tickets"]["total"]:
        add(act, "finished spec without implementation tickets", f"/to-tickets {fid}")

    # decisions per feature, and decisions answered from the record (D-05: countable)
    ids = {i for t in tickets for i in t["answer_ids"] + t["marker_ids"]}
    from_record = {i for t in tickets for i in t["record_ids"]} & ids
    out["decisions"] = {"count": len(ids), "from_record": len(from_record)}
    if ids:
        facts.append(f"decisions: {len(ids)}, {len(from_record)} answered from the record")
    out["promotion_pass"] = bool(re.search(r"^.*\bpromotion pass\b", map_text, re.M | re.I))

    # collect
    if out["in_build"]:
        harvested = DATE.findall(" ".join(re.findall(r"^Harvested:.*$", read(folder / "material" / "collect-log.md"), re.M)))
        out["last_collect"] = max(harvested) if harvested else None
        # build decision lines a collect has not read: dated after the harvest point, or undated (D-02, ticket 17)
        out["uncollected_decisions"] = [f"{t}: {l}" for t, l in build_lines
                                        if not harvested or not DATE.search(l) or max(DATE.findall(l)) > out["last_collect"]]
        when = f"last collected {out['last_collect']}" if harvested else "never collected"
        add(optional, f"decisions made while building: {when}", f"/collect {fid}")
        if not harvested and out["implementation_tickets"]["total"]:
            add(optional, "built without a collect log: a catch-up brings the spec up to what was built", f"/wayfinder catch-up {fid}")

    # publish
    pub = profile["publish"]
    if spec and pub.get("spec-issue") == "on":
        if not out["spec_issue"]:
            add(act, "spec issue not created yet", f"/publish {fid}")
        else:  # a copy exists (the map names the spec issue); a wiki-only copy leaves no trace here, so no line
            add(unknown, "whether the published copy matches the spec file; publish shows old → new before writing", f"/publish {fid}")

    # handover
    if profile.get("truth-handover") and state == profile["truth-handover"]:
        add(act, f"state is the truth handover ({state}) but the map has no Frozen: line", f"/wayfinder {fid}")
    unfinished = out["tickets"]["open"] + out["tickets"]["claimed"] + len(open_issues)
    if not act and pos >= 0 and not unfinished:
        nxt = states[pos + 1] if pos + 1 < len(states) else None
        if nxt:
            add(optional, f"nothing open; moving on to '{nxt}' is your call", f"/wayfinder {fid}")
    return out


# ---------- tech-documentation, upstream ----------

def tech_documentation_home(root, profile):
    """Where the tech-documentation lives: `tech-documentation.home` (default: `docs.home`). Returns (folder, flat):
    `code-repo` = docs/tech-documentation/ in the write-code repo, no product subfolder (flat); the workspace has tech-documentation/<product>/."""
    base, docs, wc = profile.get("tech-documentation"), profile.get("docs"), profile.get("write-code")
    home = (base.get("home") if isinstance(base, dict) else None) or (docs.get("home") if isinstance(docs, dict) else None)
    repo = wc.get("repo") if isinstance(wc, dict) else None
    if home == "code-repo" and repo:
        return root / str(repo) / "docs" / "tech-documentation", True
    return root / "tech-documentation", False


def tech_documentation_dir(root, profile):
    return tech_documentation_home(root, profile)[0]


def tech_documentation_sources(root, profile):
    """The `sources.md` files: [(product, path)]. The code-repo home has one product, named after the repo folder."""
    folder, flat = tech_documentation_home(root, profile)
    if flat:
        return [(folder.parent.parent.name, folder / "sources.md")] if (folder / "sources.md").is_file() else []
    return [(p.parent.name, p) for p in sorted(folder.glob("*/sources.md"))]


def tech_documentation_missing(root, profile):
    """The place named in a status line when `tech-documentation.use` is on and no sources.md exists there, else None."""
    base = profile.get("tech-documentation")
    if not isinstance(base, dict) or base.get("use") != "on":
        return None
    if tech_documentation_sources(root, profile):
        return None
    return tech_documentation_dir(root, profile).relative_to(root).as_posix() + "/"


def tech_documentation_status(root, profile):
    notes = []
    for product, src in tech_documentation_sources(root, profile):
        text = read(src)
        checked = re.search(r"^Last checked:\s*(\S+)", text, re.M)
        rows = [r for r in table(section(text, "Source versions")) if r.get("commit")]
        parts = []
        for r in rows:
            repo, sha = r.get("repo", "?").strip("`"), r.get("commit", "").strip("`")
            where = (root / r.get("path", "").strip("`")).resolve() if r.get("path") else None
            if not where or not (where / ".git").exists():
                parts.append(f"{repo}: recorded {sha}, repo not found here")
                continue
            try:
                n = subprocess.run(["git", "-C", str(where), "rev-list", "--count", f"{sha}..HEAD"],
                                   capture_output=True, text=True, timeout=30)
                parts.append(f"{repo}: {n.stdout.strip()} commit(s) since {sha}" if n.returncode == 0
                             else f"{repo}: recorded commit {sha} not found")
            except (OSError, subprocess.SubprocessError):
                parts.append(f"{repo}: could not be compared")
        drift = any(re.search(r": [1-9]\d* commit", p) for p in parts)
        questions = len(re.findall(r"^### ", read(src.parent / "open-questions.md"), re.M))
        notes.append({"product": product, "last_checked": checked.group(1) if checked else None,
                      "sources": parts, "drift": drift, "open_questions": questions,
                      "command": f"/documentation update {product}" if drift else None})
    return notes


def upstream_status(root):
    text = read(root / "repos/product-pipeline/UPSTREAM.md") or read(root / "UPSTREAM.md")
    if not text:
        return None
    checked = re.search(r"^Last checked:\s*(\S+)", text, re.M)
    synced = re.search(r"^Synced commit:\s*(\S+)", text, re.M)
    return {"last_checked": checked.group(1) if checked else None, "synced_commit": synced.group(1) if synced else None}


def _ver_tuple(v):
    return tuple(int(p) if p.isdigit() else 0 for p in str(v).split("."))


def migrations_status(root, profile):
    """Open migrations: those above the workspace's pipeline-version (missing = oldest, 0.0.0).

    The migrations folder ships with this plugin, beside skills/ (parents[3] from skills/ask-matt/scripts/)."""
    mig_dir = Path(__file__).resolve().parents[3] / "migrations"
    if not mig_dir.is_dir():
        return []
    if not (root / "pipeline.yaml").is_file():  # no profile: no workspace to upgrade
        return []
    workspace_version = _ver_tuple(profile.get("pipeline-version") or "0.0.0")
    open_migrations = []
    for p in mig_dir.glob("*.md"):
        m = re.match(r"^(\d+\.\d+\.\d+)-.+\.md$", p.name)
        if m and _ver_tuple(m.group(1)) > workspace_version:
            open_migrations.append((_ver_tuple(m.group(1)), p.name))
    return [name for _, name in sorted(open_migrations)]


# ---------- output ----------

def print_feature(f):
    flags = []
    if f.get("frozen"):
        flags.append(f"frozen {f['frozen']}")
    if f.get("spec_weight") == "light":
        flags.append("spec weight: light")
    inter = f.get("interaction_spec") or {}
    if inter.get("line") == "required":
        flags.append("interaction spec: required" + (f" · pages: {', '.join(inter['pages'])}" if inter.get("pages") else ""))
    if f.get("tracked"):
        flags.append("changelog entries are written")
    if f.get("in_build"):
        flags.append("at or past the build state")
    print(f"{f['id']} {f.get('title', '')} — state: {f.get('state') or 'not set'}" + (f" ({'; '.join(flags)})" if flags else ""))
    meta = []
    if f.get("targets"):
        meta.append(f"targets: {f['targets']}")
    if f.get("spec"):
        meta.append(f"spec: {f.get('spec_label') or f['spec']}")
        if f.get("true_as_of"):
            meta.append(f"true as of {f['true_as_of']}")
    if f.get("spec_issue"):
        meta.append(f"spec issue: {f['spec_issue']}")
    t = f.get("tickets")
    if t:
        meta.append(f"decision tickets: {t['open']} open ({t['blocked']} blocked), {t['claimed']} claimed, {t['resolved']} resolved, {t['out_of_scope']} out of scope")
    print("  " + " · ".join(meta))
    for fact in f.get("facts", []):
        print(f"  - {fact}")
    for key, name in (("act", "Act now"), ("optional", "Optional"), ("waiting", "Waiting"),
                      ("leftover", "Left over, no longer repairable through the pipeline (frozen)"),
                      ("related_ideas", "Ideas pointing at this feature"),
                      ("unknown", "Not derivable from the files")):
        if f.get(key):
            print(f"  {name}")
            for item in f[key]:
                print(f"  - {item['text']}" + (f" → {item['command']}" if item.get("command") else ""))
    print()


# ---------- checks at a state move (D-02) ----------
# One named check per between-runs step. A check is decided from the files (the script decides, the PM is not
# asked) or it is "ask" (not derivable: the PM answers). The reminder is one line: what failed; what it protects;
# how to go on. Never a refusal: the PM may move anyway, the caller records the override (wayfinder/STATE.md).

def _stamp_ts(text):
    """Epoch seconds of a `YYYY-MM-DD[ HH:MM]` stamp, None when it does not parse."""
    for fmt in ("%Y-%m-%d %H:%M", "%Y-%m-%d"):
        try:
            return datetime.datetime.strptime((text or "").strip(), fmt).timestamp()
        except ValueError:
            pass
    return None


def _last_commit(repo, *paths):
    """Epoch seconds of the last commit touching `paths` in `repo`, None when there is none or git cannot say."""
    try:
        r = subprocess.run(["git", "-C", str(repo), "log", "-1", "--format=%ct", "--", *paths],
                           capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.SubprocessError):
        return None
    return int(r.stdout.strip()) if r.returncode == 0 and r.stdout.strip().isdigit() else None


def docs_facts(root, profile, f, folders):
    """What the code repo's history says about permanent knowledge, for the handover checks: {} when it cannot say.

    `docs_untouched`: `docs.kept-current-by: builder` with the docs in the code repo, and no commit under `docs/` since the spec was generated.
    `stale_concept`: the files of CONCEPT.md and README.md that no commit touched since the last release (the latest `Frozen:` of another feature)."""
    wc, docs = profile.get("write-code"), profile.get("docs")
    repo = wc.get("repo") if isinstance(wc, dict) else None
    where = root / str(repo) if repo else None
    if not where or not (where / ".git").exists():
        return {}
    facts = {}
    spec_ts = _stamp_ts(f.get("spec"))
    if isinstance(docs, dict) and docs.get("home") == "code-repo" and docs.get("kept-current-by") == "builder" and spec_ts:
        last = _last_commit(where, "docs")
        facts["docs_untouched"] = last is None or last < spec_ts
    frozen = [_stamp_ts(header(read(p / "map.md"))[1].get("frozen")) for p in folders if p.name.lower() != f["id"].lower()]
    released = max([t for t in frozen if t], default=None)
    if released:
        stale = [n for n in ("CONCEPT.md", "README.md") if (where / n).is_file()
                 and (_last_commit(where, n) or released) < released]
        facts["stale_concept"] = stale
    return facts



def failer(failed):
    """A `fail(name, text, protects, proceed, kind="script")` that appends one failed check in the move_checks shape to `failed`."""
    def fail(name, text, protects, proceed, kind="script"):
        failed.append({"name": name, "kind": kind, "text": text, "protects": protects, "proceed": proceed})
    return fail


def record_checks(f, profile, root, cur, new):
    """The record checks of a forward move (D-02): the between-runs steps over tickets, plans and run records.

    `cur` and `new` are state positions; returns failed checks in the move_checks shape."""
    states = profile["_states"]
    fid = f["id"]
    failed = []

    fail = failer(failed)

    pos = lambda marker: states.index(profile[marker]) if profile.get(marker) in states else None
    build, handover = pos("build-state"), pos("truth-handover")
    entering_build = build is not None and cur < build <= new
    in_or_past_build = build is not None and new >= build
    freezing = handover is not None and new >= handover
    it = f.get("implementation_tickets") or {}
    t = f.get("tickets") or {}
    stale = list(t.get("stale_claimed") or []) + list(it.get("stale_claimed") or [])
    if stale:
        fail("stale-claimed", f"claimed for over {STALE_CLAIM_DAYS} days with no change: {', '.join(stale)}",
             "a claim nobody works blocks the ticket for everyone else", "release or finish the claim, or move anyway")
    if f.get("check_ticket_drift"):
        fail("tickets-list-drift", f"a check run's `Tickets:` list names a decision ticket that is not in the folder: {'; '.join(f['check_ticket_drift'])}",
             "the run record is how a later check finds what it filed", f"/check lint {fid}, or move anyway")
    plan = f.get("test_plan")
    if new >= states.index("finished") and plan and plan.get("stale"):
        fail("stale-test-plan", "the test plan is older than the spec",
             "the acceptance cases must match the spec that is built", f"/spec-test plan {fid}, or move anyway")
    if entering_build and it.get("blocked_missing"):
        fail("blocked-tickets", f"implementation ticket(s) blocked by a ticket that does not exist: {', '.join(it['blocked_missing'])}",
             "a ticket waiting on nothing never becomes startable", "fix the `Blocked by:` line, or move anyway")
    if entering_build and it.get("total") and it.get("open") and not it.get("startable") and not it.get("claimed"):
        fail("no-startable-ticket", "every open implementation ticket is blocked and none is claimed",
             "the build cannot start", f"/to-tickets {fid} to cut the blockers, or move anyway")
    if entering_build and root is not None and (Path(root) / "rules" / "pipeline-change.md").is_file() and f.get("validate_lines", 0) < 5:
        fail("five-checks", f"material/validate-<date>.md holds {f.get('validate_lines', 0)} of 5 check lines",
             "a pipeline change passes core rules, profile, read-back, neighbour names and main-flow retrace before it is built",
             "run the five checks and record one line each in material/validate-<date>.md (rules/pipeline-change.md), or move anyway")
    if in_or_past_build and it.get("closed_open"):
        fail("closed-ticket-open", f"implementation ticket(s) in closed/ with `Status: open`: {', '.join(it['closed_open'])}",
             "the folder and the status must say the same", f"/implement-spec {fid} to set the status or move the file, or move anyway")
    if freezing and it.get("unticked"):
        n = sum(it["unticked"].values())
        fail("unticked-boxes", f"{n} acceptance box(es) unticked in done implementation ticket(s): {', '.join(it['unticked'])}",
             "a ticked box is the record that the criterion was met", "tick what holds, reopen what does not, or move anyway")
    return failed


def move_checks(f, profile, to_state, docs=None, root=None):
    """The failed checks of moving feature status `f` to `to_state`: [{name, kind, text, protects, proceed}].

    Forward moves only (a move back checks nothing); every jump counts, by the position of the target."""
    states = profile["_states"]
    if f.get("frozen") or f.get("state") not in states or to_state not in states:
        return []
    cur, new = states.index(f["state"]), states.index(to_state)
    if new <= cur:
        return []
    fid = f["id"]
    reach = lambda name: name in states and new >= states.index(name)
    leaving = lambda name: name in states and cur <= states.index(name) < new
    finishing = reach("finished")
    building = reach(profile.get("build-state") or "") if profile.get("build-state") else False
    handover = reach(profile.get("truth-handover") or "") if profile.get("truth-handover") else False
    failed = []

    fail = failer(failed)

    t = f.get("tickets") or {"open": 0, "claimed": 0}
    n = t["open"] + t["claimed"]
    if finishing and n:
        fail("open-decisions", f"{n} decision ticket(s) still open or claimed",
             "`finished` means the spec is finished", f"/wayfinder {fid} to settle them, or move anyway")
    if finishing and f.get("spec_behind"):
        fail("spec-behind", f"the spec does not hold {f['spec_behind']} decision ticket(s) settled since",
             "builders read the spec, not the tickets", f"/to-spec {fid}, or move anyway")
    if finishing and not f.get("spec"):
        fail("no-spec", "there is no spec file", "the spec is what gets built and frozen", f"/to-spec {fid}, or move anyway")
    fog = f.get("not_yet_specified") or []
    if (leaving("specification") or finishing) and fog:
        fail("fog", f"{len(fog)} item(s) under Not yet specified on the map",
             "unspecified items are decided by the builder, unseen", f"/wayfinder {fid}, or move anyway")
    if reach("review") and f.get("spec") and f.get("checks_due"):
        fail("no-check", f"no check on this spec version: {', '.join(f['checks_due'])}",
             "hidden cross-effects and quality gaps reach the build", f"/check {fid}, or move anyway")
    if finishing and f.get("spec") and f.get("peer_review_on") and f.get("unreviewed"):
        fail("no-peer-review", f"decision(s) no peer review has seen: {', '.join(f['unreviewed'])}",
             "a second reader finds what the author cannot", f"/spec-review {fid}, or move anyway")
    if finishing and f.get("spec") and not f.get("test_plan"):
        fail("no-test-plan", "no test plan", "the acceptance cases are written before the build",
             f"/spec-test plan {fid}, or move anyway")
    it = f.get("implementation_tickets") or {}
    if building and f.get("spec") and not it.get("total"):
        fail("no-implementation-tickets", "no implementation tickets", "the build works from tickets, not the spec file",
             f"/to-tickets {fid}, or move anyway")
    pending = f.get("uncollected_decisions") or []
    if (leaving(profile.get("build-state") or "") or handover) and f.get("in_build") and (pending or not f.get("last_collect")):
        text = (f"{len(pending)} build decision(s) not collected: " + "; ".join(pending)) if pending else "build decisions never collected"
        # listed first: what the builders decided is what the spec lacks before it freezes
        failed.insert(0, {"name": "uncollected", "kind": "script", "text": text,
                          "protects": "the spec stays true to what was built", "proceed": f"/collect {fid}, or move anyway"})
    if handover and it.get("open"):
        fail("implementation-tickets-open", f"{it['open']} implementation ticket(s) still open",
             "nothing can be repaired after the freeze", "finish them, or move anyway")
    if handover and f.get("spec") and not f.get("last_test_run") and not f.get("test_runs"):
        fail("no-test-run", "no test run", "the code is the truth after the freeze; the run shows it matches",
             f"/spec-test run {fid}, or move anyway")
    docs = docs or {}
    if handover and docs.get("docs_untouched"):
        fail("docs-not-kept", "no commit under docs/ of the code repo since the spec was generated",
             "permanent knowledge is kept current by the builder in the same change as the code",
             "update docs/ (glossary, rules, tech-documentation, coding standards) in the code repo, or move anyway")
    if handover and docs.get("stale_concept"):
        fail("concept-readme-stale", f"{' and '.join(docs['stale_concept'])} untouched since the last release",
             "the concept and the README describe the product to newcomers",
             "update them in the code repo if this release changed what they say, or move anyway")
    if handover and it.get("total") and it.get("open") is None:
        fail("implementation-tickets-unknown", "implementation ticket states are in the tracker, not derivable here",
             "nothing can be repaired after the freeze", "the PM says whether they are done", kind="ask")
    if handover and f.get("decisions", {}).get("count") and not f.get("promotion_pass"):
        fail("no-promotion-pass", "the promotion pass did not run",
             "the same reason in several features stays a feature reason, never a rule",
             "run the promotion pass (domain-modeling, PROMOTION-PASS.md), or move anyway")
    # checkable process rules of a workspace that keeps them in rules/ (maintainer workspace)
    rules = Path(root) / "rules" if root else None
    if rules and (rules / "release.md").exists() and handover:
        fail("version-bump", "version bump not confirmed", "rules/release.md: bumps are part of every pipeline change",
             "the PM says whether `scripts/versions.sh --check` passes", kind="ask")
    return failed + record_checks(f, profile, root, cur, new)


def move_lines(fid, from_state, to_state, failed):
    """The reminder lines of a move: the count, then one line per failed check (no line when all passed)."""
    if not failed:
        return [f"Move {fid} {from_state} → {to_state}: all checks passed"]
    asked = sum(c["kind"] == "ask" for c in failed)
    head = f"Move {fid} {from_state} → {to_state}: {len(failed)} check(s) to look at" + (f" ({asked} the PM answers)" if asked else "")
    return [head] + [f"- {c['name']}: {c['text']}; protects: {c['protects']}; to proceed: {c['proceed']}" for c in failed]


def move_mode(root, profile, times, folders, wanted, to_state, as_json):
    match = [p for p in folders if p.name.lower() == wanted.lower()]
    if not match:
        print(f"no feature folder features/<band>/{wanted} under {root}", file=sys.stderr)
        return 2
    if to_state not in profile["_states"]:
        print(f"'{to_state}' is not a state of the profile ({', '.join(profile['_states'])})", file=sys.stderr)
        return 2
    f = feature_status(match[0], profile, times, root, run_at=datetime.datetime.now(), trail=trail_index(root, times))
    failed = move_checks(f, profile, to_state, docs_facts(root, profile, f, folders), root)
    if as_json:
        print(json.dumps({"feature": f["id"], "from": f["state"], "to": to_state, "failed": failed}, indent=2, ensure_ascii=False))
    else:
        print("\n".join(move_lines(f["id"], f["state"], to_state, failed)))
    return 0


# ---------- link check at a band move (D-03) ----------
# Read-only. The mover rewrites links itself (pipeline-rules/LAYOUT.md, "Band moves"); this check runs after the
# move and reports what is still wrong: relative links that do not resolve, band folders left empty, and
# files left flat where the layout wants a band folder.

LINK = re.compile(r"(?<!!)\[[^\]\n]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
INLINE_CODE = re.compile(r"`[^`\n]*`")
SKIP_DIRS = {".git", "node_modules", "repos", ".claude", ".venv", "__pycache__"}


def _md_files(root):
    for p in sorted(root.rglob("*.md")):
        if not any(part in SKIP_DIRS for part in p.relative_to(root).parts[:-1]):
            yield p


def broken_links(root, folder=None):
    """[{file, line, link}] of relative links that do not resolve.

    With `folder`: links inside it, plus links anywhere in the repo that point into it or into its other band."""
    found = []
    mine = None
    if folder:
        other = folder.parent.parent / ("closed" if folder.parent.name == "open" else "open") / folder.name
        mine = (folder.resolve(), other.resolve())
    for path in _md_files(root):
        fence = False
        for n, raw in enumerate(read(path).splitlines(), 1):
            if raw.lstrip().startswith(("```", "~~~")):
                fence = not fence
                continue
            if fence:
                continue
            for m in LINK.finditer(INLINE_CODE.sub("", raw)):
                target = m.group(1).strip("<>")
                rel = re.sub(r":\d+(-\d+)?$", "", target.split("#")[0])  # path:line pointers
                if not rel or re.match(r"^([a-z][a-z0-9+.-]*:|/)", target, re.I) or "${" in target:
                    continue
                dest = (path.parent / rel).resolve()
                if dest.exists():
                    continue
                if mine and not any(x.is_relative_to(d) for d in mine for x in (path.resolve(), dest)):
                    continue
                found.append({"file": str(path.relative_to(root)), "line": n, "link": m.group(1)})
    return found


def band_leftovers(root, folder=None):
    """Empty band folders, flat files under tickets/ and implementation-ticket/, a feature folder left empty in the other band."""
    found = []
    for feature in [folder] if folder else feature_folders(root):
        for kind in ("tickets", "implementation-ticket"):
            top = feature / kind
            if not top.is_dir():
                continue
            for band in BANDS:
                d = top / band
                if d.is_dir() and not any(d.iterdir()):
                    found.append({"path": str(d.relative_to(root)), "what": "empty band folder", "fix": "remove it"})
            for f in sorted(top.glob("*.md")):
                found.append({"path": str(f.relative_to(root)), "what": "flat leftover", "fix": f"move it into {kind}/<band>/"})
        other = feature.parent.parent / ("closed" if feature.parent.name == "open" else "open") / feature.name
        if other.is_dir() and not any(other.rglob("*.md")):
            found.append({"path": str(other.relative_to(root)), "what": "feature folder left in the other band", "fix": "remove it"})
    return found


def links_mode(root, folders, wanted, as_json):
    folder = None
    if wanted:
        match = [p for p in folders if p.name.lower() == wanted.lower()]
        if not match:
            print(f"no feature folder features/<band>/{wanted} under {root}", file=sys.stderr)
            return 2
        folder = match[0]
    links, left = broken_links(root, folder), band_leftovers(root, folder)
    if as_json:
        print(json.dumps({"broken_links": links, "leftovers": left}, indent=2, ensure_ascii=False))
        return 0
    if not links and not left:
        print("Link check: all relative links resolve; no empty band folders, no flat leftovers")
        return 0
    print(f"Link check: {len(links)} link(s) not resolved, {len(left)} leftover(s)")
    for l in links:
        print(f"- {l['file']}:{l['line']}: {l['link']} does not resolve; fix it, or drop it from the file that holds it (never mend a frozen feature)")
    for l in left:
        print(f"- {l['path']}: {l['what']}; {l['fix']}")
    return 0


def next_line(fid, f):
    """The one next-step line of a feature: first Act now, else Optional, else Waiting command; else nothing to do."""
    for key in ("act", "optional", "waiting"):
        for item in f.get(key, []):
            if item.get("command"):
                return f"Next: {item['command']}"
    return f"Next: nothing to do for {fid}"


def next_mode(root, profile, times, folders, wanted):
    """Print exactly one line; deterministic from the records, local files only. Returns the exit code."""
    if wanted:
        match = [p for p in folders if p.name.lower() == wanted.lower()]
        if not match:
            print(f"no feature folder features/<band>/{wanted} under {root}", file=sys.stderr)
            return 2
    else:
        match = [p for p in folders if p.parent.name == "open" and not header(read(p / "map.md"))[1].get("frozen")]
        if len(match) != 1:
            names = ", ".join(p.name for p in match)
            print("Next: /ask-matt <feature id>" + (f" (open features: {names})" if names else " (no open feature)"))
            return 0
    f = feature_status(match[0], profile, times, root, run_at=datetime.datetime.now(), trail=trail_index(root, times))
    print(next_line(match[0].name, f))
    return 0


def main():
    ap = argparse.ArgumentParser(description="Derived status of the product pipeline; reads files, writes nothing.")
    ap.add_argument("what", nargs="?", default="status", help="a feature id, or 'status' for everything")
    ap.add_argument("feature", nargs="?", default="", help="with 'next': the feature id (default: the one open feature); with 'move': the feature id")
    ap.add_argument("to_state", nargs="?", default="", help="with 'move': the state the feature is to move to")
    ap.add_argument("--root", default=".")
    ap.add_argument("--target", default="")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    root = Path(args.root).resolve()
    profile = load_profile(root)
    times = Times(root)
    run_at = datetime.datetime.now()
    today = run_at.date().isoformat()
    folders = feature_folders(root)
    if args.what.lower() == "next":
        return next_mode(root, profile, times, folders, args.feature)
    if args.what.lower() == "links":
        return links_mode(root, folders, args.feature, args.json)
    if args.what.lower() == "profile":
        checks = profile_checks(root, profile, bump=True)
        n = len(checks)
        print(f"Profile: {n} check(s) to look at" if n else "Profile: all checks passed")
        for c in checks:
            print(f"- {c['name']}: {c['text']}; protects: {c['protects']}; to proceed: {c['proceed']}")
        return 0
    if args.what.lower() == "move":
        if not (args.feature and args.to_state):
            ap.error("move needs a feature id and a state: status.py move <ID> <state>")
        return move_mode(root, profile, times, folders, args.feature, args.to_state, args.json)
    if args.feature or args.to_state:
        ap.error("a second argument is only for 'next', 'links' and 'move'")
    result = {"date": today, "notes": profile["_notes"],
              "profile": {k: profile[k] for k in ("downstream", *MARKERS, "issue-tracker", "publish", "tech-documentation", "write-code")}}
    ideas = read_ideas(root, profile)

    result["migrations"] = migrations_status(root, profile)
    trail = trail_index(root, times)
    if args.what.lower() != "status":
        match = [p for p in folders if p.name.lower() == args.what.lower()]
        if not match:
            print(f"no feature folder features/<band>/{args.what} under {root}", file=sys.stderr)
            return 2
        result["features"] = [feature_status(match[0], profile, times, root, ideas, run_at=run_at, trail=trail)]
    else:
        feats = [feature_status(p, profile, times, root, ideas, run_at=run_at, trail=trail) for p in folders]
        result["features"] = [f for f in feats if has_target(f.get("targets", ""), args.target)]
        result["ideas"] = ideas_status(ideas, args.target, today)
        result["tech_documentation"] = tech_documentation_status(root, profile)
        result["tech_documentation_missing"] = tech_documentation_missing(root, profile)
        result["upstream"] = upstream_status(root)
        if args.target:
            result["target"] = args.target

    if args.json:
        print(json.dumps(result, indent=2, ensure_ascii=False))
        return 0

    for note in result["notes"]:
        print(f"Note: {note}")
    if result["notes"]:
        print()
    if "ideas" in result:
        cut = f", target {args.target}" if args.target else ""
        print(f"Features ({len(result['features'])}{cut})\n")
    for f in result["features"]:
        print_feature(f)
    if result.get("migrations"):
        print(f"Migrations open: {', '.join(result['migrations'])} → /setup-product-pipeline upgrade")
    if "ideas" in result:
        ideas = result["ideas"]
        counts = ", ".join(f"{k}: {v}" for k, v in sorted(ideas["counts"].items())) or "none"
        print(f"Ideas — {counts}")
        if ideas.get("band_mismatches"):
            print("  Act now: band mismatches → /triage")
            for m in ideas["band_mismatches"]:
                print(f"  - {m['text']}")
        if ideas["needs_triage"]:
            print("  To triage → /triage")
            for i in ideas["needs_triage"]:
                print(f"  - {i['title']}" + (f" · {i['targets']}" if i["targets"] else ""))
        if ideas["needs_info_overdue"]:
            print("  Follow-up date reached → /triage")
            for i in ideas["needs_info_overdue"]:
                print(f"  - {i['title']} (follow-up {i['follow_up']})")
        if ideas["backlog"]:
            print("  Backlog, ranked by demand → /triage to select")
            for n, i in enumerate(ideas["backlog"], 1):
                extra = f" · {i['targets']}" if i["targets"] else ""
                part = f" · picked up by {i['picked_up_by']}" if i["picked_up_by"] else ""
                via = f" (+ {', '.join(i['from_features'])})" if i["from_features"] else ""
                print(f"  {n}. {i['title']} — demand {i['demand']}, {i['reporters']} reporter(s){via}, newest {i['newest'] or '?'}{extra}{part}")
        print()
        for b in result["tech_documentation"]:
            line = (f"Tech-documentation {b['product']} — last checked {b['last_checked'] or '?'}; {b['open_questions']} open question(s); "
                    + "; ".join(b["sources"] or ["no source versions recorded"]))
            print(line + (f" → {b['command']}" if b["command"] else ""))
        if result.get("tech_documentation_missing"):
            print(f"Tech-documentation: tech-documentation.use is on but no tech-documentation exists in {result['tech_documentation_missing']} → /documentation create")
        up = result["upstream"]
        if up:
            print(f"Upstream last checked on {up['last_checked'] or '?'} → ./scripts/check_upstream.sh")
    return 0


if __name__ == "__main__":
    sys.exit(main())
