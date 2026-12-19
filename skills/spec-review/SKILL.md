---
name: spec-review
description: Peer review of a feature's spec by a second PM - mark passages, get the answer the records already hold, keep only what is still open as decision tickets. Use when a second PM wants to review or comment on a feature's spec, or asks what became of earlier review remarks (`status`).
disable-model-invocation: true
argument-hint: '[F-12] [status | section | remark]'
---

# Spec review

A reviewing PM comments on another PM's spec. What the records already answer reaches the reviewer at once; only what is still open reaches the spec's owner.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout.

- Local files only; the hand-over between PMs is by git, done by the PMs
- Writes: the reviewer's own `features/<band>/<ID>/material/review-<reviewer>.md` ([REVIEW-FILE-FORMAT.md](REVIEW-FILE-FORMAT.md)) and the decision tickets of the open remarks, filed through [../wayfinder/FILING.md](../wayfinder/FILING.md); `<band>` and every path: [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md)
- Reviewer: `git config user.name`, lowercase with the words joined by hyphens (kebab-case); confirm once; reuse that reviewer's existing file
- Today's date, for every date below, is the system date (`date +%F`)
- The spec's owner is the PM who owns the feature; the reviewer is the second PM
- Answers come from the records only: no record → say so, never a guessed answer
- Only the reviewer's accept closes a remark; an earlier out-of-scope entry or accepted gap is shown but never vetoes one; reopening it is a `re-raise`

## Branches

- `/spec-review F-12 status` → [Status](#status)
- Anything else → [Review](#review); the rest of the argument is the opening section or remark
- No feature id → ask for it
- No generated spec (`features/<band>/<ID>/<ID>-spec.md`) → say `to-spec` comes first and stop
- A `Frozen:` line on the map → the one frozen question before any write, [../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule"

## Review

```mermaid
flowchart TD
    A[1 Anchor] --> B[2 Look up the records]
    B --> C[3 Show the answer]
    C -->|accept| D[dropped]
    C -->|any other kind| E[open remark]
    E --> F[4 Record and file]
```

### 1. Anchor

- Review targets: the generated spec `<ID>-spec.md` and, when the feature has them, its interaction specs `<ID>-interaction*.md`
- Source, in order: the text the reviewer marked (selected) in the opened spec file; none → ask the reviewer to mark the passage or paste it, or name the heading; an argument that is a section name or a remark opens there
- Several selections or points → one remark each, handled on its own
- Per remark keep: the quote, heading path, today's date; the quote is the anchor, line numbers shift

### 2. Look up the records

- This feature and beyond it: [../domain-modeling/CONTEXT-LOOKUP.md](../domain-modeling/CONTEXT-LOOKUP.md), per topic the remark touches (the subject the quoted passage is about); plus the Answer of the decision tickets behind the entries, and `CHANGELOG.md`
- Known gaps are read from the records, not from the spec: `reasons.md` entries with the topic `known-gap` and Answers tagged `· known gap` (`../domain-modeling/REASONS-FORMAT.md`, "Known gaps")

### 3. Show the answer

Quote what the records say, with the source:

| Found | Show |
|---|---|
| A decision | its id, the reason, the rejected options, any `Rule:` or `Deviates:`; a decision with no reason entry: its id and decision ticket, and say no reason is on record |
| A product rule | the link and its reason |
| An out-of-scope entry | the entry and its reason |
| A Known gaps item | what was accepted |
| An open decision ticket asking the same | the link; the remark is already on the map |

Then ask: accept, or still object? The kind of an open remark follows from what was found and what the reviewer says:

| Situation | Result |
|---|---|
| Reviewer accepts the answer shown | dropped; nothing is written |
| Reviewer objects to the answer shown | open remark, kind `objection`, with the reviewer's reason; ask for it when missing |
| Nothing on record | open remark, kind `unanswered` |
| Reviewer wants it different | open remark, kind `change`, with the reviewer's reason |
| Spec goes against a product rule without a `Deviates:` | open remark, kind `rule-conflict`, rule linked |
| Reviewer reopens an out-of-scope entry or a Known gaps item | open remark, kind `re-raise`; needs a new reason of the reviewer's own |

### 4. Record and file

After each open remark, before the next one:

1. Frozen feature without a yes to the frozen question: nothing is written; report the remark in the conversation
2. File it, the number taken at this moment: list `tickets/open/` and `tickets/closed/` again just before writing, create the file without overwriting one (a number that exists, whatever its slug: take the next number), never a number remembered from earlier in the session; [../wayfinder/FILING.md](../wayfinder/FILING.md), origin `review`; one decision ticket at most, per that file's duplicate and merge steps; its Context names the review file and the remark id (`<reviewer>-<nn>`)
3. Append the remark to the review file once, complete, with the `Decision ticket:` line: the new ticket, or the existing one it was linked to. A remark already written is never edited
4. Check: re-read the review file and the ticket; the remark is there once with its quote, heading path, kind and a `Decision ticket:` link to a file that exists. A failure → stop, report what is missing, and do not start the next remark

Two reviewers on separate clones can still file the same ticket number; the second to merge renumbers their ticket file and the links to it before the merge is finished. The remark ids carry the reviewer's name and cannot collide. A PM who is not the reviewer moves the feature back to `specification` by their own word, never by this skill.

End with the files changed, and one line: the spec's owner gets the remarks once the reviewer has shared them by git. Last line, the next step: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step".

## Status

What became of this reviewer's remarks. Derived by following each remark's decision ticket link; nothing is written.

| Decision ticket `Status:` | Show |
|---|---|
| `open` | waiting |
| `claimed` | in work |
| `resolved` | the Answer, its decision ids with their reasons from `reasons.md` (a decision with no entry: the id and its decision ticket, no reason), the `CHANGELOG.md` line when one was written |
| `out-of-scope` | the `out-of-scope.md` entry with its reason |

- For each decided remark, find the quote in the current spec; not found → "passage changed since the review", with the stored quote
- The reviewer disagrees with an outcome → a new remark with `Re:` the old one, through [Review](#review) from step 3
- Last line, the next step: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step"

## Completion criterion

- Every open remark has a quote, a heading path, a kind and a decision ticket link, or was reported in the conversation on a frozen feature
- No remark the reviewer accepted is recorded anywhere
- Only the files named under Writes changed
