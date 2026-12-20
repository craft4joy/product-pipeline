# Idea format

`ideas/open/NNNN-<slug>.md` or `ideas/closed/NNNN-<slug>.md`, numbered from `0001`, never renumbered. One idea per file; the band follows `Status:` — `open/` for `needs-triage`, `needs-info`, `ready`; `closed/` for `selected`, `wontfix`, `already-exists`, `merged`. With an issue tracker other than `local`, the file is still the home; the tracker issue is where it arrived and where the outcome is written back.

```markdown
# 0012 Charge partial months per day

Status: ready
Category: enhancement
Scope: specific
Targets: product-part: B
Reporter: Dana (support)
Reported: 2026-11-20
Tracker: <issue URL or id, when it arrived through a tracker>
Duplicate of:
Picked up by: F-12 (full)
Related to:

## Original

> <the reporter's wording, verbatim, never edited>

## Problem

<what goes wrong for whom, today>

## Goal

<what should be possible afterwards>

## Workaround

<what people do today, or "none">

## Demand

| Date | Who | Source |
|---|---|---|
| 2026-11-20 | Dana (support) | original report |
| 2026-12-02 | customer Acme | merged from 0019 |

## Triage notes

<what is established; under "What we still need": the open questions, then `- Follow up on: <date>`>
```

## Header lines

| Line | Values |
|---|---|
| `Status:` | `needs-triage`, `needs-info`, `ready`, `selected`, `wontfix`, `already-exists`, `merged` |
| `Category:` | `enhancement` or `bug` |
| `Scope:` | `general` or `specific` |
| `Targets:` | `type: value` pairs from the profile's target types; required when `Scope: specific`; a profile without target types has only `Scope: general` ideas |
| `Reporter:` | who raised it; with an issue tracker, the issue author |
| `Reported:` | the date it was raised, `YYYY-MM-DD` |
| `Tracker:` | the issue URL or id when the idea arrived through a tracker; empty otherwise |
| `Duplicate of:` | the idea this one was merged into |
| `Picked up by:` | feature id and `(full)` or `(part)`; an idea can be picked up by several features |
| `Related to:` | a feature this idea came out of or concerns without being picked up by it: deferred from it, or a wish for a frozen feature |

## Rules

- **Original** is verbatim and never edited
- **Demand** gains a row every time the same need arrives again
- A merged duplicate keeps its own Demand rows and copies them to the original, each with Source `merged from <NNNN>`; nothing is moved
- Counting demand: every row counts; a row whose Who is a feature id (a deferral) counts as demand, not as a reporter
- A `needs-info` idea carries its follow-up date as `- Follow up on: <date>`, the last bullet under "What we still need" in Triage notes
- Problem, Goal and Workaround are filled when the idea is polished; an idea is `ready` only with all three and a scope
- The **backlog** is every idea with `Status: ready`, ranked by demand
- A `Status:` write that changes the band moves the file to the other band in the same operation; a write inside a band does not move it (the move and its link recomputation: [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md), "Band moves")
