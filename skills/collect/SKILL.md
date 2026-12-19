---
name: collect
description: Read-only harvest from outside into decision tickets - review comments on the published spec, and behaviour decisions made during the build in implementation tickets and merge or pull requests, each classified against the current spec. Use when the user asks what the builders decided, whether the spec is still current with the build, or to pull in comments on the spec.
argument-hint: '[F-12] [comments | build] [--all]'
---

# Collect

While a feature is reviewed and built, decisions move into comments, implementation tickets and merge requests. Each one has to come back as a decision ticket. This skill finds them; `grill-with-docs` asks for their reason.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout.

- Read-only outside the workspace and the code repos: never a comment, label, state or edit in the issue tracker or on a merge request
- Writes: decision tickets, `material/collect-log.md` ([COLLECT-LOG-FORMAT.md](COLLECT-LOG-FORMAT.md))
- Run by the PM, or by another skill once the PM agreed in the session

## Access

A hard dependency. Check before anything else:

| Profile `issue-tracker` | Reads | Without it |
|---|---|---|
| `local` | `features/<band>/<ID>/implementation-ticket/<band>/*.md`: the lines under `## Decisions during the build` and `## Comments` | no such files → say there is nothing to harvest from the build and stop |
| anything else | the tracker, through the workflow in `docs/agents/issue-tracker.md` | workflow file missing, or its commands fail → say which access is missing and stop |
| `publish.wiki: on`, any tracker | the comments on the wiki page, through the workflow in `docs/agents/publish.md` | workflow file missing, or it names no way to read comments → say so and skip the wiki page |

- Never fall back from the configured tracker to guesses or to the local files

## Sources

| Argument | Source | Needs |
|---|---|---|
| `comments` | review comments on the published spec issue or wiki page | `publish.spec-issue` or `publish.wiki` on |
| `build` | implementation tickets (description, comments) and the descriptions of their merge or pull requests | implementation tickets exist |
| none | both, each when its need is met | |

- With `issue-tracker: local` there is no spec issue: `comments` reads the wiki page only; without `publish.wiki: on` it has nothing to read; say so
- The spec issue and the implementation tickets are found through the links `publish` and `to-tickets` left in the feature's files; none found → ask the PM where they are
- Never the diff: what the code does is `spec-test`'s job

## Steps

### 1. Harvest point

- The newest `Harvested:` line in `material/collect-log.md`
- No log, or `--all` → no lower bound: every item of the sources since the feature began; what a catch-up asks for (`../wayfinder/CATCH-UP.md`)
- Already in the log: skip, unless the source item changed after its harvest date

### 2. Read

- Everything from the sources created or changed since the harvest point, all pages
- A comment thread is read whole: the root with its replies
- A comment or implementation ticket with several points → one item per point

### 3. Classify

Read first: the generated spec, `out-of-scope.md`, active `reasons.md` entries, open decision tickets.

- No generated spec yet, on a feature with a `material/outside-spec-*` file (an adoption): the outside spec in `material/` stands in for it, with the open decision tickets marked `Taken over:`; say so in the report
- No generated spec and no `material/outside-spec-*` file → say `to-spec` comes first and stop

| Class | When | Decision ticket |
|---|---|---|
| **contradicts** | differs from a spec passage or an active decision; a comment asking for different behaviour | yes |
| **new detail** | behaviour, rule, default, permission or text a user would notice and the spec does not state; a product question the records leave open | yes |
| **matches** | the spec or an active decision already says it | no |
| **tech only** | restructuring, tests, tooling, data repairs, fixes restoring spec behaviour, wording remarks without a product point | no |

- Unsure between tech only and new detail → new detail; the PM drops it in grilling
- An item reopening an `out-of-scope.md` entry → contradicts, entry linked
- Per item note: built or planned (from the implementation ticket's state), who decided, the reason when one is stated

### 4. File

[../wayfinder/FILING.md](../wayfinder/FILING.md), origin `collected`, for every contradicts and new detail item.

- `## Question`: in plain behaviour language, no tracker jargon
- `## Context`: a pointer to the source (issue or merge request id and comment, or the local file), the spec passage or decision id it stands against, who decided
- A reason found in the source is quoted verbatim there; none stated → "reason: not stated"; never invented

### 5. Log

Append the run to `material/collect-log.md`, every item with its class and its decision ticket link.

### 6. Report

- Counts per class; contradictions first, one line each
- The matches and tech only items, one line each, so the PM can pull any back in
- The filed decision tickets by number and title, and the files changed
- Nothing new since the harvest point → say so; the log still gets its `Harvested:` line

## Completion criterion

- Every source item since the harvest point is in the log with exactly one class
- Every contradicts and new detail item links to a decision ticket whose Context points at its source
- Nothing outside the workspace changed
