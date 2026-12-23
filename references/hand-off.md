# Hand-off

Applies to every skill of the pipeline that works on a feature.

When the skill has finished its work:

1. Append one line to `progress.md` in the feature folder: the date and what was finished, in the words of the list below. Create the file if it does not exist. Never rewrite earlier lines. Write no line for an approval.
2. Name the next step in words, the same step `ask-product-pipeline` would name. If an approval of the PM is due first, name it.
3. Stop your turn. Do not start the next skill; the PM starts it in a later turn. From one module to the next, the PM's agreement is that start: name the module, not the skill. From the plan to the build, the PM's approval of the plan is that start.
   - In a round of changes after the build, the PM's one yes is that start for all its steps: spec, tasks and build. The module sessions before the yes follow each other

Only the build and the release commit:

- The build in its worktree
- The release only what the docs tree and rules check wrote, on a branch
- After every other step, and for the changes in the workspace, the PM commits

## An idea along the way

In any step the PM can note an idea by saying so, for example "note this as an idea". Follow "Note an idea" in [the idea backlog](idea-backlog.md), then go on where you were. It changes neither the progress file nor the next step.

## Progress lines

`ask-product-pipeline` reads the state from these lines, so use these words:

| Skill | Line |
|---|---|
| `interview-me` | `<date> intent saved` |
| `idea-refine`, `brainstorming` | `<date> broad step done` |
| `spec-driven-development`, Phase 0 | `<date> capability map written` |
| `spec-driven-development`, Phase 1 | `<date> module "<name>" done`; for the last module of the map: `<date> module "<name>" done, all modules done` |
| `spec-generate` | `<date> spec generated, version <n>` |
| `spec-ai-review` | `<date> spec reviewed, version <n>, <k> open questions` |
| `writing-plans` | `<date> plan written`; again once the tasks of a round of changes are in the plan |
| `finishing-a-development-branch` | `<date> build done` |
| `finishing-a-development-branch`, `close-feature` | `<date> merge request created` |
| `finishing-a-development-branch` | `<date> build discarded` |
| `close-feature` | `<date> released` |

`finishing-a-development-branch` writes each of its lines right after it happened.

A spec generated again in the plan step, at the end of the build, in a round of changes, at the release or after a discard writes no line and keeps the feature's next step.
