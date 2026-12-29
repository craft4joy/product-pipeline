---
name: writing-plans
description: "Use when the PM has approved a feature's spec and wants it built in the pipeline, before touching code"
argument-hint: "[feature ID, for example F-14]"
---

# Writing Plans

## Overview

Write implementation plans for an engineer who has not seen this codebase or this spec. Assume they write idiomatic code in the project's language once they know the exact interface and the exact test, and that they will make a reasonable choice wherever the plan leaves one open. What they cannot know is what you decided: which files, which names and signatures, which values from the spec, which tests prove each task. Document those. Give them the whole plan as bite-sized tasks. DRY. YAGNI. TDD. Frequent commits.

**Announce at start:** "I'm using the writing-plans skill to create the implementation plan."

**Context:** If working in an isolated worktree, it should have been created via the `product-pipeline:using-git-worktrees` skill at execution time.

**Save plans to:** `plan.md` in the feature folder

## In the Product Pipeline

- **Setup:** The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`. Then stop.
- **Feature:** follow [which feature](../../references/which-feature.md).
- **Input:** `spec.md` in the feature folder, as [the session context](../../references/session-context.md) says.
- **Before suggesting or asking anything:** Use the glossary's terms, and respect the docs tree and the constitution (see [the domain rules](../../references/domain.md)).
- **What the plan follows:** read the constitution parts of the row "Plan, build and its review" in the domain rules, so also the design system, the coding standards and the workflow. A task can't follow an entry: ask the PM now, and save a yes as an exception. Mention none that is missing.
- **What to ask:** sort every open point as [the four kinds](../../references/four-kinds.md) say.
- **Constitution:** when the PM says something general about the product or how it is made, follow [entries on the spot](../../references/entries-on-the-spot.md).
- **While writing:** follow [refer-by-name](../../references/refer-by-name.md).
- **At the end:** hand off as [the hand-off rules](../../references/hand-off.md) say.

Starting this step is the PM's approval of the spec. Before you write anything, check in this order:

1. There is no `spec.md`: say so, name the step that is due, stop. The last line of `progress.md` is `answers saved, spec not generated again`: the spec is not up for approval; say so, show the second choices of "Choices" in [the hand-off rules](../../references/hand-off.md), stop
2. `build.md` in the feature folder holds a `Repo:` line: a build has begun ([solo build](../../references/solo-build.md)). In a round of changes with the PM's yes, go to "In a round of changes", without point 4. Else say so; the plan can be changed only after that build was thrown away. Stop. A `build.md` without a `Repo:` line does not lock the plan
3. `tests.md` is missing in the feature folder, because the spec is from before there were lists of tests: make it with "Step 5: The tests" in [`spec-generate`](../spec-generate/SKILL.md), without a new approval of the spec
4. `plan.md` exists: say so, and ask the PM before you change it. When the PM wants no change, run Self-Review and Gaps in the Spec on the plan as it is, then go to Execution Handoff. If either would change the plan, ask the PM before you change it

Read the code of the code repos without asking.

## Scope Check

One plan per feature, also when it changes several code repos. Each task changes one repo: its `**Repo:**` line names the repo as `pipeline.yaml` does, and its paths are relative to that repo.

## A feature that changes no behaviour

The spec says `No behaviour changes.`: plan from the decisions in the module files and from the acceptance criteria.

In every plan, a decision that changes no behaviour, such as a new colour, has a task too; the spec does not name it, so read the module files for them. The build writes the feature's constitution entries, terms and exceptions onto the branch by itself, at its start: a decision that is only such an entry needs no task. Nothing else is left: the plan has one task, in the docs home, which checks that `docs/constitution/` holds what the feature decided for this product.

## File Structure

Before defining tasks, map out which files will be created or modified and what each one is responsible for. This is where decomposition decisions get locked in.

- Design units with clear boundaries and well-defined interfaces. Each file should have one clear responsibility.
- You reason best about code you can hold in context at once, and your edits are more reliable when files are focused. Prefer smaller, focused files over large ones that do too much.
- Files that change together should live together. Split by responsibility, not by technical layer.
- In existing codebases, follow established patterns. If the codebase uses large files, don't unilaterally restructure - but if a file you're modifying has grown unwieldy, including a split in the plan is reasonable.

This structure informs the task decomposition. Each task should produce self-contained changes that make sense independently.

## Task Right-Sizing

A task is the smallest unit that carries its own test cycle and is worth a
fresh reviewer's gate. When drawing task boundaries: fold setup,
configuration, scaffolding, and documentation steps into the task whose
deliverable needs them; split only where a reviewer could meaningfully
reject one task while approving its neighbor. Each task ends with an
independently testable deliverable.

## Step Granularity

**Each step is one action with a checkable result:**
- "Write the failing test" - step
- "Run it to make sure it fails" - step
- "Implement the minimal code to make the test pass" - step
- "Run the tests and make sure they pass" - step
- "Commit" - step

## Plan Document Header

**Every plan MUST start with this header:**

```markdown
# [Feature Name] Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use product-pipeline:subagent-driven-development or product-pipeline:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences about approach]

