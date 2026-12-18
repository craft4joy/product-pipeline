---
name: spec-review
description: Peer review of a feature's spec by a second PM - mark passages, get the answer the records already hold, keep only what is still open as decision tickets; `status` shows what became of earlier remarks.
argument-hint: '[F-12] [status | section | remark]'
disable-model-invocation: true
---

# Spec review

A reviewing PM comments on another PM's spec. What the records already answer reaches the reviewer at once; only what is still open reaches the spec's owner.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout.

- Local files only; the hand-over between PMs is by git, done by the PMs
- Writes: the reviewer's own `features/<band>/<ID>/material/review-<reviewer>.md` ([REVIEW-FILE-FORMAT.md](REVIEW-FILE-FORMAT.md)), one decision ticket per open remark
- Reviewer: `git config user.name` in kebab-case; confirm once; reuse that reviewer's existing file
- Answers come from the records only: no record → say so, never a guessed answer
- Only the reviewer's accept closes a remark; an earlier exclusion or accepted gap never vetoes one

## Branches

- `/spec-review F-12 status` → [Status](#status)
- Anything else → [Review](#review); the rest of the argument is the opening section or remark
- No feature id → ask for it
- No generated spec → say `to-spec` comes first and stop
- A `Frozen:` line on the map → the one frozen question before any write, [../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule"

## Review

```mermaid
flowchart TD
    A[1 Anchor] --> B[2 Look up the records]
    B --> C[3 Show the answer]
    C -->|accept| D[dropped]
    C -->|object · no record · change · re-raise| E[open remark]
    E --> F[4 Record and file]
```

### 1. Anchor

- Source, in order: the selection in the opened spec file; none → ask the reviewer to mark the passage or paste it, or name the heading
- Several selections or points → one remark each, handled on its own
- Per remark keep: the quote, heading path, date; the quote is the anchor, line numbers shift

### 2. Look up the records

- This feature: active `reasons.md` entries and the Answer of their decision tickets, open decision tickets, `out-of-scope.md`, the spec's Known gaps, `CHANGELOG.md`
- Beyond it: `../domain-modeling/CONTEXT-LOOKUP.md`, per topic the remark touches

### 3. Show the answer

Quote what the records say, with the source:

| Found | Show |
|---|---|
| A decision | its id, the reason, the rejected options, any `Rule:` or `Deviates:` |
| A product rule | the link and its reason |
| An exclusion | the `out-of-scope.md` entry and its reason |
| A Known gaps item | what was accepted |
| An open decision ticket asking the same | the link; the remark is already on the map |

Then ask: accept, or still object?

| Reviewer | Result |
|---|---|
| Accepts | dropped; nothing is written |
| Objects | open remark, kind `objection`, with the reviewer's reason; ask for it when missing |
| Nothing on record | open remark, kind `unanswered` |
| Wants it different | open remark, kind `change`, with the reviewer's reason |
| Spec goes against a product rule without a `Deviates:` | open remark, kind `rule-conflict`, rule linked |
| Reopens an exclusion or a Known gaps item | open remark, kind `re-raise`; needs a new reason of the reviewer's own |

### 4. Record and file

After each open remark, before the next one:

1. Append it to the review file
2. File it: [../wayfinder/FILING.md](../wayfinder/FILING.md), origin `review`; the decision ticket's Context links the remark in the review file
3. Add the decision ticket's link to the remark

End with the files changed and one line: the spec's owner gets the remarks once the reviewer has shared them by git.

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

## Completion criterion

- Every open remark has a quote, a heading path, a kind and a decision ticket link
- No remark the reviewer accepted is recorded anywhere
- Only the files named under Writes changed
