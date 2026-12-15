---
name: auto-build
description: "Run a feature's whole chain from spec to tested build - to-spec, check and the test plan, the move to build, tickets, implementation and the spec test - reporting one line per step."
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

When both file into the same round, the analysis stays parallel and the filing does not: the round row and the decision ticket numbers are written once, one step's filing after the other's.

Each step is its own skill's run: call that skill with the Skill tool; a user-invoked one cannot be called that way, so read its SKILL.md and follow it instead.

1. **`to-spec`** on the feature id: the spec is regenerated in full.
2. **`check` and `spec-test plan`**, at the same time and both on that spec: start both before waiting for either.
3. **Move to build**: the build move below; it runs only when the spec half leaves nothing open.
4. **`to-tickets`** on the feature id: the spec is cut into implementation tickets.
5. **`implement-spec`**: the implementation tickets are built on an integration branch.
6. **`spec-test run`** on the feature id: a verdict per case against that build.

A step that stops ends the run: no later step starts.

A new invocation resumes at the step that stopped, never at the start: it reads the map and the feature folder for where the run stands.
- Already past the spec half → the spec half is not run again.
- The round it stopped on is resolved → the chain does not restart before that step.

## The build move

Step 3, after the spec half. The target is the profile's `build-state` marker ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)); the skill names no state of its own.

```mermaid
flowchart TD
    A["spec half done"] --> B{"anything open?"}
    B -->|"open round, open or claimed decision ticket, Not yet specified"| C["show it, ask the PM, stop"]
    B -->|nothing| D["STATE.md: validate, show what is open, write State:"]
    D --> E["to-tickets"]
```

- The move is blocked by anything open:
  - A round `open` in the map's Rounds
  - A decision ticket `Status: open`
  - A decision ticket `Status: claimed`
  - An item under Not yet specified
- Blocked → show what is open and ask the PM; stop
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

- A step that files a round stops the chain: no later step starts, and the report carries the round id and its decision tickets.
- A step whose fix pass fixed every finding runs its test once more, in full, before the chain goes on.
- A certain fix found by `spec-test run` goes back to `implement-spec`; its second run is the whole plan again, a new test run.
- Anything the second run still finds is reported: the run fixes it no further, and a round it files stops the run.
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
    A["Run"] -->|"A round opens"| B["Stop: the round and its decision tickets"]
    B --> C["PM resolves the round"]
    C -->|"New invocation: /auto-build F-12"| D["Continue from the map, the oldest open round first"]
    D --> A
    A -->|"push: ask or merge-request: ask"| E["Stop and ask the PM"]
    E -->|Yes| F["Push or open the merge request"]
    E -->|No| G["Nothing pushed, no merge request"]
```

- The run never starts itself: no background process watches the map.
- A round the PM has resolved continues only on a new invocation, `/auto-build <feature-id>`; the stopped run does not go on by itself.
- The new invocation reads the feature's map and continues from it, the oldest open round first; a round id as an argument adds nothing.
- An ask is answered in the run; a round is not.

## The report

One line per step, as it ends: the step, its outcome and the files it wrote.

```text
to-spec: done; features/open/F-12/F-12-spec.md
check: done; features/open/F-12/material/check-cross-effects-1.md
spec-test plan: stopped; features/open/F-12/tests/test-plan.md; round check-2; decision tickets: Plan unclear case, Duplicate rule, Missing boundary
```

At a stop, the line adds the round id and the list of its decision tickets, by name.

## What the run leaves behind

Its record is the step skills' records, the round rows and the map. `auto-build` writes no record of its own.

Done when: every step has ended with its line, or one step has stopped and no later one ran.
