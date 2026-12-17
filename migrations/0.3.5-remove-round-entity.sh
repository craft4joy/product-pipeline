#!/usr/bin/env bash
# F-10 migration: remove the Round entity from an existing workspace.
# Open features lose `## Rounds` and `Catch-up:`; decision tickets get `State:` in place of `Round:`;
# pipeline.yaml `round-kinds` becomes `gates`. Frozen features, changelogs and material/ records stay.
# Run from the workspace root (or pass the workspace root as $1).
# Idempotent: every step detects its own done state; a re-run changes nothing.
set -eu
python3 - "${1:-$PWD}" <<'PY'
import re, sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
if not root.is_dir():
    print(f"error: workspace root not found: {root}", file=sys.stderr)
    sys.exit(2)

FIXED = ["idea", "backlog", "selected", "specification", "review", "finished"]


def read(path):
    return path.read_text(encoding="utf-8", errors="surrogateescape")


def write(path, text):
    path.write_text(text, encoding="utf-8", errors="surrogateescape")


# Steps 1 and 2: open features
ROUNDS_RE = re.compile(r"^## Rounds[ \t]*\n.*?(?=^## |\Z)", re.S | re.M)
CATCHUP_RE = re.compile(r"^Catch-up:.*\n", re.M)
ROUND_LINE_RE = re.compile(r"^Round:[ \t]*\S+[ \t]*·[ \t]*state:[ \t]*(.+?)[ \t]*$", re.M)

feature_count = 0
for map_path in sorted(root.glob("features/*/*/map.md")):
    text = read(map_path)
    feature = map_path.parent
    if re.search(r"^Frozen:", text, re.M):
        continue
    feature_count += 1
    new = ROUNDS_RE.sub("", text)
    new = CATCHUP_RE.sub("", new)
    new = re.sub(r"\n{3,}", "\n\n", new) if new != text else new
    if new != text:
        write(map_path, new)
        print(f"{map_path.relative_to(root)}: dropped the Rounds section and the Catch-up line")
    for ticket in sorted(feature.glob("tickets/*/*.md")):
        body = read(ticket)
        split = re.search(r"^## ", body, re.M)
        head, rest = (body[: split.start()], body[split.start():]) if split else (body, "")
        new_head = ROUND_LINE_RE.sub(r"State: \1", head)
        if new_head != head:
            write(ticket, new_head + rest)
            print(f"{ticket.relative_to(root)}: Round line became a State line")

# Step 3: pipeline.yaml
profile = root / "pipeline.yaml"
if not profile.exists():
    print("pipeline.yaml not found; profile step skipped")
    sys.exit(0)


def split_top(text):
    parts, depth, quote, cur = [], 0, None, ""
    for ch in text:
        if quote:
            cur += ch
            if ch == quote:
                quote = None
        elif ch in "\"'":
            quote = ch
            cur += ch
        elif ch in "[{":
            depth += 1
            cur += ch
        elif ch in "]}":
            depth -= 1
            cur += ch
        elif ch == "," and depth == 0:
            parts.append(cur.strip())
            cur = ""
        else:
            cur += ch
    if cur.strip():
        parts.append(cur.strip())
    return parts


def split_pair(item):
    key, _, value = item.partition(":")
    return key.strip(), value.strip()


def unquote(value):
    value = value.strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        return value[1:-1]
    return value


def parse_list(value):
    value = value.strip()
    if value.startswith("["):
        return [unquote(v) for v in split_top(value.strip("[]"))]
    return [unquote(value)]


lines = read(profile).split("\n")
start = next((i for i, l in enumerate(lines) if re.match(r"round-kinds:", l)), None)
version_re = re.compile(r"^pipeline-version:.*$")

downstream = []
for l in lines:
    m = re.match(r"downstream:\s*(\[.*\])", l)
    if m:
        downstream = parse_list(m.group(1))

if start is not None:
    end = start + 1
    while end < len(lines) and re.match(r"[ \t]+\S", lines[end]):
        end += 1
    kinds = {}
    inline = lines[start].partition(":")[2].strip()
    if inline.startswith("{") and inline != "{}":
        for item in split_top(inline.strip("{}")):
            name, value = split_pair(item)
            kinds[name] = dict(split_pair(p) for p in split_top(value.strip("{}")))
    current = None
    for l in lines[start + 1:end]:
        if l.lstrip().startswith("#"):
            continue
        indent = len(l) - len(l.lstrip())
        name, value = split_pair(l.strip())
        if current is None or indent <= current[1]:
            if value.startswith("{"):
                kinds[name] = dict(split_pair(p) for p in split_top(value.strip("{}")))
                current = None
            else:
                kinds[name] = {}
                current = (name, indent)
        else:
            kinds[current[0]][name] = value

    gates, lost, order = {}, [], []
    for name, settings in kinds.items():
        if "gate" in settings:
            question = unquote(settings["gate"])
            opens = parse_list(settings.get("opens-in", "[]"))
            states = []
            for o in opens:
                if o == "any":
                    states += FIXED + downstream
                elif o == "downstream":
                    states += downstream
                else:
                    states.append(o)
            for state in dict.fromkeys(states):
                if state not in gates:
                    gates[state] = question
                    order.append(state)
                elif gates[state] != question:
                    print(f'kind {name}: gate for {state} not converted, "{question}" '
                          f'conflicts with "{gates[state]}" already kept')
        for key in ("changelog", "records", "fed-by"):
            if key in settings:
                lost.append(f"kind {name}: {key}: {settings[key]}")
    for line in lost:
        print(f"lost, not converted: {line}")

    replacement = []
    if gates:
        existing = next((i for i, l in enumerate(lines) if re.match(r"gates:", l)), None)
        entry = ", ".join('%s: "%s"' % (s, gates[s].replace("\\", "\\\\").replace('"', '\\"')) for s in order)
        new_line = "gates: { %s }" % entry
        if existing is not None and lines[existing].strip() not in ("gates: {}", "gates:"):
            print("pipeline.yaml already holds gates; the converted gates are not written: " + new_line)
        else:
            replacement = [new_line]
            if existing is not None:
                del lines[existing]
                if existing < start:
                    start -= 1
                    end -= 1
    lines[start:end] = replacement
    if not replacement and start < len(lines) and start > 0 and lines[start] == "" and lines[start - 1] == "":
        del lines[start]
    print("pipeline.yaml: round-kinds removed" + ("; gates written" if replacement else ""))

for i, l in enumerate(lines):
    if version_re.match(l) and l.strip() != "pipeline-version: 0.3.5":
        current = l.partition(":")[2].strip()
        if tuple(int(p) for p in re.findall(r"\d+", current)[:3]) < (0, 3, 5):
            lines[i] = "pipeline-version: 0.3.5"
            print("pipeline.yaml: pipeline-version set to 0.3.5")

out = "\n".join(lines)
if out != read(profile):
    write(profile, out)
PY