**Tech Stack:** [Key technologies/libraries]

**Spec:** [path to the spec/design doc this plan implements — the plan
argues from the spec, so the spec travels with it; executors read both]

## Global Constraints

[The spec's project-wide requirements — version floors, dependency limits,
naming and copy rules, platform requirements — one line each, with exact
values copied verbatim from the spec. Every task's requirements implicitly
include this section.]

## Review Focus

[The five input classes or failure modes the spec implies but no task's
tests exercise that are most likely to bite a person using this software
— one line each, naming the input or condition and the behavior a
reasonable person would expect, most likely first. The spec is a vision
document: it says what the software must do, not everything it will
meet, and its silence on an input is not permission for that input to
break the program. Write the list here, once, with the spec in front of
you. Then, for each line, add the test that pins it to the task that
owns the code, in that task's own step style.]

---
```

**Constitution entries in the header:**

- Copy into Global Constraints each coding standard that applies to this plan's code, by name and with its text
- The plan changes something the user sees, and there is a design system: Global Constraints hold what its section `Instructions for the AI` asks for, and each such task names the tokens and components it uses, by name. The files the code needs of the design system, such as CSS and fonts, are made as "The design system in the code" in [solo build](../../references/solo-build.md) says: the first task that needs them makes them
- A workflow entry gets no task and no step: the build and the release carry them out by themselves, at their moment

## Task Structure

````markdown
### Task N: [Component Name]

**Repo:** <name>

**Files:**
- Create: `exact/path/to/file.py`
- Modify: `exact/path/to/existing.py`
- Test: `tests/exact/path/to/test.py`

**Interfaces:**
- Consumes: [what this task uses from earlier tasks — exact signatures]
- Produces: [what later tasks rely on — exact function names, parameter
  and return types. A task's implementer sees only their own task; this
  block is how they learn the names and types neighboring tasks use.]

- [ ] **Step 1: Write the failing test**

```python
def test_specific_behavior():
    result = function(input)
    assert result == expected
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/path/test.py::test_name -v`
Expected: FAIL with "function not defined"

- [ ] **Step 3: Implement `function(input: InputType) -> ResultType` in `exact/path/to/file.py`**

One line on the approach when the signature and the test leave a choice
(which library call, which data structure); a code block only for an
algorithm they do not determine.

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/path/test.py::test_name -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add tests/path/test.py src/path/file.py
git commit -m "add specific feature"
```
````

## What a Step Contains

A step is done when the implementer can write exactly one reasonable thing
from it. That is the whole requirement: unambiguous, not complete. Each kind
of step carries what makes it unambiguous and nothing more:

- **A test step:** the test's name and its assertions, as code, with the
  spec's exact values in them.
- **A code step:** the exact signature (name, parameters, return type), the
  file it lives in, and the specific values the spec pins. The implementer
  writes the body. A body appears only for an algorithm the signature and
  tests do not determine, or for exact copy the spec fixes.
- **A verification step:** the command to run and the output that means it
  passed.
- **A reference to another task:** that task's Interfaces block says what
  to use; the plan does not repeat that task's code.

A plan is the set of decisions the implementer cannot make alone. A plan
longer than the code it describes has written the code instead. Lines that
decide nothing ("TBD", "handle edge cases", "add appropriate validation",
"write tests for the above", a type or function no task defines) are the
opposite failure, and the self-review catches both.

## Self-Review

After writing the complete plan, look at the spec with fresh eyes and check the plan against it. This is a checklist you run yourself — not a subagent dispatch.

**1. Spec coverage:** Skim each section/requirement in the spec. Can you point to a task that implements it? Every behaviour the spec adds, modifies or removes has a task, and so has every decision of the module files that changes no behaviour, as "A feature that changes no behaviour" says. List any gaps.

**2. Step scan:** Every step must let the implementer write exactly one reasonable thing, and no step may carry more than that: a line that decides nothing is a gap, a function body the signature and tests already determine is a transcript. Fix both.

**3. Type consistency:** Do the types, method signatures, and property names you used in later tasks match what you defined in earlier tasks? A function called `clearLayers()` in Task 3 but `clearFullLayers()` in Task 7 is a bug.

**4. Review Focus:** For each input class or failure mode the spec implies, is there a task whose tests exercise it? The five uncovered ones most likely to bite a person go in the Review Focus section, and each line there gets its test added to the owning task. An empty section means you checked and found none, not that you skipped the check.

**5. Proportion:** Compare the plan's length to the spec's. A plan several times longer than the spec it implements is a transcript of the program, not a plan. If code blocks are most of the document, replace bodies with signatures, test names and assertions, and check that each step is still unambiguous.

**6. Constitution:** Does each task follow every entry that counts? Do the coding standards and what the design system asks for stand in Global Constraints?

If you find issues, fix them inline. No need to re-review — just fix and move on. If you find a spec requirement with no task, add the task.

## Gaps in the Spec

Sort each gap or contradiction you find in the spec into the four kinds; every question under its "Open questions" is a question, except one marked `ignored by the PM` there or in its module file: the build decides it. Ask the PM only the questions, before you ask for the approval of the plan. For each answer, and for each call about behaviour:

1. Save it in the module file it concerns, as a decision, a call with ` — AI's call` at its end, and take the question it answers out of that file's open questions. An answer that rules something out goes into the out-of-scope list too, as [the out-of-scope rules](../../references/out-of-scope.md) say
2. Generate the spec again as "Inside the solo build" of `product-pipeline:spec-generate` says
3. Go on with the plan, and bring the tasks already written in line with the new spec

Technical edge cases, such as moving old data or two things happening at once, are not gaps: settle them in the plan. The same goes for any technical point a user would not notice.

## In a round of changes

The build has begun, and the plan only grows by the round's tasks, as [changes after the build](../../references/changes-after-the-build.md) says.

1. Read `spec.md` and the round in `wanted-changes.md`: a change without a change of behaviour stands only there
2. Append the tasks at the end of the plan, under `## Round <n>`, numbered on from the last task. Leave the earlier tasks untouched. A repo with a `Merged:` line gets no task
3. Run Self-Review on the new tasks only
4. Append the round's `tasks` line to `wanted-changes.md`, then `<date> plan written` to `progress.md`. Take no snapshot: the release also checks the earlier tasks against what came since the first plan

Ask nothing: not whether to add the tasks, whether the plan is right, or which way to build. A gap only the PM can answer: follow "A question after the yes" in [changes after the build](../../references/changes-after-the-build.md). What the test engineer finds is no such gap: it is not asked, its test is `(unclear)`, and the message at the end names it. Then go on with the round, without the Execution Handoff.

## Execution Handoff

When no gap is left open, first run `node <plugin>/scripts/constitution-check.ts snapshot <workspace> <feature folder>`. It saves which entries the plan knew, so that the release can check the feature against those that came later. Then append `<date> plan written` to `progress.md` in the feature folder, and send the message below.

After saving and self-reviewing the plan, link it for your human partner
to read. If they have already explicitly supplied an execution method, ask
them to review the plan and confirm it captures what they want; wait for that
review before implementation, then use the preserved method. Otherwise, ask
them to review the plan and choose an execution method before implementation.

Show the `Calls that matter most` of this step in the same message, before the question.

**When no execution method has already been supplied:**

**"Plan complete and saved to `features/open/F-<n>/plan.md`. Please review the plan. Which execution approach would you prefer?**

- **Subagent-driven** - A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review.
- **Native** - I implement every task myself in this session, the way this harness runs work, then one fresh reviewer on the most capable model checks the whole branch. Cheapest and fastest; no independent review until the end. Runs well with a mid-tier session model, since the plan carries the design.

**For this plan I recommend <one of the two>, because <one sentence from the plan: how much the tasks depend on each other's interfaces, how many there are, what a shipped mistake would cost>. Does the plan capture what you want, and which approach should we use?"**

**When an execution method has already been supplied:**

**"Plan complete and saved to `features/open/F-<n>/plan.md`. Please review the plan. Does it capture what you want?"**

**The PM's answer:**
- The PM wants changes: change the plan and ask again. A change to what the spec says goes the way of a gap
- The PM approves the plan without naming a way: the recommended one counts as chosen; say so
- The answer is unclear: ask again
- Before the PM's answer there is no worktree, no branch and no code change
- A `build.md` that is already there holds a `Way:` line: when the chosen way differs from the last one, append a new `Way:` line; the last `Way:` line counts

Once the PM approves the plan and the way is known, load the chosen skill and start the build in this same session.

**If Subagent-driven chosen:**
- **REQUIRED SUB-SKILL:** Use product-pipeline:subagent-driven-development

**If Native chosen:**
- **REQUIRED SUB-SKILL:** Use product-pipeline:executing-plans

(Adapted from superpowers `writing-plans`.)
