# State

The `State:` line of the map. States, markers and the handover rule: [../pipeline-rules/LIFECYCLE.md](../pipeline-rules/LIFECYCLE.md). Two writers: `wayfinder`, and `auto-build`'s build move ([../auto-build/SKILL.md](../auto-build/SKILL.md), "The build move"); the steps below are the one rule both follow.

## Rules owned here

Every other skill links to these; none restates them.

- **Moves of the `State:` line**: this file, the steps below
- **Band**: a feature's band follows its state; the move and the links it recomputes are in [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md), "Band moves". Fix-on-next-touch (D-11) is there too
- **Freeze**: the truth handover below sets `Frozen:`; what a frozen feature means for every skill: "The frozen rule" below
- **One decision ticket per session**: `wayfinder` working a decision ticket resolves one per session, except `research`. A grilling session through `/grill-with-docs` covers the whole frontier of its scope, as its own scope step says
- **Resolved newer than the spec**: a decision ticket whose `Resolved:` is later than the `Generated` timestamp of the spec file means the spec is behind its records. The consequence is the caller's: `status.py move` reports it as a check at `finished` and at the handover, `publish` asks, `to-spec` regenerates, `status.py` reports it with `/to-spec <ID>`. None of them restates the comparison

## Change the state

Only on the PM's word: never inferred from the files, never as a side effect of another step. For `auto-build`'s build move the invocation is that word, and it runs only when nothing is open.

1. **Validate.**
   - The new state is one of the feature states (`specification`, `review`, `finished`) or one of the profile's `downstream`; an idea state (`idea`, `backlog`, `selected`) is not accepted; otherwise list the valid ones and stop
   - A marker (`tracking-from`, `build-state`, `truth-handover`) naming an unknown state → say so and stop
2. **Run the checks.** `python3 ../ask-matt/scripts/status.py move <ID> <new state>` from the repo root, for every move, every jump included (no move skips them). The script decides each check from the files; the PM is not asked about those
   - Each failed check is one reminder line: what failed, what it protects, how to proceed. The count is shown. Nothing is labelled `optional`
   - A line marked "the PM answers" is a question the script cannot decide: ask it
   - A check that passed shows nothing. A passed gate is not recorded anywhere: the next session asks again
3. **Show what is open** before writing: open or claimed decision tickets, the frontier, fog left in Not yet specified, resolved decision tickets newer than the spec file.
4. **Say what the move means**, read from the markers:
   - At or past `tracking-from`: a decision ticket filed from now on is due for the changelog entry; "due" is defined once in [../pipeline-rules/CHANGELOG-RULES.md](../pipeline-rules/CHANGELOG-RULES.md)
   - Entering `build-state`: the feature is built here
   - Entering `truth-handover`: the handover below
5. **Ask, then go on or stop.** The PM is never refused (D-02); a failed check is a reminder with a way to fix it
   - The PM fixes it → run the checks again
   - The PM moves anyway → the override is one dated line under Notes in the feature's `map.md`: `{date}: state-move override: {from} → {to}: {names of the failed checks}`. A move outside a feature (no map) leaves no line
   - `auto-build`'s build move runs the same checks and stops on a failure: its invocation is not consent to override
   - Between downstream states with decision tickets open: no extra rule; the checks above say what applies
   - Entering `truth-handover`: the conditions below
