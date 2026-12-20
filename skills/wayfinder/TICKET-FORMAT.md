# Decision ticket format

`features/<band>/<ID>/tickets/<band>/NN-<slug>.md`, numbered from `01`, never renumbered. One question, sized to one session. The ticket band is its `Status:` band: `open`/`claimed` sit in `tickets/open/`, `resolved`/`out-of-scope` in `tickets/closed/`; a ticket created `open` starts in `tickets/open/`.

```markdown
# 07 Rounding of partial months

Type: grilling
Origin: review
State: review
Driver: HITL
Blocked by: 04
Status: resolved
Resolved: 2026-12-10 14:30
Requested by: Dana · 2026-12-08
<only when a decision held here is superseded: Superseded by: <D-x → successor · …>>
<only when a decision here supersedes another: Supersedes: <D-x · …>>

## Question

How is a partial month rounded when a subscription starts mid-month?

## Context

<optional: pointers to what the question came from: a review remark, a collected dev decision, a test deviation, an idea. Links, not copies>
<when someone outside the session was already asked: the line `Consulted: <who>, <date>`>
<in a catch-up, for what is specified without a decision record: the line `Taken over: <link>, "<heading>"`>

## Answer

### Rounding rule (D-23)

Partial months are charged per full day.

| Start | Charged |
|---|---|
| day 1 | full month |
| day 16 of 30 | 15 days |

Rejected: half-month steps — hard to explain on the invoice.

### Proration on downgrade (D-24)

Same rule; replaces the half-month rule.

### Facts

- Three of the four tools compared charge per day — [research findings](../../material/research-rounding.md)
- Invoices are produced on the first day of the month — stated by Dana, 2026-12-08

## Assets

- [prototype](../../prototypes/rounding.html)
```

## Header lines

| Line | Values |
|---|---|
| `Type:` | how it is resolved: `research`, `prototype`, `grilling` (default), `task` |
| `Origin:` | where it came from: `pm`, `idea`, `review`, `check`, `collected`, `test`, `questionnaire`, `build` |
| `State:` | the feature's `State:` at filing, in the profile's own state names; written by whoever files the decision ticket (`wayfinder`, the filing skills, `grill-with-docs`); never changed afterwards, a later state move of the feature does not touch it; not the map's `State:` line, which is the feature's current state |
| `Driver:` | `HITL` (worked with a human) or `AFK` (the agent alone) |
| `Blocked by:` | numbers of decision tickets that must be resolved first; empty = none |
| `Status:` | `open`, `claimed`, `resolved`, `out-of-scope` |
| `Resolved:` | `YYYY-MM-DD HH:MM` from `date '+%Y-%m-%d %H:%M'` at the write moment, written together with `Status: resolved` or `Status: out-of-scope`; what tells a spec generated before it from one generated after it; never estimated, rounded, or taken at session start |
| `Requested by:` | `<name> · <date>`, only when the PM names who asked, in the PM's own words at filing; a skill never prompts for it; the date is the day the PM names it (`YYYY-MM-DD`) unless the PM gives another; one request that yields several decision tickets puts the line on each; may be added on the PM's word until the decision ticket is resolved, the date defaulting to the day it is added unless the PM states the real request date; a resolved decision ticket is not edited |
| `Superseded by:` | exactly one `Superseded by:` line, in the header before the first `##`; only when a decision held here is superseded; one mapping per superseded id held here, mappings separated by ` · `: `D-01 → D-22 · D-02 → D-22`; only superseded ids are listed — unlisted ids are unaffected; the successor is qualified `F-03 D-01` when it sits in another feature; a later supersession extends that same line, never a second one |
| `Supersedes:` | exactly one `Supersedes:` line, in the header before the first `##`; only when a decision here supersedes another; one claim per superseded decision, claims separated by ` · `: `D-11`; qualified `F-01 D-02` when the old decision sits in another feature; written even with no entry — this decision needs no `reasons.md` entry for the claim to stand |

Legacy lines are ignored: `Round:` and `Gate: passed` in a decision ticket written before this format are neither read nor written.

`## Context` may hold `Consulted: <who>, <date>`: the question was already put to that person; read by `grill-with-docs` before it offers a questionnaire.

`## Context` may hold `Taken over: <link>, "<heading>"`: the passage of a spec written outside the pipeline, or an earlier Answer, whose decisions have no record yet; written by [CATCH-UP.md](CATCH-UP.md), read by `grill-with-docs`.

## Types

- `research` (AFK): a fact a decision waits on, found in primary sources; resolved by a background agent through the `research` skill; findings saved in `material/` and linked
- `prototype` (HITL): "how should it look or behave" is the question; resolved through the `prototype` skill; the prototype is linked under Assets
- `grilling` (HITL): the default; resolved through `grill-with-docs`
- `task` (HITL or AFK): work that must happen before a decision can be made; the answer records what was done

## Answer

Written on resolving, and only then.

Two kinds of content: decisions and facts.

**Decisions**

- What was decided, in full: prose, tables, diagrams
- One `###` heading per decision, tagged with its id: `### <title> (D-23)`
- `Rank: should` or `Rank: could` as the first line under that heading, only when the PM ranked the decision below must ([../to-spec/SPEC-RULES.md](../to-spec/SPEC-RULES.md), "Requirement ranking")
- The rejected options, each with what spoke against it
- Never the reason for the decision taken; it lives only in `reasons.md`
- Something that should hold as behaviour is a decision, never a fact

**Facts**

