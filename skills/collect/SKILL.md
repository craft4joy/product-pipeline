---
name: collect
description: Read-only harvest from outside into decision tickets - review comments on the published spec, and behaviour decisions made during the build in implementation tickets and merge or pull requests, each classified against the current spec. Use when the user asks what the builders decided, whether the spec is still current with the build, or to pull in comments on the spec.
argument-hint: '[F-12] [comments | build | answers] [--all]'
---

# Collect

While a feature is reviewed and built, decisions move into comments, implementation tickets and merge requests. Each one has to come back as a decision ticket. This skill finds them; `grill-with-docs` asks for their reason.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout. No feature id given: [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant". Unattended: a step that needs the PM stops and reports ("Unattended runs", same file).

- Read-only outside the workspace and the code repos: never a comment, label, state or edit in the issue tracker or on a merge request
- Writes: decision tickets, `material/collect-log.md` ([COLLECT-LOG-FORMAT.md](COLLECT-LOG-FORMAT.md))
- Run by the PM, or by another skill once the PM agreed in the session

## Access

A hard dependency. Check before anything else:

| Profile `issue-tracker` | Reads | Without it |
|---|---|---|
| `local` | the workspace files `features/<band>/<ID>/implementation-ticket/<band>/*.md`: the lines under `## Decisions during the build` | no such files → say there is nothing to harvest from the build and stop |
| anything else | the tracker, through the workflow in the workspace file `docs/agents/issue-tracker.md` | workflow file missing, or its commands fail → say which access is missing and stop |
| any tracker | `material/to-questionnaire-*.md` of the feature: questionnaires with a `Sent:` line | none sent → skip the source |
| `publish.wiki: on`, any tracker | the comments on the wiki page, through the workflow in the workspace file `docs/agents/publish.md` | workflow file missing, or it names no way to read comments → say so and skip the wiki page |

- Never fall back from the configured tracker to guesses or to the local files

## Sources

| Argument | Source | Needs |
|---|---|---|
| `comments` | review comments on the published spec issue or wiki page | `publish.spec-issue` or `publish.wiki` on |
| `answers` | filled-in answers in the feature's sent questionnaires | a questionnaire with `Sent:` and an answer under a question |
| `build` | implementation tickets (description, comments) and the descriptions of their merge or pull requests | implementation tickets exist |
| none | both, each when its need is met | |

- With `issue-tracker: local` there is no spec issue: `comments` reads the wiki page only, and with `publish.wiki` off it has nothing to read; say so
- Where the sources are: the spec issue in the map's `Spec issue:` header line (`publish` writes it), the implementation tickets in the map's `## Implementation tickets` list (`to-tickets` writes it); none found → ask the PM where they are (local tracker: the glob in Access settles it, the map list is not needed)
- Questionnaires: the file's `Decision ticket:` line names the ticket they serve. Each answered question is one item, read-only: the file is never edited here (`to-questionnaire` records `Answered:`); an answer the file's `Answered:` line already covers and the log lists is skipped by the harvest rule below. Filed with origin `collected`, the questionnaire file named in Context; the ticket in the file's `Decision ticket:` line, when still open, is the "same question" of [../wayfinder/FILING.md](../wayfinder/FILING.md), step 5: the item is linked to it and in the log its Decision ticket column names it, no second ticket
- Never the diff: what the code does is `spec-test`'s job

## Steps

### 1. Harvest point

- The newest `Harvested:` line in `material/collect-log.md`
- No log, or `--all` → no lower bound: every item of the sources since the feature began; what a catch-up asks for (`../wayfinder/CATCH-UP.md`)
- A source item already in the log is skipped, unless it changed after its harvest date: a tracker item edited or commented since; a local line dated after it. A changed item is read again and listed with `(changed)` ([COLLECT-LOG-FORMAT.md](COLLECT-LOG-FORMAT.md))

### 2. Read

- Everything from the sources created or changed since the harvest point (all pages of a tracker listing)
- A comment thread is read whole: the root with its replies
- A comment or implementation ticket with several points → one item per point

### 3. Classify

Read first: the generated spec, `out-of-scope.md`, the active entries of `reasons.md` ([../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md)), open decision tickets.

- No generated spec yet, on a feature with a `material/outside-spec-*` file (an adoption; the file is written by [../wayfinder/CATCH-UP.md](../wayfinder/CATCH-UP.md)): the outside spec in `material/` stands in for it, with the open decision tickets marked `Taken over:` (none marked: the outside spec alone stands in); say so in the report
- No generated spec and no `material/outside-spec-*` file → say `to-spec` comes first and stop

| Class | When | Decision ticket |
|---|---|---|
| **contradicts** | differs from a spec passage or an active decision; a comment asking for different behaviour | yes |
| **new detail** | an answer from a questionnaire that settles or adds a fact the spec lacks; behaviour, rule, default, permission or text a user would notice and the spec does not state; a product question the records leave open | yes |
| **matches** | the spec or an active decision already says it | no |
| **tech only** | restructuring, tests, tooling, data repairs, fixes restoring spec behaviour, wording remarks without a product point | no |

- Unsure between tech only and new detail → new detail; the PM drops it in grilling
- An item reopening an `out-of-scope.md` entry → contradicts, entry linked
- Per item note: built or planned (implementation ticket `Status: done` = built; `open` or `claimed` = planned; a remote ticket or merge request: merged or closed = built), who decided, the reason when one is stated

### 4. File

[../wayfinder/FILING.md](../wayfinder/FILING.md), origin `collected`, for every contradicts and new detail item.

- `## Question`: in plain behaviour language, no tracker jargon
- `## Context`: a pointer to the source (issue or merge request id and comment, or the local file), the spec passage or decision id it stands against, who decided
- A reason found in the source is quoted verbatim there; none stated → "reason: not stated"; never invented

### 5. Log

Append the run to `material/collect-log.md`, every item with its class and its decision ticket link.

### 6. Check

Read back what steps 4 and 5 wrote: every contradicts and new detail item has a decision ticket file whose Context names its source; the log section lists every item once with one class. A failure: stop and report which item and what is missing; no report of success.

### 7. Report

- Counts per class; contradictions first, one line each
- The matches and tech only items, one line each, so the PM can pull any back in
- The filed decision tickets by number and title, and the files changed
- Nothing new since the harvest point → say so; the log still gets its `Harvested:` line
- Last line, the next step: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step"

## Completion criterion

- Every source item since the harvest point is in the log with exactly one class
- Every contradicts and new detail item links to a decision ticket whose Context points at its source
- Nothing outside the workspace changed
