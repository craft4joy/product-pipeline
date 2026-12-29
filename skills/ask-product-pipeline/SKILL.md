---
name: ask-product-pipeline
description: Says where a feature stands and what comes next, lists all open features, or names the skill that fits a situation. Reads only the progress files, the `Round` lines of the wanted changes, for an open merge request `build.md` and the result of the test run in GitHub, for a planned build the open gaps of its check, the number of ideas, what the checks cost when the PM asks, and whether the workspace is set up and up to date; writes nothing.
disable-model-invocation: true
argument-hint: "[feature ID, for example F-14]"
---

# Ask Product Pipeline

You only read; you write no file. Everything the PM reads follows [refer-by-name](../../references/refer-by-name.md). For a feature ID, follow [which feature](../../references/which-feature.md).

## First: is the workspace set up?

`<plugin>` below is the folder of this plugin.

- Check only whether the file is there: with no `pipeline.yaml` in the workspace, `/setup` is the next step, whatever the PM asks
- With the file there, run `node <plugin>/hooks/workspace-update.mjs --check .`
- When it prints a line, name `/setup` in addition to the next step, and say why in the line's words

## Where a feature stands

Read only `progress.md` of the feature (`features/open/<ID>/`) and the `Round` lines of its `wanted-changes.md`, no other file; only "An open merge request" and "A build with an open gap" below read more. The progress lines are listed in [the hand-off rules](../../references/hand-off.md). The last line that the table names gives the state; only for a generated spec it also counts whether a `spec reviewed` line stands before it:

| # | Phase | State | Last line in the progress file | Next step |
|---|---|---|---|---|
| 1 | Spec | opened | none, or `intent saved` | the broad step: `/interview-me` then `/idea-refine`, or `/brainstorming`; after `intent saved`: `/idea-refine` |
| 2 | Spec | broad picture done | `broad step done`; for a constitution alignment, which the check opened by itself, `constitution alignment opened` or `constitution alignment started` | the capability map: `/spec-driven-development` |
| 3 | Spec | modules in progress | `capability map written`, or a `module "…" done` without "all modules done" | approve the capability map if not done yet, then the next module session: `/spec-driven-development` |
| 4 | Spec | modules done | `module "…" done, all modules done` | the first choices |
| 5 | Spec | spec generated | `spec generated, version <n>`, no `spec reviewed` line before it | `/spec-ai-review` |
| 6 | Spec | open questions | `spec reviewed, …` with more than 0 open questions, `spec generated, version <n>, <k> open questions`, or `answers saved, spec not generated again` | the PM's answers to the open questions, together with a number of the second choices; the questions stand in `review/summary.md` as Q1, Q2, …, without a review of this version in the spec under "Open questions" |
| 7 | Spec | reviewed | `spec reviewed, …, 0 open questions`, `open questions ignored`, or `spec generated, version <n>` with a `spec reviewed` line before it | the PM's approval of the spec, then `/writing-plans`, or hand the spec and its tests to the devs; after the devs delivered: the check of what they built, `/spec-test`, or without it `/close-feature` |
| 8 | Build | plan written | `plan written` | the PM's approval of the plan, which starts the build; after an interruption or a stop, start the build again: `/subagent-driven-development` or `/executing-plans`, both go on in the saved way; with an open gap, as "A build with an open gap" below reads: the PM's decision on it |
| 9 | Build | build done | `build done` | the PM chooses to push or to keep the branch; while the choice is open or after "keep": start the build again to push or to change something, or `/close-feature`, which adds the docs tree to the branch before the PM merges |
| 10 | Build | merge request created | `merge request created` | "The next step" in [the test run](../../references/test-run.md), by the result that "An open merge request" below reads; when nothing holds it back, the PM merges it, then `/close-feature` |
| 11 | Build | build discarded | `build discarded` | start the build again, or change the plan: `/writing-plans` |
| 12 | Build | build checked | `build checked, <n> points open, <m> with the devs` | a point is open: the PM's decision on it, or `/close-feature` as it is; none is open, but some are with the devs: `/spec-test` again after their fix, or `/close-feature` without it; else `/close-feature` |
| 13 | Ship | released, or closed without a release | `released`, or `closed without a release` | after `released`: `/close-feature` finishes the cleanup and the move; after `closed without a release`: none, or while the folder is still in `features/open/`, `/spec-driven-development`, which moves it |

