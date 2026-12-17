# State

The `State:` line of the map. States, markers and the handover rule: [../pipeline-rules/LIFECYCLE.md](../pipeline-rules/LIFECYCLE.md). Two writers: `wayfinder`, and `auto-build`'s build move ([../auto-build/SKILL.md](../auto-build/SKILL.md), "The build move"); the steps below are the one rule both follow.

- Fix-on-next-touch (D-11): a feature reported as a band mismatch moves the whole folder to its derived band, links recomputed, before other work on it

## Change the state

Only on the PM's word: never inferred from the files, never as a side effect of another step. For `auto-build`'s build move the invocation is that word, and it runs only when nothing is open.

1. **Validate.**
   - The new state is one of the fixed states or one of the profile's `downstream`; otherwise list the valid ones and stop
   - A marker (`tracking-from`, `build-state`, `truth-handover`) naming an unknown state → say so and stop
2. **Show what is open** before writing: open or claimed decision tickets, the frontier, fog left in Not yet specified, resolved decision tickets newer than the spec file.
3. **Say what the move means**, read from the markers:
   - At or past `tracking-from`: every due decision ticket resolved from now on is covered by a changelog entry ([../pipeline-rules/CHANGELOG-RULES.md](../pipeline-rules/CHANGELOG-RULES.md))
   - Entering `build-state`: the feature is built here
   - Entering `truth-handover`: the handover below
4. **Refuse or go on.**
   - To `finished`: refused while any decision ticket is open or claimed, or while the spec is older than the newest resolved decision ticket; `finished` means the spec is finished. Say what is in the way and stop
   - Between downstream states with decision tickets open: allowed; list what is open and go on
   - Entering `truth-handover`: the conditions below
5. The PM confirms (for `auto-build`, the invocation) → write `State:`. Nothing else changes, except at the handover and except a band move (same operation as the write):
   - Crossing into `released` (`open/` → `closed/`): move the whole folder `features/open/<ID>/` → `features/closed/<ID>/`
   - Crossing out of `released` (`closed/` → `open/`): move the whole folder back to `features/open/<ID>/`
   - No band change (including back to an earlier pre-release state from `features/open/<ID>/`): the folder does not move
   - A band folder is created when its first feature enters it, and removed when its last feature leaves it
   - On a move: recompute every inbound markdown relative link pointing into the feature tree, and every outbound relative link from files inside its tree, for the new location
   - Recomputation is the correct relative path from linking file to target file, not a textual prefix swap

- Any other move between states is allowed before the handover, forward or back
- A move back does not reopen resolved decision tickets, and never changes a decision ticket's `State:`

## The truth handover

On entering the profile's `truth-handover` state. Once per feature, and not undone. Steps 1 and 2 are hard conditions; step 3 is the PM's call.

```mermaid
flowchart LR
    A["nothing open"] --> B["spec renders every resolved decision ticket"]
    B --> S["soft list:<br/>confirmed or fixed, item by item"]
    S --> C["PM confirms"]
    C --> D["State + Frozen on the map"]
    D --> E["/to-spec: final rendering with the frozen header"]
    E --> F["baseline fold-in, when the profile says so"]
```

1. **Nothing open.** Every open or claimed decision ticket is first resolved, or ruled out of scope (not done, or deferred to a linked idea). Otherwise list what is open and stop.
2. **Spec current.** A resolved decision ticket newer than the spec → nudge `/to-spec <ID>` and stop.
3. **Soft list.** Nothing can be repaired after the freeze. Show every item that applies; the PM confirms each one as it is, or fixes it first:
   - Implementation tickets still open (a tracker that cannot be read → say so; the PM answers)
   - Active decisions that no implementation ticket names
   - The test plan is older than the spec, or has unclear cases
   - No test run
   - No check since the spec was last regenerated
   - User docs not current: a document under `user-docs/` whose `Spec as of:` differs from the spec's header, or with open placeholders (`/user-docs update <ID>`)
4. **Confirm.** Tell the PM: from now on the code is the source of truth, no decision ticket is filed on this feature, a later wish is a new idea.
5. **Write the map.** `State:` set to the handover state; `Frozen: {date}` added below it. If the handover state is `released`, move the whole folder to `features/closed/<ID>/` in the same operation, recomputing links in and out of its tree (step 5 above).
6. **Spec header.** Nudge `/to-spec <ID>`: its last run on the feature renders the frozen header from the `Frozen:` line. The spec is not touched by hand.
7. **Baseline.** With `baseline.use: on` and `kept-current-by: spec`: once the spec carries the frozen header, the spec's behaviour rules fold into `baseline/` through the `fold` mode of [../baseline/SKILL.md](../baseline/SKILL.md) (`/baseline fold <ID>`; call the Skill tool with "baseline"). Any other setting: nothing to do here.

## A frozen feature

A map with a `Frozen:` line.

- Refuse: filing a decision ticket, redrafting the destination, changing `out-of-scope.md`, changing `State:`, writing any superseded-trail trace here (trail per "Superseding" in [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md) and "Header lines" in [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md))
- Say the reason in one line: the spec is frozen since {date}; the code is the source of truth
- Offer a linked idea instead, and on a yes create it per [../triage/IDEA-FORMAT.md](../triage/IDEA-FORMAT.md):
  - `Status: needs-triage`
  - Original: the PM's wording, verbatim
  - Link to the frozen feature: `Related to: <ID>`; also `Scope: specific` with the feature as target when the profile has a target type with `route: existing-feature`
- Then nudge `/triage`
- Superseded from a later feature: nothing is written here; the frozen feature stays untouched (superseded trail and frozen handling per "Superseding" in [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md) and "Header lines" in [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md))
- Reading stays open: the context lookup counts frozen features like any other