- One `### Facts` heading per Answer, one bullet per fact
- Each bullet names its source: a link (research findings, tech-documentation, code), or `stated by <who>, <date>`
- A fact gets no id and no `reasons.md` entry
- A fact stated by the PM stands as stated, with its source as written; no further verification is added to it
- No-reason marker: a decision whose reason the PM did not give after the ask carries one marker bullet here, in its owning Answer: `- D-{n}: no reason recorded — {cause}, {YYYY-MM-DD}`, one bullet per such id, written on resolving; found by grepping `no reason recorded`
  - Cause `declined` — only when the PM explicitly declined to give a reason
  - Cause `none given when asked` — silence, or another answer after the ask; a bare `yes` counts here, never as `declined`; a taken-over decision still without a reason at resolving counts here too — the PM was asked for its original reason in that session
  - The marker is not a product fact: it gets no `reasons.md` entry and no registry line, and it is never rendered in the spec
  - The id is the decision's own, with or without an entry: it is what the changelog line, the review row, the trace comment and the spec tag name
  - Optional second half, only when needed: `· topics: interaction` when the Answer describes navigation, an element or a screen state (the topic an entry would carry); and an indented `Consequences:` sub-bullet with the fields of an entry's `Consequences:` (`Reversible`, `Reach`, `For whoever builds`; `../domain-modeling/REASONS-FORMAT.md`)
- Answered from the record: a decision the PM did not have to decide because the record already held the answer carries `- D-{n}: answered from the record — {source: reasons entry, rule or tech-documentation}`; status.py counts these and the decisions per feature
- Exception without a reason: `- D-{n}: deviates from rules/<file>.md#<section> — PM: "{word}", {date}` ([../domain-modeling/RULE-FORMAT.md](../domain-modeling/RULE-FORMAT.md), "Exception without a reason")
- A wrong fact is corrected by a new decision ticket (`Type: research` or `task`) whose Facts bullet starts with `Corrects <NN>:`, `<NN>` the decision ticket that held the wrong one; the newest holds
- A glossary-only decision ticket: one Facts bullet per term set or changed, source `GLOSSARY.md`

**Both**

- An Answer of facts only is complete: no ids, no `reasons.md` entry
- An Answer is not rewritten later; a reversal is a new decision ticket whose decision supersedes the old one
- Supersession changes only the header lines — the old decision ticket's `Superseded by:` mapping, the new decision ticket's `Supersedes:` claim — and, where entries exist, the entry meta and heading; the Answer stays byte-for-byte as written
- A superseded decision in a frozen feature gets no header line here or anywhere in that feature ([STATE.md](STATE.md), "The frozen rule"); the claim stands qualified on the superseding decision ticket

## Frontier

The frontier is every decision ticket with `Status: open` whose `Blocked by:` are all resolved. It is what can be worked now. Scan `tickets/open/`; first by number wins.

## Claim and resolve

A status write that crosses a band moves the file in the same operation: `open`/`claimed` sit in `tickets/open/`, `resolved`/`out-of-scope` in `tickets/closed/`. The move and its link recomputation: [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md), "Band moves".

- Claim: set `Status: claimed` and save, before any work; the file does not move — `open` and `claimed` share `tickets/open/`
- A `claimed` decision ticket is not on the frontier and is left alone. One whose session ended without resolving it, or that the PM started by hand: ask the PM; their word sets it back to `open` (nobody works it) or leaves it `claimed` (the PM's own session works it)
- Resolve: write the Answer (with a no-reason marker under `### Facts` for each decision still without a PM-given reason after the ask, per "Facts" above), write one `reasons.md` entry per decision with a PM-given reason (none for an Answer of facts only, none for a marked decision), set `Status: resolved` and `Resolved:` to `date '+%Y-%m-%d %H:%M'` at this write moment, add the line to the map's Decisions so far, and move the file to `tickets/closed/` in the same operation
- Supersede: in the same resolve, write this decision ticket's `Supersedes:` claim and, on the old decision ticket, its `Superseded by:` mapping; both lines stand even when the new decision has no entry; a frozen old feature's decision ticket is left untouched — its claim here stays qualified
- Rule out of scope: set `Status: out-of-scope` and `Resolved:` to `date '+%Y-%m-%d %H:%M'` at this write moment, add the entry to the feature's `out-of-scope.md`, and move the file to `tickets/closed/` in the same operation

## Implementation ticket lifecycle

The one rule for an implementation ticket of the local tracker (`features/<band>/<ID>/implementation-ticket/<band>/NN-<slug>.md`; its template: [../to-tickets/SKILL.md](../to-tickets/SKILL.md)). `to-tickets`, `implement`, `implement-spec` and `setup-product-pipeline/issue-tracker-local.md` link here; none restates it.

- `Status:` is `open`, `claimed` or `done`
- **Mover**: the build session that sets the `Status:` moves the file in the same operation: `/implement-spec` for the tickets of its run, `/implement` for its one ticket. Subagents never write the status
- Claim: set `Status: claimed` and save before any work, after re-reading the file; a ticket already `claimed` is left alone, so two sessions cannot take one. A claim does not move the file: `open` and `claimed` share `implementation-ticket/open/`
- Close: when the work is merged and its checks pass, tick every acceptance box that holds (`- [x]`; one that does not hold stays unticked and the ticket stays open), set `Status: done` and move the file to `implementation-ticket/closed/`; band rules and link recomputation: [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md), "Band moves"
- Fix-on-next-touch: an implementation ticket reported as a band mismatch is moved to its derived band, links recomputed, by the next session that touches it, before other work
- Whoever builds writes `## Decisions during the build`, `spec-test` writes `## Test deviations`; neither changes `Status:`
