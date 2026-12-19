---
name: to-tickets
description: Break a feature's finished spec into tracer-bullet implementation tickets, each with its blocking edges, spec rules, interaction spec parts and test-plan cases, published to the issue tracker. Use when a feature's spec is finished and ready to be built.
disable-model-invocation: true
argument-hint: '[F-12]'
---

# To Tickets

Break a feature's finished spec into a set of **implementation tickets**: tracer-bullet vertical slices, each declaring the implementation tickets that **block** it.

Profile keys, lifecycle and layout: `../pipeline-rules/PROFILE.md`, `LIFECYCLE.md`, `LAYOUT.md`. Terms (implementation ticket, frontier, band): [../../docs/GLOSSARY.md](../../docs/GLOSSARY.md).

`<band>` in a path is `open` or `closed`: [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md), "Band moves". A feature's band follows its `State:`; an implementation ticket's band follows its `Status:`.

## Process

### 1. Gather context

The PM passes a feature id; none given → infer it and state it ([../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant"). Read `features/<band>/<ID>/map.md` first ([../wayfinder/MAP-FORMAT.md](../wayfinder/MAP-FORMAT.md)):

- `State:` before `finished` (`specification`, `review`) → say which state it is in and that the spec is not final; stop. `finished` and every later state (the profile's `downstream` states) go on
- `Frozen:` present → the one frozen question, [../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule"
- Decision tickets with `Status:` `open` or `claimed` ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md)) → list them by name and ask before cutting: what they decide is not in the spec yet

Then read:

- `features/<band>/<ID>/<ID>-spec.md`: the generated spec, the only input for what to build
- `features/<band>/<ID>/<ID>-interaction*.md`: the interaction spec, when the feature has one: how a user meets those rules, screen by screen (`../to-spec/INTERACTION-TEMPLATE.md`)
- `features/<band>/<ID>/reasons.md`: the active decisions and their ids; an entry headed `superseded by` is not active ([../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md))
- `GLOSSARY.md`: the vocabulary for titles and descriptions
- `features/<band>/<ID>/tests/test-plan.md`: when it exists; case ids and format: [../spec-test/TEST-PLAN-FORMAT.md](../spec-test/TEST-PLAN-FORMAT.md). When it does not, suggest `/spec-test plan` first; continue without it on the PM's word
- Implementation tickets that already exist for the feature (`features/<band>/<ID>/implementation-ticket/<band>/`, or the map's `## Implementation tickets`): cut only for decisions they do not deliver yet. A re-run names every open implementation ticket whose `Spec rules:` holds a decision no longer active as stale (`status.py` flags the same), and asks per ticket: rewrite, close or keep; never silently leave one built as written

### 2. Explore the codebase (optional)

When the code is reachable and you have not already explored it, do so to understand the current state of the code. Reading code is always allowed; it is never required.

Look for opportunities to prefactor the code to make the implementation easier. "Make the change easy, then make the easy change."

### 3. Draft vertical slices

Break the work into **tracer bullet** implementation tickets: thin slices that run through every layer, so each one can be shown working.

<vertical-slice-rules>

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer
- A completed slice is demoable or verifiable on its own
- Each slice is sized to fit in a single fresh context window
- Any prefactoring should be done first

</vertical-slice-rules>

Ranks ([../to-spec/SPEC-RULES.md](../to-spec/SPEC-RULES.md), "Requirement ranking") shape the cut, so that whoever builds can leave out the lowest ranks without breaking the rest:

- A slice holds rules of one rank where they can be separated; where they cannot, it takes the highest rank among them; must rules are never bundled with a could
- Each implementation ticket carries a `Rank:` line: the highest rank among its rules
- A must slice is never blocked by a should or could slice
- The list is presented and numbered by rank: must first, then should, then could

Give each implementation ticket:

- Its **blocking edges**: the other implementation tickets that must complete before it can start. One with no blockers can start immediately
- The **spec rules** it delivers, by decision id (`D-23`)
- The **interaction spec parts** it delivers, when the feature has an interaction spec: file and heading, down to the element or screen state; never their text
- The **test-plan cases** that cover it, by case id and title; never the case text, which lives in the test plan

Done when every active decision in the spec is delivered by at least one implementation ticket, every element and screen state of the interaction spec is named by at least one, and, when a test plan exists, every test-plan case is carried by at least one. Name what is left over and ask. With no test plan, the case condition does not apply.

**Wide refactors are the exception to vertical slicing.** A **wide refactor** is one mechanical change (rename a column, retype a shared symbol) whose **blast radius** fans across the whole codebase, so a single edit breaks thousands of call sites at once and no vertical slice can land green. Don't force it into a tracer bullet; sequence it as **expand–contract**. First expand: add the new form beside the old so nothing breaks. Then migrate the call sites over in batches sized by blast radius (per package, per directory), each batch its own implementation ticket blocked by the expand, keeping CI green batch to batch because the old form still exists. Finally contract: delete the old form once no caller remains, in an implementation ticket blocked by every migrate batch. When even the batches can't stay green alone, keep the sequence but let them share an integration branch that all block a final integrate-and-verify implementation ticket; green is promised only there. Found only by exploring the code (step 2); where step 2 was skipped, leave the sequencing to whoever builds.

### 4. Quiz the user

Present the proposed breakdown as a numbered list. For each implementation ticket, show:

- **Title**: short descriptive name
- **Blocked by**: which others (if any) must complete first
- **What it delivers**: the end-to-end behaviour it makes work
- **Spec rules**: the decision ids it delivers
- **Interaction**: the interaction spec parts it delivers, when the feature has an interaction spec
- **Test-plan cases**: the case ids that cover it

Ask the user:

- Does the granularity feel right? (too coarse / too fine)
- Are the blocking edges correct: does each implementation ticket only depend on ones that genuinely gate it?
- Should any be merged or split further?

Iterate until the user approves the breakdown. Granularity is a build question: offer to hand the list to whoever builds before approving; the PM may decline.

### 5. Publish the implementation tickets to the configured tracker

Publish the approved implementation tickets. **How** depends on the profile's `issue-tracker`; they are the same either way, only the shape of the blocking edges changes:

- **`local`** → one file per implementation ticket at `features/<band>/<ID>/implementation-ticket/open/<NN>-<slug>.md` (a new ticket is `Status: open`, so its band is `open`), never a combined file. Number from `01` in dependency order (blockers first), continuing after the highest number in either band folder. "Blocked by" lists the numbers. Template below
- **A real issue tracker** → follow `docs/agents/issue-tracker.md`; when it is missing, tell the user to run `/setup-product-pipeline` and stop. Publish in dependency order (blockers first) so each blocking edge can reference a real identifier. Use the platform's native blocking relationship where it has one; otherwise set each "Blocked by" to the blocking issues. With `publish.spec-issue: on`, make each one a child of the feature's spec issue (tracker doc's operation); when no spec issue exists yet, say so and offer `/publish` first. Template below
- Either way, add one line per implementation ticket to the feature's map under `## Implementation tickets` (create the heading when missing): number, title, link ([../wayfinder/MAP-FORMAT.md](../wayfinder/MAP-FORMAT.md)). The map keeps only the links
- Check what you wrote: re-read each file or issue and the map lines. A missing file, a `Blocked by` number with no ticket, or a missing map line stops the run and is reported with the ticket concerned

Implementation tickets are built in the profile's `build-state`; the **frontier** (the tickets whose blockers are all done) is worked first. A purely linear chain is worked top to bottom.

With a spec issue on the tracker, never close or modify it.

<local-ticket-template>

# <NN>: <Implementation ticket title>

Blocked by: the numbers of the implementation tickets that gate this one, or "none"
Status: open
Rank: must
Spec rules: D-23, D-24
Interaction: F-12-interaction.md › Click-through › Row menu (only with an interaction spec)

**What to build:** the end-to-end behaviour this implementation ticket makes work, from the user's perspective, not a layer-by-layer implementation list. Link the spec section; do not restate it.

## Acceptance criteria

- [ ] T1.3 Start on day 16 of 30 charges 15 days
- [ ] T2.1 Downgrade mid-month uses the same rounding
- [ ] A criterion no test-plan case covers

## Decisions during the build

<one dated line per behaviour decided while building that the spec does not state, written by whoever builds; picked up by `collect`>

## Test deviations

<one dated line per failed test-plan case where the spec is right, written by `spec-test`; the build is fixed to match>

</local-ticket-template>

- `Status:`, claim, close and move: [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Implementation ticket lifecycle"
- Acceptance criteria are the test-plan cases first, by id and title; add own criteria only where no case covers a spec rule, and say so in the quiz (step 4)

<issue-template>

## Parent (optional)

The spec issue's title followed by its reference on the tracker.

## What to build

The end-to-end behaviour this implementation ticket makes work, from the user's perspective, not layer-by-layer implementation. Link the spec section.

## Rank

must, should or could: the highest rank among its rules.

## Spec rules

- D-23 Partial months are charged per full day

## Interaction (optional)

- The parts of the interaction spec it delivers: file › heading › element or screen state. Omit this section when the feature has no interaction spec.

## Acceptance criteria

- [ ] T1.3 Start on day 16 of 30 charges 15 days
- [ ] Criterion 2

## Blocked by

- A reference to each blocking implementation ticket, or "None (can start immediately)". Omit this section when blockers were set as native edges.

</issue-template>

In either form, leave out paths of code files and code snippets: they go stale fast. The spec, interaction spec and test-plan references above are not code paths and stay. Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it and note briefly that it came from a prototype. Trim to the decision-rich parts, not a working demo, just the important bits.

## Next step

The reply ends with the line `status.py next <ID>` prints ([Next step](../pipeline-rules/SKILL.md)); a stop in steps 1 or 5 ends the same way.
