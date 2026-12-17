---
name: to-spec
description: "Regenerate a feature's spec, its interaction spec when the map requires one, and its changelog entry when due, from the records: no interview, just synthesis of what is already decided."
disable-model-invocation: true
argument-hint: '[F-12]'
---

This skill takes a feature's records and produces its spec. Do NOT interview the user; just synthesize what is on record. The conversation is not a source: something said but not recorded is not in the spec.

Invoked with a feature id: `/to-spec F-12`.

```mermaid
flowchart LR
    R["records"] --> S["spec, and interaction spec when required,<br/>regenerated in full"]
    S --> Q{"resolved round without an entry,<br/>and the changelog rules say so?"}
    Q -->|yes| C["changelog entry"]
    Q -->|no| P
    C --> P{"profile: publish on?"}
    P -->|yes| N["nudge /publish"]
```

## Process

1. **Check the feature.** Read the profile ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)) and the map.
   - No map → say that `/wayfinder` charts one, and stop
   - A `Frozen:` line and the frozen header already on the spec and on every interaction spec file the map requires → refuse: the spec is history, the code is the source of truth; a wish is a new idea ([../wayfinder/STATE.md](../wayfinder/STATE.md), "A frozen feature")
   - A `Frozen:` line and the frozen header missing on the spec or on a required interaction spec file → the one last run: regenerate with the frozen header, write no changelog entry
   - `Spec weight:` and `Interaction spec:` on the map decide what is written: [SPEC-RULES.md](SPEC-RULES.md), "Spec weight" and "Interaction spec"; `light` where it is not allowed → write `full` and name the cause in one line

2. **Read the records.** Use the project's domain glossary vocabulary throughout the spec, and respect the product rules in the area you're touching.
   - `map.md`: Destination, header lines, Rounds
   - `reasons.md`: the active entries; a superseded entry is read only to name what a decision replaced
   - Decision tickets with `Status: resolved`: in each Answer, the parts whose decision id is active, the parts whose id has no `reasons.md` entry and is superseded by none (superseded determination per "Superseding" in [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md) and "Header lines" in [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md)), and the `### Facts` bullets; a fact with a later `Corrects <NN>:` bullet is read in its newest form ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Answer"). No-reason marker bullets (per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts") are read only to tell a marked decision from an unmarked one; they are not facts and are never rendered
   - A decision ticket with `Status: out-of-scope`: only an Answer part whose decision id is active (a known gap)
   - `out-of-scope.md`: every entry
   - `GLOSSARY.md`, and the rule files of the decisions' topics, found as the context lookup does ([../domain-modeling/CONTEXT-LOOKUP.md](../domain-modeling/CONTEXT-LOOKUP.md))
   - `rules/spec.md`, when the repo has it: the team's own spec rules, read on every run (SPEC-RULES.md, "Team rules")
   - Not read as a source: open or claimed decision tickets, Not yet specified, `material/`, the previous spec

3. **Check the records against each other.** Nothing is settled here; each finding is named in the report with the way to settle it.
   - Two active decisions that contradict each other
   - An active decision against a rule, without a `Deviates:` line
   - A term used against the glossary
   - An Answer part with a decision that has no `reasons.md` entry and no no-reason marker (per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts"; its reason is missing); it is rendered all the same. A marked decision renders normally, id tag included, with no finding, no Known gaps entry and no marker text in the spec
   - A team rule in `rules/spec.md` that asks for content the records do not hold
   - A decision with the topic `interaction` while the map does not say `Interaction spec: required`, or that line without any such decision
   - Way to settle: a decision ticket, through `/wayfinder <ID>`

4. **Write the spec** to `features/<band>/<ID>/<ID>-spec.md`, using [SPEC-TEMPLATE.md](SPEC-TEMPLATE.md), by the rules of [SPEC-RULES.md](SPEC-RULES.md) and of the team's `rules/spec.md`. Regenerate the whole file on every run; a section is never patched, by this skill or by hand.
   - The header's `Generated` stamp is `date '+%Y-%m-%d %H:%M'` at this write moment (SPEC-TEMPLATE.md, "Spec timestamp")
   - Decisions become Behaviour rules; facts appear under Assumptions only
   - In copied fact or link wording, expand a bare `ticket` naming a decision ticket to `decision ticket`
   - **Interaction spec**, when the map says `Interaction spec: required` and the weight is `full`: write `features/<band>/<ID>/<ID>-interaction.md`, or one file per page, using [INTERACTION-TEMPLATE.md](INTERACTION-TEMPLATE.md)
     - From the active decisions with the topic `interaction`; in the same run, regenerated in full, with the same timestamp string as the spec, reused exactly with no second clock read
     - On the one last run of a frozen feature it gets the same frozen header
     - An interaction spec file the map no longer calls for is deleted
   - Keep the previous text of the spec and of the interaction spec for step 5: it is compared, never used as a source

5. **Write the changelog entry**, when due. [../pipeline-rules/CHANGELOG-RULES.md](../pipeline-rules/CHANGELOG-RULES.md) decides when and defines the entry.
   - Candidates: every round with status `resolved` in the map whose id is in no heading of `CHANGELOG.md`
   - Per candidate, apply "When an entry is written" with the round's kind and its state stamp; not due → no entry, and none later
   - The round's outcomes changed nothing in the spec or the interaction spec (previous text against new) → the entry holds the single line `No change to the spec.`
   - Several due → one entry each, in the order that file gives
   - Lines come from the round's decision tickets, in the kinds that file lists: each decision of theirs in `reasons.md` (new behaviour; the old one from the entry it supersedes), each `out-of-scope.md` entry they are the source of (`Removed:` when the previous spec held it, else `Ruled out:`), each glossary change that altered the spec's wording
   - `Requested by:` from the decision tickets, when the round kind records a requester
   - `Reversible`, `Reach`, `For whoever builds`: which are required is read from the feature's state now; merged per entry from the `Consequences:` lines of the round's decisions, as that file says
   - Required and not on record, also for a round with no applied decision → ask the PM for exactly what is missing, the one question this skill asks
   - Create `CHANGELOG.md` lazily, with the heading `# Changelog — <ID>`

6. **Present.** Show the spec, the interaction spec, the new changelog entry, and the findings of step 3.
   - A change is wanted → it is a decision ticket: `/wayfinder <ID>` opens the round, `/grill-with-docs <ID>` resolves it, then this skill runs again
   - The profile's `publish` has `spec-issue` or `wiki` on → nudge `/publish <ID>`
   - Otherwise stop; the file is the result