A round of changes is open when the last `Round <n>:` line of `wanted-changes.md` is neither `built` nor `not built`: the next step is to start the build again, whatever the state says, and never the approval of the plan.

"The first choices" and "the second choices" stand under "Choices" in [the hand-off rules](../../references/hand-off.md): show them as they are. A number the PM gives then starts these steps.

Answer with the feature's ID and name, its phase and state, the next step, and in one sentence why.

### An open merge request

Only in state 10. Read the `Merge request:` and `Merged:` lines of the feature's `build.md`. For each repo with a `Merge request:` line and no later `Merged:` line run `node <plugin>/scripts/test-run.ts result <workspace> <repo> <branch>`, with the branch of its `Repo:` or `Docs home:` line, and without `--wait`.

- Name the result in plain words, with the next step. Look for no cause here: the fix does that
- `none` without `lock: on`, or it refuses the repo: say nothing about tests
- It prints `lock: missing`: say that the lock is not set yet, and that the next push, fix, release or `/setup` that sees a passed run sets it

### A build with an open gap

Only in state 8, and only when the feature folder holds `checks/`: run `node <plugin>/scripts/spec-check.ts open <feature folder> <docs tree> --look`, with `docs/behaviour` in the normal folder of the docs home. It shows a point that starts with `gap`: the build has ended, and the next step is the PM's decision which side is right. Name each gap in half a sentence, without its number; starting the build again shows them in full.

## All open features

For each folder under `features/open/`: ID, name, phase, state, next step; one line each, oldest first. In state 10 the next step comes from "The next step" in [the test run](../../references/test-run.md) here too, with the results read at the same time.

No open feature: run `node <plugin>/scripts/ideas.ts count <workspace>`. When it prints not `0 ideas`, name the choice of what comes next in the idea backlog, `/backlog` with "what should I build next?", next to the broad step; else only the broad step.

## Which skill fits

When the PM describes a situation instead of naming a feature, name the skill and why:

- The workspace is not set up yet, or the check above prints a line: `/setup`
- The PM has an idea for later, wants to see or sort the ideas, or does not know what to do next: `/backlog`, the idea backlog
- A new feature, still vague, also one that starts from ideas or an initiative (`/interview-me i12 i14`, `/interview-me in4`): `/interview-me`, then `/idea-refine`; or `/brainstorming` for one conversation that ends in a design doc
- A one-pager or design doc is ready, or the check opened a constitution alignment: `/spec-driven-development` for the capability map
- The next module: `/spec-driven-development`
- All modules done: the first choices; a module file changed: `/spec-generate`
- A spec without a review: `/spec-ai-review`
- The devs say that a feature is built, or have fixed what a check found: `/spec-test`
- An approved spec the PM wants to build alone: `/writing-plans`
- An approved plan, an interrupted build or a round of changes that was cut off: `/subagent-driven-development` or `/executing-plans`
- A message that did not land: `/wait-what`
- The PM wants to write or change a skill of their own: `/writing-for-agents`
- The PM wants to know whether the tests passed in GitHub, or wants a failed run fixed: `/finishing-a-development-branch`, or the PM just says so
- A change wanted after a build, feedback on its merge request, or a build to throw away: `/finishing-a-development-branch`
- The feature is released, or its branches are merged: `/close-feature`
- The PM wants to know what the spec generation, the AI reviews or the checks cost so far: no skill; answer as [what checking costs](../../references/check-costs.md) says
- The product has no docs tree yet: `/onboard-docs`
