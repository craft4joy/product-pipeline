---
name: spec-generate
description: "Generates a feature's spec from its feature folder: the change to the docs tree (change.md) and the rendered spec (spec.md). Use when every module of a feature's capability map has a module file, or when a module file changed and the spec must be generated again."
argument-hint: "[feature ID, for example F-14]"
---

# Spec Generate

## Overview

Turns a feature's broad-step result and all its module files into its spec. The spec is stored as a change to the docs tree (`change.md`) and shown as a rendered spec (`spec.md`) that devs and reviewers read without knowing the tree. The spec is generated, never edited by hand.

## When to Use

- Every module of the capability map has a module file
- A module file changed (a review correction, a new decision during delivery): generate again

**When NOT to use:** a module has no module file yet (use `spec-driven-development`); to change a decision (change the module file instead).

## Rules

- The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`. Then stop
- Follow [which feature](../../references/which-feature.md)
- Before writing: Use the product glossary's terms, and respect the docs tree and the rules of the capabilities you're touching (see [the domain rules](../../references/domain.md)).
- While writing: follow [the spec rules](../../references/spec-rules.md), [the change format](../../references/change-format.md), [the docs tree format](../../references/docs-tree.md) and [refer-by-name](../../references/refer-by-name.md)
- **Rules:** when the PM says something general about the product, follow [rules on the spot](../../references/rules-on-the-spot.md).
- At the end: hand off as [the hand-off rules](../../references/hand-off.md) say

## Process

First run `node <plugin>/scripts/check-node.mjs` (the plugin's `scripts/` folder). If it names a problem, tell the PM the needed version and stop; if `node` is not there at all, tell the PM that Node 24.2 or later is needed and stop.

### Step 1: Read the inputs, only from the folder

This step is the one exception to [the session context](../../references/session-context.md): read the inputs from the feature folder again, also when the last module session ran in this session.

- The broad-step result: `one-pager.md` (with `intent.md`) or `design.md`
- `out-of-scope.md`. A feature without it gets it now, as [the out-of-scope rules](../../references/out-of-scope.md) say
- `capability-map.md` and every file in `modules/`
- The docs tree documents the modules name, and the rules

The chat is not a source. When you notice a decision that stands only there, it becomes an open question in the right module file and stays out of the spec. Ask nothing the inputs already answer; if something needed is missing, it becomes an open question too, not a guess.

### Step 2: Write `change.md`

One item per changed behaviour, under ADDED, MODIFIED or REMOVED (the change format):

- Every decision of every module file becomes behaviour, in the module's capability, except one marked `not built (build)`
- Each behaviour carries the reason and/or added value of its decision, where the module file has one
- A modified behaviour keeps its `Follows:` and `Exception:` lines; when the PM decided to remove one, say so as the change format describes
- A decision that ends with `Exception: <rule name>: <why>` gives its behaviour this `Exception:` line
- A `Follows:` or `Exception:` line that names a rule the feature replaced or removed: name the new one where it still applies, else leave the line out; a modified behaviour gets a `Removes:` line for the old one
- An accepted trade-off that changes nothing is not a behaviour
- Behavioural edge cases are behaviour like any other; technical edge cases are not in the spec
- A new behaviour gets the next free ID of its capability's code (never a retired one); a new capability gets a new code and a `New capability:` line

### Step 3: Write `spec.md`

```markdown
# Spec: [feature name]

Feature: F-<n> · Version: <n>

## Problem and objective
[from the broad-step result]

## Direction
[the chosen direction, short]

## Rejected alternatives
- [direction] — [why it was rejected]

## Changed behaviours
### [Capability name]
[each changed behaviour inside its capability, marked added / modified / removed, with the unchanged behaviours around it named, so the context stays visible]

## Acceptance criteria
- [one list for the feature, from the module files]

## Out of scope
### Not done
- [what is left out] — [reason, when there is one]

### Deferred
- [what is left out] — I-<n> — [reason, when there is one]

## Open questions
- [question] — module: [module name]
```

"Out of scope" holds every entry of `out-of-scope.md`, and no other.

The version goes up by one each time the spec is generated again.

### Step 4: Check

Run `node <plugin>/scripts/check-change.ts <feature folder> <docs tree folder>` (the plugin's `scripts/` folder). Fix every problem it prints before going on.

### Step 5: Hand off

Append the progress line (`spec generated, version <n>`). Then:

- **The PM chose the AI review too:** go on with `spec-ai-review` in the same turn, also when the spec has open questions; the PM gets all questions together at its end
- **Else** summarize the spec in a few lines, name its open questions, name the next step and stop your turn:
  - `progress.md` holds no earlier `spec reviewed` line: `spec-ai-review`
  - It holds an earlier `spec reviewed` line: the PM's approval of the spec, then the plan step (`writing-plans`) or handing the spec to the devs. Say that the PM can still start another AI review

The spec cannot be generated, because Step 4 prints a problem that the inputs do not solve: no progress line and no AI review; say why, ask, and stop.

## Inside the solo build

When the plan step, the end of a build, a round of changes, the release or a discarded build needs the spec generated again, run only Steps 1 to 4: no progress line, no AI review, no new approval, and no stop. The feature keeps the next step it had. Check against the docs tree in the feature's worktree, when the docs home has one: the script leaves out what this feature itself has merged there. A decision or an acceptance criterion marked `not built (build)` stays out of the change and the spec.

## Red Flags

- A sentence in the spec that no module file or broad-step result supports
- A decision of a module file missing from the spec, except one marked `not built (build)`
- The rejected alternatives missing from the spec
- A reason or added value that no input gives
- Editing `spec.md` or `change.md` by hand instead of the module file

## Verification

- [ ] `check-change.ts` prints no problem
- [ ] Every decision of every module file is in `change.md` and `spec.md`, except one marked `not built (build)`
- [ ] The spec holds the direction and the rejected alternatives of the broad-step result
- [ ] The version went up by one
- [ ] The progress line is appended, and the chosen AI review runs, or the next step is named and the turn ended, except inside the solo build
