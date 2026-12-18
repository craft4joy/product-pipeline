---
name: auto-build
description: "Run a feature's whole chain from spec to tested build - to-spec, check and the test plan, the move to build, implementation tickets, implementation and the spec test - reporting one line per step."
disable-model-invocation: true
argument-hint: '[F-12]'
---

# Auto build

One invocation carries a feature from its spec to its tested build: each step starts after the one before it has succeeded, and the run reports every step as it ends.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout.

## Invocation

`/auto-build F-12`

- The feature id is the only argument
- Any other argument is ignored: `/auto-build F-12 step-1` runs exactly as `/auto-build F-12`
- No feature id → ask for one and stop

## The chain

```mermaid
flowchart TD
    A["to-spec"] --> B["check"]
    A --> C["spec-test plan"]
    B --> D["move to build"]
    C --> D
    D --> E["to-tickets"]
    E --> F["implement-spec"]
    F --> G["spec-test run"]
```

`check` and `spec-test plan` run in parallel, both on the spec `to-spec` has just written.

The spec half - `to-spec`, `check` and `spec-test plan` - runs while the feature is in `specification` ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "write-code"), and the feature stays there until the build move changes it.

When both file decision tickets, the analysis stays parallel and the filing does not: each step finishes, then files its decision tickets, one step's filing after the other's, so the numbers are written once. The run then stops once, and the report lists every filed decision ticket by number and title.

Each step is its own skill's run: call that skill with the Skill tool; a user-invoked one cannot be called that way, so read its SKILL.md and follow it instead.

1. **`to-spec`** on the feature id: the spec is regenerated in full.
2. **`check` and `spec-test plan`**, at the same time and both on that spec: start both before waiting for either.
3. **Move to build**: the build move below; it runs only when the spec half leaves nothing open.
4. **`to-tickets`** on the feature id: the spec is cut into implementation tickets.
5. **`implement-spec`**: the implementation tickets are built on an integration branch.
6. **`spec-test run`** on the feature id: a verdict per case against that build.

A step that stops ends the run: no later step starts.

A new invocation reads the feature folder for where the run stands; [Starting again after a stop](#starting-again-after-a-stop) says where it resumes or restarts.
- Already past the spec half → the spec half is not run again, unless a restart at `to-spec` applies.
- The decision tickets the stopped step filed are resolved or ruled out of scope → the chain does not restart before that step, unless a restart at `to-spec` applies.

## The build move

Step 3, after the spec half. The target is the profile's `build-state` marker ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)); the skill names no state of its own.

```mermaid
flowchart TD
    A["spec half done"] --> B{"anything open?"}
    B -->|"open or claimed decision ticket, Not yet specified"| C["show it, ask the PM, stop"]
    B -->|nothing| D["STATE.md: validate, show what is open, write State:"]
    D --> E["to-tickets"]
```

- The move is blocked by anything open:
  - A decision ticket `Status: open` or `Status: claimed`
  - An item under Not yet specified
- Blocked, or any check of `python3 ../ask-matt/scripts/status.py move <ID> <build-state>` failed (the same checks as every state move, [../wayfinder/STATE.md](../wayfinder/STATE.md), step 2) → show what is open or failed and ask the PM; stop. The invocation is not consent to override a failed check
  - The feature stays where it is
  - No later step starts
- Nothing open → follow [../wayfinder/STATE.md](../wayfinder/STATE.md), "Change the state"
  - Validate the target state
  - Show what is open
  - Write the `State:` line
- The invocation is the PM's word for the move
- `auto-build` is the writer of that line, as `wayfinder` is for a manual move

## Findings

What a step finds is settled once, in [../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md); this section only applies it to the run.

- A step that files decision tickets stops the chain: no later step starts, and the report names them by number and title.
- A step whose fix pass fixed every finding runs its test once more, in full, before the chain goes on.
- A certain fix found by `spec-test run` goes back to `implement-spec`; its second run is the whole plan again, a new test run.
- Anything the second run still finds is reported: the run fixes it no further, and a decision ticket it files stops the run.
- One retry per step, never two.

## A profile ask

Before the run pushes or opens a merge request, `write-code.push` and `write-code.merge-request` in the profile ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "write-code") decide what it does:

| Key | The run |
|---|---|
| `push` | `ask`: stops before pushing and asks the PM, pushes only on a yes; `always`: pushes without asking; `never`: does not push |
| `merge-request` | `ask`: stops before opening it and asks, opens it only on a yes; `never`: opens no merge request |

- Read both values from `pipeline.yaml` › `write-code`; never assume one.
- An ask is a question for the PM, so it stops the run: nothing is pushed and no merge request is opened before the answer.
- A yes pushes or opens it; a no leaves it undone.

## Starting again after a stop

```mermaid
flowchart TD
    A["Run"] -->|"decision tickets filed"| B["Stop: the decision tickets by number and title"]
    B --> C["PM resolves or rules them out of scope"]
    C -->|"New invocation: /auto-build F-12"| D{"Resolved: newer than the spec's Generated?"}
    D -->|"a resolved decision ticket, or both kinds"| E["Restart at to-spec; every later step runs again in order"]
    D -->|"only out-of-scope decision tickets"| F["Resume at the step that stopped, on the existing spec"]
    F --> G["After the last step: one final to-spec"]
    E --> A
    A -->|"push: ask or merge-request: ask"| H["Stop and ask the PM"]
    H -->|Yes| I["Push or open the merge request"]
    H -->|No| J["Nothing pushed, no merge request"]
```

- The run never starts itself: no background process watches the feature.
- The PM's resolving continues the run only on a new invocation, `/auto-build <feature-id>`; the stopped run does not go on by itself.
- The new invocation compares each resolved or out-of-scope decision ticket's `Resolved:` stamp with the spec's `Generated` stamp; no map row and no id as an argument adds anything.
- A decision ticket `Status: resolved` newer than the spec → restart at `to-spec`, even when the run was past the spec half; an applied decision that removes behaviour counts the same.
- Only decision tickets `Status: out-of-scope` newer than the spec → resume at the step that stopped, on the existing spec.
  - After the last step, one final `to-spec` renders the new out-of-scope items and writes a changelog entry when one is due.
  - `check`, `spec-test plan` and the tests are not run again.
- Both kinds newer → restart at `to-spec`.
- After a restart every later step runs again in order: `check` and `spec-test plan`, the build move (nothing to do when already in `build-state`), `to-tickets`, `implement-spec`, `spec-test run`.
  - Each skill's own already-delivered logic limits the work; `to-tickets` cuts only decisions the implementation tickets do not deliver yet.
  - No step is added.
- An ask is answered in the run; a stop for decision tickets is not.

## The report

One line per step, as it ends: the step, its outcome and the files it wrote.

```text
to-spec: done; features/open/F-12/F-12-spec.md
check: done; features/open/F-12/material/check-cross-effects-1.md
spec-test plan: stopped; features/open/F-12/tests/test-plan.md; decision tickets: 07 Plan unclear case, 08 Duplicate rule, 09 Missing boundary
```

At a stop, the line adds the filed decision tickets, each by number and title.

## What the run leaves behind

Its record is the step skills' records and the map. `auto-build` writes no record of its own.

Done when: every step has ended with its line, or one step has stopped and no later one ran.
