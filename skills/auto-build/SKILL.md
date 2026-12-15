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

Each step is its own skill's run: call that skill with the Skill tool; a user-invoked one cannot be called that way, so read its SKILL.md and follow it instead.

1. **`to-spec`** on the feature id: the spec is regenerated in full.
2. **`check` and `spec-test plan`**, at the same time and both on that spec: start both before waiting for either.
3. **Move to build**: follow [../wayfinder/STATE.md](../wayfinder/STATE.md) for the state change and for what must be true before it.
4. **`to-tickets`** on the feature id: the spec is cut into implementation tickets.
5. **`implement-spec`**: the implementation tickets are built on an integration branch.
6. **`spec-test run`** on the feature id: a verdict per case against that build.

A step that stops ends the run: no later step starts.

## A profile ask

Before the run pushes or opens a merge request, `write-code.push` and `write-code.merge-request` in the profile decide what it does:

| Key | Value | The run |
|---|---|---|
| `push` | `ask` | stops before pushing and asks the PM; pushes only on a yes |
| `push` | `never` | does not push |
| `push` | `always` | pushes without asking |
| `merge-request` | `ask` | stops before opening the merge request and asks; opens it only on a yes |
| `merge-request` | `never` | opens no merge request |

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
