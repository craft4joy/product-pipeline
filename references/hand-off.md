# Hand-off

Applies to every skill of the pipeline that works on a feature.

When the skill has finished its work:

1. Append one line to `progress.md` in the feature folder: the date and what was finished, in the words of the list below. Create the file if it does not exist. Never rewrite earlier lines. Write no line for an approval.
2. Look up the constitution check, only when your next message ends a step that wrote a progress line in this turn, once: `node <plugin>/scripts/constitution-check.ts due <workspace>; node <plugin>/scripts/constitution-check.ts notice <workspace>`, in one call. The release does it as "At the release" in [the constitution check](constitution-check.md) says; `ask-product-pipeline`, `wait-what`, `backlog` and `setup` never do it
   - It prints nothing, or fails: say nothing about it
   - Lines that start with `due:`, `overruled:` or `out of date:`: start the check in the background, as [the constitution check](constitution-check.md) says, and go on
   - The line that starts with `The check of the constitution found something` is a notice for the PM: put it as it is into a line of its own in this message. The question or next step stays the same
   - Ignore every other line, such as an error
3. Name the next step in words, the same step `ask-product-pipeline` would name. If an approval of the PM is due first, name it.
4. Stop your turn. Do not start the next skill; the PM starts it in a later turn, by its command, by "ok", or by a number where choices are due. From one module to the next, the PM's agreement is that start: name the module, not the skill. From the plan to the build, the PM's approval of the plan is that start.
   - In a round of changes after the build, the PM's one yes is that start for all its steps: spec, tasks and build. The module sessions before the yes follow each other

## Choices

Where several steps can follow each other without the PM, the step that ends offers them as numbered choices, in these words.

After the last module:

```
1. Generate the spec
2. Generate the spec + AI review
```

After a generation or an AI review with open questions, and whenever answers, a veto or a wish wait for a new spec:

```
1. Generate again
2. Generate again + AI review
3. Go on without answers
```

- The PM answers with a number. Run these steps one after the other in this session until you need the PM; each writes its progress line. Nothing runs that the PM did not choose
- Offer the third only while a question is open. 3 approves the spec: each question without an answer gets ` — ignored by the PM` at its end under "Open questions" in its module file, and its test stays `(unclear)`. Answers together with 3 are saved and the spec is generated again before it counts as approved
- An ignored question is not asked again, by no later step, unless the behaviour it is about changes: then the mark goes
- Name what the AI review means when you offer it: it takes longer and costs more
- No other step offers choices for several steps. In a round of changes there are no choices. The menu at the end of a build is something else

## The PM's "ok"

- When only one step can follow, the PM's "ok" starts it, without a command
- When an approval is due, "ok" gives that approval
- A question about a constitution entry in the same message, or the offer to bring one forward, is not answered by it, as [entries on the spot](entries-on-the-spot.md) says
- After a check against the spec with open points it takes every suggestion, as "The PM decides" in [the check against the spec](spec-check.md) says
- It never starts `close-feature`: the release closes the feature
- After the approved spec it starts neither the plan step nor the handing over to the devs: ask which way
- Where choices are due it starts nothing: show them again
- What the build asks before it starts stays as it is

## Who commits

Only the build and the release commit to a code repo:

- The build in its worktree
- The release only what the docs tree check wrote, that is the docs tree and the product constitution with its glossary and the rejected candidates, on the feature branch or on one it made for it; and the entries for all products, on a branch of the global constitution
- Five exceptions:
  - Bringing an entry forward, on a branch of its own
  - Creating the missing tests of existing behaviours, or correcting them after checking them again, on a branch of its own
  - `setup`, when it migrates, moves entries up, or brings or removes the test run in GitHub, each on a branch of its own; while migrating, it also commits on the branches of open features
  - The fix of a failed run in GitHub or of a conflict, where [the fix of a failed run](test-run-fix.md) says
  - Bringing a merge request up to date, when the PM says so
- After every other step, and for the changes in the workspace, the PM commits

The spec, its tests in `tests.md` and the runs of each check in `checks/` belong to the feature folder, not to a code repo.

## An idea along the way

In any step the PM can note an idea by saying so, for example "note this as an idea". Follow "Note an idea" in [the idea backlog](idea-backlog.md), then go on where you were. It changes neither the progress file nor the next step.

## Progress lines

`ask-product-pipeline` reads the state from these lines, so use these words:

| Skill | Line |
|---|---|
| `interview-me` | `<date> intent saved` |
| `idea-refine`, `brainstorming` | `<date> broad step done` |
| the constitution check, by its script | `<date> constitution alignment opened` |
| `spec-driven-development`, at the start of a constitution alignment | `<date> constitution alignment started` |
| `spec-driven-development`, Phase 0 | `<date> capability map written` |
| `spec-driven-development`, Phase 1 | `<date> module "<name>" done`; for the last module of the map: `<date> module "<name>" done, all modules done` |
| `spec-driven-development`, for a constitution alignment with nothing left | `<date> closed without a release` |
| `spec-generate` | `<date> spec generated, version <n>`; with questions the PM has not ignored: `<date> spec generated, version <n>, <k> open questions` |
| `spec-ai-review` | `<date> spec reviewed, version <n>, <k> open questions` |
| `spec-ai-review` | `<date> answers saved, spec not generated again`, when the PM answered without a number |
| `spec-ai-review` | `<date> open questions ignored`, when the PM went on without answers |
| `writing-plans` | `<date> plan written`; again once the tasks of a round of changes are in the plan |
| `spec-test` | `<date> build checked, <n> points open, <m> with the devs`; again after the PM's decision |
| `finishing-a-development-branch` | `<date> build done` |
| `finishing-a-development-branch`, `close-feature` | `<date> merge request created` |
| `finishing-a-development-branch` | `<date> build discarded` |
| `close-feature` | `<date> released` |

`finishing-a-development-branch` writes each of its lines right after it happened.

A spec generated again in the plan step, at the end of the build, in a round of changes, at the release or after a discard writes no line and keeps the feature's next step.