6. The PM confirms (for `auto-build`, the invocation, when no check failed) → write `State:`. Nothing else changes, except at the handover and except a band move, which is the same operation as the write: [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md), "Band moves" (crossing into or out of the profile's `truth-handover` state moves the feature folder)

- Any other move between states is allowed before the handover, forward or back
- A move back does not reopen resolved decision tickets, and never changes a decision ticket's `State:`

## The truth handover

On entering the profile's `truth-handover` state. Once per feature, and not undone. Steps 1 and 2 are the `open-decisions` and `spec-behind` checks above: reminders the PM may override (recorded as the step 5 line), not refusals. Step 3 is the PM's call.

```mermaid
flowchart LR
    A["nothing open"] --> B["spec renders every resolved decision ticket"]
    B --> S["soft list:<br/>confirmed or fixed, item by item"]
    S --> C["PM confirms"]
    C --> D["State + Frozen on the map"]
    D --> L["links recomputed, empty band folders removed"]
    L --> E["mover calls /to-spec: frozen header written"]
    E --> F["baseline fold-in, when the profile says so"]
```

1. **Nothing open.** Every open or claimed decision ticket is first resolved, or ruled out of scope (not done, or deferred to a linked idea). Otherwise list what is open and ask whether to go on.
2. **Spec current.** A resolved decision ticket newer than the spec → nudge `/to-spec <ID>` and ask whether to go on.
3. **Soft list.** Nothing can be repaired after the freeze. Show every item that applies; the PM confirms each one as it is, or fixes it first:
   - Implementation tickets still open (a tracker that cannot be read → say so; the PM answers)
   - Active decisions that no implementation ticket names
   - The test plan is older than the spec, or has unclear cases
   - No test run
   - No check since the spec was last regenerated
   - User docs not current: a document under `user-docs/` whose `Spec as of:` differs from the spec's header, or with open placeholders (`/user-docs update <ID>`)
4. **Confirm.** Tell the PM: from now on the code is the source of truth, no decision ticket is filed on this feature, a later wish is a new idea.
5. **Write the map.** `State:` set to the handover state; `Frozen: {date}` added below it. The band follows the handover state: move the whole folder to `features/closed/<ID>/` in the same operation, per "Band moves" in [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md): links recomputed, empty band folders and flat leftovers removed. Then run `python3 ../ask-matt/scripts/status.py links <ID>` from the repo root and show what it could not rewrite; the PM decides, nothing is guessed.
6. **Spec header.** The mover calls `to-spec` itself (Skill tool, "to-spec", with the feature id), no nudge: its last run on the feature renders the frozen header from the `Frozen:` line, in the spec and in every interaction spec file. This run is part of the handover, not an override, and `to-spec` does not ask the frozen question for it. The spec is not touched by hand. A run that fails → say so and name `/to-spec <ID>` as the step left; the handover is not otherwise undone.
7. **Baseline.** With `baseline.use: on` and `kept-current-by: spec`: once the spec carries the frozen header, the spec's behaviour rules fold into `baseline/` through the `fold` mode of [../baseline/SKILL.md](../baseline/SKILL.md) (`/baseline fold <ID>`; call the Skill tool with "baseline"). Any other setting: nothing to do here.

## The frozen rule

A map with a `Frozen:` line. One rule for every skill; no skill refuses on its own, and none offers its own variant.

- Before a skill writes on a frozen feature (files a decision ticket, redrafts the destination, changes `out-of-scope.md` or `State:`, regenerates the spec, writes a test plan or run, a review, a user doc or a publish), it asks once: "frozen since {date}; the code is the source of truth. Frozen; continue anyway?"
- Say the way back in the same line: a new idea linked to the feature, created per [../triage/IDEA-FORMAT.md](../triage/IDEA-FORMAT.md) on a yes
  - `Status: needs-triage`
  - Original: the PM's wording, verbatim
  - Link to the frozen feature: `Related to: <ID>`; also `Scope: specific` with the feature as target when the profile has a target type with `route: existing-feature`
  - Then nudge `/triage`
- The PM says continue → the override is recorded: a dated line `{date}: frozen override: {skill}, {what was written}` under Notes in the feature's `map.md`; then the skill goes on
- The PM says no, or does not answer → nothing is written
- The one last `/to-spec` run that renders the frozen header is part of the handover, not an override
- A frozen spec is never amended: no "overtaken" pointer, no note that later work supersedes it; the frozen header stays as the handover wrote it. The docs layer and the code hold the truth after the handover
- Superseded from a later feature: nothing is written in the frozen feature, no `Superseded by:` line, no heading or Answer change (trail per "Superseding" in [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md)); the claim stands qualified on the later decision ticket
- Reading stays open: the context lookup counts frozen features like any other
