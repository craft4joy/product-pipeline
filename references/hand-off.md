# Hand-off

Applies to every skill of the pipeline that works on a feature.

When the skill has finished its work:

1. Append one line to `progress.md` in the feature folder: the date and what was finished, in the words of the list below. Create the file if it does not exist. Never rewrite earlier lines. Write no line for an approval.
2. Name the next step in words, the same step `ask-product-pipeline` would name. If an approval of the PM is due first, name it.
3. Stop your turn. Do not start the next skill; the PM starts it in a later turn, by its command, by "ok", or by a number where choices are due. From one module to the next, the PM's agreement is that start: name the module, not the skill. From the plan to the build, the PM's approval of the plan is that start.
   - In a round of changes after the build, the PM's one yes is that start for all its steps: spec, tasks and build. The module sessions before the yes follow each other

## Choices

Where several steps can follow each other without the PM, the step that ends offers them as numbered choices, in these words.

After the last module:

```
1. Generate the spec
2. Generate the spec + AI review
```

After an AI review with questions, and whenever answers, a veto or a wish wait for a new spec:

```
1. Generate again
2. Generate again + AI review
```

- The PM answers with a number. Run these steps one after the other in this session until you need the PM; each writes its progress line. Nothing runs that the PM did not choose
- Name what the AI review means when you offer it: it takes longer and costs more
- No other step offers choices for several steps. In a round of changes there are no choices. The menu at the end of a build is something else

## The PM's "ok"

- When only one step can follow, the PM's "ok" starts it, without a command
- When an approval is due, "ok" gives that approval
- A question about a rule in the same message is not answered by it, as [rules on the spot](rules-on-the-spot.md) says
- It never starts `close-feature`: the release closes the feature
- After the approved spec it starts neither the plan step nor the handing over to the devs: ask which way
- Where choices are due it starts nothing: show them again
- What the build asks before it starts stays as it is

## Who commits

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
| `spec-ai-review` | `<date> answers saved, spec not generated again`, when the PM answered without a number |
| `writing-plans` | `<date> plan written`; again once the tasks of a round of changes are in the plan |
| `finishing-a-development-branch` | `<date> build done` |
| `finishing-a-development-branch`, `close-feature` | `<date> merge request created` |
| `finishing-a-development-branch` | `<date> build discarded` |
| `close-feature` | `<date> released` |

`finishing-a-development-branch` writes each of its lines right after it happened.

A spec generated again in the plan step, at the end of the build, in a round of changes, at the release or after a discard writes no line and keeps the feature's next step.
