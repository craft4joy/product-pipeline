---
name: auto-build
description: "Run a feature's chain from spec to tested build in one invocation - to-spec, check, spec-test plan, the moves to finished and build, to-tickets, implement-spec, spec-test run. Use when the user wants a feature built end to end without driving each skill by hand."
disable-model-invocation: true
argument-hint: '[F-12]'
---

# Auto build

Calls the skills of the chain in order and reports one line per step. It holds no rule of its own: findings, the profile and state moves are settled in the files linked below.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout. Needs `write-code` on and the write-code plugin ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "write-code"); each child skill checks its own preconditions.

## Invocation

`/auto-build F-12`

- The feature id is the only argument; any other is ignored
- No feature id → ask for one and stop

## The chain

1. `to-spec` on the feature id
2. `check cross-effects`, `check quality` and `spec-test plan`, on that spec; a filed decision ticket from any of them stops the run
3. Move to `finished`, then to the profile's `build-state` marker: [../wayfinder/STATE.md](../wayfinder/STATE.md), "Change the state", one move at a time; a state the feature is already in or past is not moved to again
4. `to-tickets`
5. `implement-spec`
6. `spec-test run`

Call each skill with the Skill tool; a user-invoked one cannot be called that way, so read its SKILL.md and follow it.

## Stops

A stop ends the run: no later step starts, the report says why.

- **A state move**: it runs the same checks as every move ([../wayfinder/STATE.md](../wayfinder/STATE.md), step 2). A failed check stops the run and shows the reminder; invoking `auto-build` is no consent to override it. What the profile's `peer-review` switch asks of the move to `finished` is one of those checks ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Peer review")
- **A finding**: [../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md) settles it, including the one retry, and auto-resolves what it calls certain. A decision ticket it files stops the run; the report names each by number and title
- **A question for the PM** in a child skill: `to-spec`'s changelog question, the `to-tickets` quiz, the `spec-test` settle, a merge request `implement-spec` would open when `write-code.merge-request` is `ask` ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "git"). The run stops with the question; it does not guess ([../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Unattended runs")

## Starting again

The PM resolves what stopped the run (decision tickets through `wayfinder`, a failed check by fixing it), then invokes `/auto-build F-12` again. Every new invocation starts at `to-spec` and goes on in order. Each skill's own already-done logic limits the work. The run never starts itself.

## The report

One line per step that ran, as it ends; a step never reached gets no line: the step, its outcome and the files it wrote.

```text
to-spec: done; features/open/F-12/F-12-spec.md
check cross-effects: stopped; decision tickets: 07 Duplicate rule
```

Writes no record of its own. Done when every step has ended with its line, or one step has stopped and no later one ran. A state move is a step of its own and gets its line (`move to finished: stopped; no-peer-review`).

Last line: the next step, printed from `status.py next <ID>` ([../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step").
