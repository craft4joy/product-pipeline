---
name: ask-product-pipeline
description: Says where a feature stands and what comes next, lists all open features, or names the skill that fits a situation. Reads only the progress files, the `Round` lines of the wanted changes, the list of ideas and whether the workspace is set up and up to date; writes nothing.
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

Read only `progress.md` of the feature (`features/open/<ID>/`) and the `Round` lines of its `wanted-changes.md`, no other file. The progress lines are listed in [the hand-off rules](../../references/hand-off.md). The last line that the table names gives the state; only for a generated spec it also counts whether a `spec reviewed` line stands before it:

| # | Phase | State | Last line in the progress file | Next step |
|---|---|---|---|---|
| 1 | Spec | opened | none, or `intent saved` | the broad step: `/interview-me` then `/idea-refine`, or `/brainstorming`; after `intent saved`: `/idea-refine` |
| 2 | Spec | broad picture done | `broad step done` | the capability map: `/spec-driven-development` |
| 3 | Spec | modules in progress | `capability map written`, or a `module "…" done` without "all modules done" | approve the capability map if not done yet, then the next module session: `/spec-driven-development` |
| 4 | Spec | modules done | `module "…" done, all modules done` | the first choices |
| 5 | Spec | spec generated | `spec generated, version <n>`, no `spec reviewed` line before it | `/spec-ai-review` |
| 6 | Spec | open questions | `spec reviewed, …` with more than 0 open questions, or `answers saved, spec not generated again` | the PM's answers to the open questions, together with a number of the second choices; the questions stand in `review/summary.md` as Q1, Q2, … |
| 7 | Spec | reviewed | `spec reviewed, …, 0 open questions`, or `spec generated, version <n>` with a `spec reviewed` line before it | the PM's approval of the spec, then `/writing-plans`, or hand the spec to the devs; after the devs delivered: `/close-feature` |
| 8 | Build | plan written | `plan written` | the PM's approval of the plan, which starts the build; after an interruption or a stop, start the build again: `/subagent-driven-development` or `/executing-plans`, both go on in the saved way |
| 9 | Build | build done | `build done` | the PM chooses to push or to keep the branch; while the choice is open or after "keep": start the build again to push or to change something, or `/close-feature`, which adds the docs tree to the branch before the PM merges |
| 10 | Build | merge request created | `merge request created` | the PM merges it, then `/close-feature` |
| 11 | Build | build discarded | `build discarded` | start the build again, or change the plan: `/writing-plans` |
| 12 | Ship | released | `released` | `/close-feature` finishes the cleanup and the move |

A round of changes is open when the last `Round <n>:` line of `wanted-changes.md` is neither `built` nor `not built`: the next step is to start the build again, whatever the state says, and never the approval of the plan.

"The first choices" and "the second choices" stand under "Choices" in [the hand-off rules](../../references/hand-off.md): show them as they are. A number the PM gives then starts these steps.

Answer with the feature's ID and name, its phase and state, the next step, and in one sentence why.

## All open features

For each folder under `features/open/`: ID, name, phase, state, next step; one line each, oldest first.

No open feature: run `node <plugin>/scripts/ideas.ts list <workspace> --state all`. When it shows ideas, name `/ideas` next to the broad step as what can come next; else only the broad step.

## Which skill fits

When the PM describes a situation instead of naming a feature, name the skill and why:

- The workspace is not set up yet, or the check above prints a line: `/setup`
- The PM has an idea for later, wants to sort ideas, or does not know what to do next: `/ideas`, the idea backlog
- A new feature, still vague, also one that starts from ideas (`/interview-me i12 i14`): `/interview-me`, then `/idea-refine`; or `/brainstorming` for one conversation that ends in a design doc
- A one-pager or design doc is ready: `/spec-driven-development` for the capability map
- The next module: `/spec-driven-development`
- All modules done: the first choices; a module file changed: `/spec-generate`
- A spec without a review: `/spec-ai-review`
- An approved spec the PM wants to build alone: `/writing-plans`
- An approved plan, an interrupted build or a round of changes that was cut off: `/subagent-driven-development` or `/executing-plans`
- A message that did not land: `/wait-what`
- The PM wants to write or change a skill of their own: `/writing-for-agents`
- A change wanted after a build, feedback on its merge request, or a build to throw away: `/finishing-a-development-branch`
- The feature is released, or its branches are merged: `/close-feature`
- The product has no docs tree yet: `/onboard-docs`
