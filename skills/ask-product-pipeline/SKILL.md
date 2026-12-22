---
name: ask-product-pipeline
description: Says where a feature stands and what comes next, lists all open features, or names the skill that fits a situation. Reads only the progress files and whether the workspace is set up; writes nothing.
disable-model-invocation: true
argument-hint: "[feature ID, for example F-14]"
---

# Ask Product Pipeline

You only read; you write no file. Everything the PM reads follows [refer-by-name](../../references/refer-by-name.md). For a feature ID, follow [which feature](../../references/which-feature.md).

## First: is the workspace set up?

Check only whether the file is there: with no `pipeline.yaml` in the workspace, `/setup` is the next step, whatever the PM asks.

## Where a feature stands

Read only `progress.md` of the feature (`features/open/<ID>/`), not its other files. Its lines are listed in [the hand-off rules](../../references/hand-off.md). The last relevant line gives the state:

| # | Phase | State | Last line in the progress file | Next step |
|---|---|---|---|---|
| 1 | Spec | opened | none, or `intent saved` | the broad step: `/interview-me` then `/idea-refine`, or `/brainstorming`; after `intent saved`: `/idea-refine` |
| 2 | Spec | broad picture done | `broad step done` | the capability map: `/spec-driven-development` |
| 3 | Spec | modules in progress | `capability map written`, or a `module "…" done` without "all modules done" | approve the capability map if not done yet, then the next module session: `/spec-driven-development` |
| 4 | Spec | modules done | `module "…" done, all modules done` | `/spec-generate` |
| 5 | Spec | spec generated | `spec generated, version <n>` | `/spec-ai-review` |
| 6 | Spec | open questions | `spec reviewed, …` with more than 0 open questions | answer them in the module files, then `/spec-generate` |
| 7 | Spec | reviewed | `spec reviewed, …, 0 open questions` | the PM's approval of the spec, then `/writing-plans`, or hand the spec to the devs; after release: `/close-feature` |
| 8 | Build | plan written | `plan written` | the PM's approval of the plan, which starts the build; after an interruption or a stop, start the build again: `/subagent-driven-development` or `/executing-plans`, both go on in the saved way |
| 9 | Build | build done | `build done` | the PM chooses: merge, merge request or keep the branch; starting the build again shows the choices |
| 10 | Build | merge request created | `merge request created` | the PM merges it, then `/close-feature` |
| 11 | Build | merged locally | `merged locally` | `/close-feature` |
| 12 | Build | build discarded | `build discarded` | start the build again, or change the plan: `/writing-plans` |
| 13 | Ship | released | `released` | `/close-feature` finishes the merge, the scan and the move in the same run |

Answer with the feature's ID and name, its phase and state, the next step, and in one sentence why.

## All open features

For each folder under `features/open/`: ID, name, phase, state, next step; one line each, oldest first.

## Which skill fits

When the PM describes a situation instead of naming a feature, name the skill and why:

- The workspace is not set up yet, or a new plugin version is installed: `/setup`
- A new feature, still vague: `/interview-me`, then `/idea-refine`; or `/brainstorming` for one conversation that ends in a design doc
- A one-pager or design doc is ready: `/spec-driven-development` for the capability map
- The next module: `/spec-driven-development`
- All modules done, or a module file changed: `/spec-generate`
- A spec without a review: `/spec-ai-review`
- An approved spec the PM wants to build alone: `/writing-plans`
- An approved plan, or an interrupted build: `/subagent-driven-development` or `/executing-plans`
- A message that did not land: `/wait-what`
- The feature is released: `/close-feature`
- The product has no docs tree yet: `/onboard-docs`
