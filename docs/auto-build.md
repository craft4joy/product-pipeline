# auto-build

## What it does

Runs a feature's chain from spec to tested build in one invocation: `to-spec`, `check`, the test plan, the moves to `finished` and the build state, implementation tickets, implementation and the spec test. It prints one line per step and stops where a person is needed.

## When to use it

- The spec is settled and you want the build without driving each skill by hand
- To go step by step, or to answer questions along the way, call the single skills yourself (`to-spec`, `check`, `to-tickets`, `implement-spec`, `spec-test`)

## Common questions

**Does invoking it override a failed check at a state move?**
No. A failed check stops the run and shows the reminder; move the feature yourself if you choose to override.

**What happens when it stops?**
The report says why: decision tickets filed, a question from a child skill, or a failed check. Resolve it and invoke it again; it always starts again at `to-spec`.

**Does it skip review?**
No. The move to `finished` runs the same checks as any move, including the peer-review reminder when the profile asks for it.

## It's working if

- Each step ends with one report line naming its outcome and files
- A failed state-move check ends the run with the reminder shown and no later step started

## The practice behind it

Pipeline of existing skills (chain of responsibility over the skills' own rules); it adds no practice of its own. Findings handling follows the retry rule in `skills/pipeline-rules/FINDINGS.md`.
