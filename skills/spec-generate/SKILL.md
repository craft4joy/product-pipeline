---
name: spec-generate
description: "Generates a feature's spec from its feature folder: the change to the docs tree (change.md) and the rendered spec (spec.md). Use when every module of a feature's capability map has a module file, or when a module file changed and the spec must be generated again."
argument-hint: "[feature ID, for example F-14]"
---

# Spec Generate

## Overview

Turns a feature's broad-step result and all its module files into its spec and the tests of it. The spec is stored as a change to the docs tree (`change.md`) and shown as a rendered spec (`spec.md`) that devs and reviewers read without knowing the tree.

**When NOT to use:** a module has no module file yet (use `spec-driven-development`); to change a decision (change the module file instead).

## Rules

- The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`. Then stop
- Follow [which feature](../../references/which-feature.md)
- Before writing: Use the glossary's terms, and respect the docs tree and the constitution (see [the domain rules](../../references/domain.md)).
- While writing: follow [the spec rules](../../references/spec-rules.md), [the change format](../../references/change-format.md), [the docs tree format](../../references/docs-tree.md) and [refer-by-name](../../references/refer-by-name.md)
- **Constitution:** when the PM says something general about the product or how it is made, follow [entries on the spot](../../references/entries-on-the-spot.md).
- At the end: hand off as [the hand-off rules](../../references/hand-off.md) say

- **What to ask:** sort every open point as [the four kinds](../../references/four-kinds.md) say.

## Process

First run `node <plugin>/scripts/check-node.mjs` (the plugin's `scripts/` folder). If it names a problem, tell the PM the needed version and stop; if `node` is not there at all, tell the PM that Node 24.2 or later is needed and stop.

### Step 1: Read the inputs, only from the folder

Before the first file: `check-costs.ts start` for the step `spec generation`, as [what checking costs](../../references/check-costs.md) says.

This step is the one exception to [the session context](../../references/session-context.md): read the inputs from the feature folder again, also when the last module session ran in this session.

- The broad-step result: `one-pager.md` (with `intent.md`) or `design.md`; for a constitution alignment `constitution-check.md`
- `out-of-scope.md`. A feature without it gets it now, as [the out-of-scope rules](../../references/out-of-scope.md) say
- `capability-map.md` and every file in `modules/`
- The docs tree documents the modules name
- The constitution, with `--parts all`, as [the domain rules](../../references/domain.md) say

The chat is not a source. When you notice a decision that stands only there, it becomes an open question in the right module file and stays out of the spec. Ask nothing the inputs already answer; if something needed is missing, it becomes an open question too, not a guess. The same goes for what a spec template asks for and no input answers: an open question in the module it applies to, or in the last module when it applies to the whole feature.

### Step 2: Write `change.md`

One item per changed behaviour, under ADDED, MODIFIED or REMOVED (the change format). A spec template changes nothing in `change.md`, also not its language.

- Every decision of every module file becomes behaviour, in the module's capability, except one marked `not built (build)` or one that changes no behaviour, such as a new colour: that one stays in the module file
- When every module file says `Changes: no behaviour`, the line `No behaviour changes.` takes the place of the three sections
- Each behaviour carries the reason and/or added value of its decision, where the module file has one
- A modified behaviour keeps its `Follows:` and `Exception:` lines; when the PM decided to remove one, say so as the change format describes
- A decision that ends with `Exception: <entry name>: <why>` gives its behaviour this `Exception:` line
- A `Follows:` or `Exception:` line that names an entry the feature replaced or removed: name the new one where it still applies, else leave the line out; a modified behaviour gets a `Removes:` line for the old one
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

## Constitution entries
- **[entry name]** ([its level: global, product or this feature], [its constitution part]): [its text]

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

- "Out of scope" holds every entry of `out-of-scope.md`, and no other
- "Constitution entries" holds each entry, also a global one, without which a builder would build this feature differently, with its whole text. None: leave the section out
- The change has no behaviour: `No behaviour changes.` stands under "Changed behaviours", and the acceptance criteria are there all the same
- For a constitution alignment, `constitution-check.md` gives the problem: what the check found. The direction is to bring the product in line with the constitution, and "Rejected alternatives" says `None`
- The version goes up by one each time the spec is generated again

#### With a spec template

A spec template counts when the output of the constitution has an entry without a mark under a `## Spec template`. It shapes only `spec.md`: its sections, their names and order, its language, and what it holds under a condition. The title and the line with feature and version stay on top.

- Every entry without a mark counts, of each level: a single wish of the global constitution holds next to those of the product and the feature
- The entry `Template` is a complete one: its sections stand in place of the sections above, and what it leaves out stays out. Without a `Template`, the sections above stay, and the wishes change them
- A condition does not apply to this feature: no section, and no word about it
- What it asks for and no input answers: the section says so and names the open question
- Changed behaviours, acceptance criteria, out of scope and open questions always exist, with what the form above puts into them. One that the template lacks goes at the end, in the template's language
- One of these four with another name carries its marker, as [the constitution format](../../references/constitution-format.md) says

### Step 4: Check

Run `node <plugin>/scripts/check-change.ts <feature folder> <docs tree folder>`, with `--template` at the end only when a spec template counts. Fix every problem it prints before going on.

### Step 5: The tests

`tests.md` in the feature folder: what the finished product has to do and must not do, as [the list of tests](../../references/test-list.md) says. There is no spec without it.

1. Run `node <plugin>/scripts/tests.ts due <feature folder> <docs tree folder>`. It prints `Nothing to write.`: go to point 5. Else save what it prints in the temp folder, and the constitution next to it, as in Step 1
   - A test turned out wrong, by the PM's words or in a build, although the text of its behaviour stays: save the right result as a decision in the module file, add `--again "<behaviour ID>"`, for a test of a criterion alone or a test left out its own ID, and write the correction below what it prints
2. Start the agent `test-engineer`. Its prompt names by full path what it may read, and nothing else: what is due, `references/test-list.md` of the plugin, `spec.md`, `change.md`, `tests.md` when it is there, the docs tree folder with its `tests/`, the constitution unless it is empty; and the path of the draft it writes, in the temp folder
   - No other AI can be started: do its work yourself from the same files, as `agents/test-engineer.md` says, and say in the message that the tests are not independent of the AI that wrote the spec
3. Run `node <plugin>/scripts/tests.ts take <feature folder> <docs tree folder> <draft>`. It prints problems: give them to the same agent once; settle what is left yourself, from the spec
4. Sort its findings as "Step 3: Sort the findings into four piles" in [the AI review](../spec-ai-review/SKILL.md) says, and apply them as Step 4 there says, without its summary. A module file changed: run Steps 1 to 4 and points 1 to 3 here again, once. There is no second round: what comes up then is an open question
   - Vague words for a time, an amount or a limit, such as "after a while": nothing gives you a favourite, so it is a question
   - An open question about a test: the test stays `(unclear)` with this question
   - The docs tree is unclear about an existing behaviour: the answer becomes a decision here, and so a changed behaviour of this feature. Say in the message that it is a clarification. The PM does not know the answer: suggest looking it up in the code; the PM then says whether what it does is right
5. Run `node <plugin>/scripts/tests.ts check <feature folder> <docs tree folder>` and fix every problem before you show the spec
6. `check-costs.ts end`, with the findings that led to a change and the questions for the PM
7. The list changed, `progress.md` holds an earlier `spec reviewed` or `open questions ignored` line, and `build.md` holds no `Repo:` line: the next message to the PM says in one line that devs who have the old list need the new one. This holds on every way that runs this step, also in the AI review, after answers and after the check of a build

### Step 6: Hand off

First run `node <plugin>/scripts/constitution-check.ts snapshot <workspace> <feature folder>`. It saves which entries there were, so that the release can check this feature against those that came later.

Then append the progress line, `spec generated, version <n>`, with `, <k> open questions` at its end when there are any that the PM has not ignored, and:

- **The PM chose the AI review too:** go on with `spec-ai-review` in the same turn, also when the spec has open questions; the PM gets all questions together at its end
- **Else, with open questions:** summarize the spec in a few lines, then all questions, except those `ignored by the PM`, in one message as Q1, Q2, … in the order of "Open questions" in the spec, most important first, each with your suggestion, then the second choices of "Choices" in [the hand-off rules](../../references/hand-off.md). Stop your turn. "The PM's answer" in [the AI review](../spec-ai-review/SKILL.md) says how the answers go on
- **Else** summarize the spec in a few lines, name the next step and stop your turn:
  - `progress.md` holds no earlier `spec reviewed` line: `spec-ai-review`
  - It holds an earlier `spec reviewed` line: the PM's approval of the spec, then the plan step (`writing-plans`) or handing the spec and its tests to the devs. Say that the PM can still start another AI review

The spec and its list of tests go to the devs together, before they start.

The spec cannot be generated, because Step 4 prints a problem that the inputs do not solve: no progress line and no AI review; say why, ask, and stop.

## Inside the solo build

When the plan step, the end of a build, a round of changes, the release or a discarded build needs the spec generated again, run only Steps 1 to 5: no progress line, no AI review, no new approval, no snapshot, and no stop. The feature keeps the next step it had. Check against the docs tree in the feature's worktree, when the docs home has one: the script leaves out what this feature itself has merged there. A decision or an acceptance criterion marked `not built (build)` stays out of the change and the spec.

After the approval a finding of the test engineer stops nothing:

- In the plan step, except in a round of changes, it is asked before the plan is approved
- Everywhere else, also after choice 3 and after "the build is right", nothing is asked: its test is `(unclear)`, its question an open question of the module file, and the next message names it. In a build, the build decides it

## Red Flags

- A sentence in the spec that no module file, broad-step result or constitution entry supports
- A decision of a module file missing from the spec, except one marked `not built (build)` or one that changes no behaviour
- Editing `spec.md` or `change.md` by hand instead of the module file

## Verification

- [ ] `check-change.ts` prints no problem
- [ ] Every decision of every module file is in `change.md` and `spec.md`, except one marked `not built (build)` or one that changes no behaviour
- [ ] The spec holds the direction and the rejected alternatives of the broad-step result, unless its spec template leaves them out
- [ ] With a spec template: every section it asks for is there, also those whose condition applies
- [ ] The version went up by one
- [ ] `tests.ts check` prints no problem, and every open question about a test has its test marked `(unclear)`
- [ ] The progress line is appended, and the chosen AI review runs, or the next step is named and the turn ended, except inside the solo build
