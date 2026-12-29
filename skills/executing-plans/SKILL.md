---
name: executing-plans
description: Use when executing an implementation plan in the current session as the implementer yourself — your human partner chose inline execution, or no subagent tool is available
argument-hint: "[feature ID, for example F-14]"
---

# Executing Plans

Execute the plan yourself, task by task, in this session: no implementer
subagent per task, no reviewer per task. One fresh-context review of the
whole branch at the end.

**Why inline:** Subagent-driven development pays for a fresh implementer
and a fresh reviewer on every task, each re-reading the codebase from zero.
Inline execution pays for one context (yours) plus one reviewer at the end.
What it gives up is a fresh context per task and a second pair of eyes per
task. This skill keeps what those two things bought, by other means: the
brief is the spec, the ledger is your memory, TDD is the per-task gate, and
the final reviewer is the second pair of eyes.

**Core principle:** The plan already did the thinking. Execute it exactly,
prove each step with a test you watched fail and then pass, and leave a
record that survives your own forgetting.

**Never on main:** every commit of this plan goes on the branch of its
repo's `Repo:` line in `build.md`, in that worktree (see Setup). No commit
of this plan lands on main.

**Narration:** between tool calls, narrate at most one short line — the
ledger and the tool results carry the record.

**Continuous execution:** Do not pause to check in with your human partner
between tasks. They chose inline execution to spend less, not to answer
"should I continue?" after every task. Execute all tasks from the plan
without stopping.

**Rulings, not stalls.** Conflicts, ambiguities, plan defects — decide them.
The spec is the binding authority, the plan is its argument, and your
judgment settles what neither answers. Record every decision in the ledger
as `Ruling: <what you decided> — <why> — <what it costs if wrong>`, and keep
going. Deviating from the plan without a ledgered ruling is a decision made
in secret.

Four things stop you, and only these: an irreversible or destructive
operation; a security-sensitive action; a side effect outside this worktree
that norms say you ask about first (a merge, a push to a shared branch, a
publish); and a plan so broken that every path forward is a guess. For
those, stop and ask.

## In the Product Pipeline

- **Setup:** The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`. Then stop.
- **Feature:** follow [which feature](../../references/which-feature.md).
- **Input:** `plan.md`, `spec.md` and `tests.md` in the feature folder, as [the session context](../../references/session-context.md) says. `PLAN_FILE` is the full path of that `plan.md`.
- **Before you create or change anything:** follow "Start" in [solo build](../../references/solo-build.md), and the rest of that file for the whole run.
- **Before suggesting or asking anything:** Use the glossary's terms, and respect the docs tree and the constitution (see [the domain rules](../../references/domain.md)).
- **While writing:** follow [refer-by-name](../../references/refer-by-name.md).
- **At the end:** hand off as [the hand-off rules](../../references/hand-off.md) say. product-pipeline:finishing-a-development-branch belongs to this same run and does the hand-off (progress lines, next step): start it without waiting for the PM.

## When to Use

- You have a plan from product-pipeline:writing-plans and your human partner
  chose inline execution at the handoff.
- Tasks are mostly independent — the same precondition as
  product-pipeline:subagent-driven-development.

A fully specified plan makes inline execution transcription plus testing:
it runs well on a mid-tier session model, and the one place the most
capable model earns its cost is the final review, which this skill
dispatches separately. Tell your human partner so when they choose inline.

Prefer product-pipeline:subagent-driven-development when your human partner
wants a review gate on every task, or when the plan is long enough that
its later tasks would run on a compacted context. Inline execution over a
long plan still works — the ledger is what makes it recoverable — but the
last tasks get the least of you.

## The Process

```dot
digraph process {
    rankdir=TB;

    subgraph cluster_per_task {
        label="Per Task";
        "task-start: brief + BASE; read the brief" [shape=box];
        "Work the steps in order: TDD, run every verification, read every output" [shape=box];
        "Step output matches plan's Expected?" [shape=diamond];
        "Plan wrong? Rule and ledger. Code wrong? systematic-debugging" [shape=box];
        "Commit as the plan's commit steps say" [shape=box];
        "Completion contract met?" [shape=diamond];
        "task-done: run tests, ledger the result; mark todo complete" [shape=box];
    }

    "Setup: worktree, workspace + ledger, read plan + spec, pre-flight scan" [shape=box];
    "More tasks remain?" [shape=diamond];
    "Final whole-branch review (fresh reviewer if you have one)" [shape=box];
    "Re-grade, then: Critical/Important → ONE fix pass, each fix RED→GREEN + green suite; Minor → ledger" [shape=box];
    "Final review clean: delete this plan's workspace" [shape=box];
    "Use product-pipeline:finishing-a-development-branch" [shape=box style=filled fillcolor=lightgreen];

    "Setup: worktree, workspace + ledger, read plan + spec, pre-flight scan" -> "task-start: brief + BASE; read the brief";
    "task-start: brief + BASE; read the brief" -> "Work the steps in order: TDD, run every verification, read every output";
    "Work the steps in order: TDD, run every verification, read every output" -> "Step output matches plan's Expected?";
    "Step output matches plan's Expected?" -> "Plan wrong? Rule and ledger. Code wrong? systematic-debugging" [label="no"];
    "Plan wrong? Rule and ledger. Code wrong? systematic-debugging" -> "Work the steps in order: TDD, run every verification, read every output";
    "Step output matches plan's Expected?" -> "Commit as the plan's commit steps say" [label="yes, last step"];
    "Commit as the plan's commit steps say" -> "Completion contract met?";
    "Completion contract met?" -> "Work the steps in order: TDD, run every verification, read every output" [label="no - finish the task"];
    "Completion contract met?" -> "task-done: run tests, ledger the result; mark todo complete" [label="yes"];
    "task-done: run tests, ledger the result; mark todo complete" -> "More tasks remain?";
    "More tasks remain?" -> "task-start: brief + BASE; read the brief" [label="yes"];
    "More tasks remain?" -> "Final whole-branch review (fresh reviewer if you have one)" [label="no"];
    "Final whole-branch review (fresh reviewer if you have one)" -> "Re-grade, then: Critical/Important → ONE fix pass, each fix RED→GREEN + green suite; Minor → ledger";
    "Re-grade, then: Critical/Important → ONE fix pass, each fix RED→GREEN + green suite; Minor → ledger" -> "Final review clean: delete this plan's workspace";
    "Final review clean: delete this plan's workspace" -> "Use product-pipeline:finishing-a-development-branch";
}
```

## Setup

Only after "Start" has passed, also when the PM starts the build again:
Ensure the work happens in an isolated workspace: use
product-pipeline:using-git-worktrees to create one or verify the existing one.

**Branch before your first edit.** Run `git branch --show-current` in the
worktree of the task's repo. It must print the branch of that repo's `Repo:`
line in `build.md`. If it prints `main`, `master` or anything else, you are
not on the build's branch: go to the worktree of the `Repo:` line
(product-pipeline:using-git-worktrees leads back to it), and make every
commit there. This is not a stop: it needs no permission, so do it and keep
going. Name the branch in your final message.

Conversation memory does not survive compaction. An inline executor that
loses its place re-implements tasks whose commits already exist — the same
failure as a controller re-dispatching them, paid for in your own context.
Track progress in a ledger file, not only in todos. Harness todos are a
live view; the ledger is the record.

The workspace and `build.md` are shared with product-pipeline:subagent-driven-development
— same files, same format — so a plan can change executors mid-flight
and the new one resumes from the same `build.md`.

- Each plan owns a workspace: at skill start, run
  `bash ../subagent-driven-development/scripts/sdd-workspace PLAN_FILE` by
  its absolute path, from the working tree you're executing in — it
  prints the plan's git-ignored directory
  (`<repo-root>/.superpowers/sdd/<plan-basename>/`), home to every
  scratch file for THIS plan: task texts and review packages. Another plan's
  directory is never yours to read or write.
- This plan's record is `build.md` in the feature folder, not a file in the
  workspace. Where this skill says `ledger`, it means it.
- If `build.md` holds more than its first line and its `Way:`, `Repo:` and
  `First test run:` lines, the build has begun. Tasks with a
  `Task <N>: complete` line are DONE — do not redo them; take the others in
  the order of "A task's start" in [solo build](../../references/solo-build.md), not simply the first
  task without one. In a round of changes only its tasks count.
- The commits `build.md` names exist in git even when your context no longer
  remembers making them: after compaction, trust `build.md` and `git log`
  over your own recollection.
- **Several repos:** a task's `**Repo:**` line names its repo. Run this
  skill's scripts, do the task's steps and commit in that repo's worktree
  (its `Repo:` line in `build.md`).
- `git clean -fdx` will destroy the workspace (it's git-ignored scratch);
  if that happens, recover the completed tasks from `git log`.

Read the plan once, note its context and Global Constraints, and create a
todo per task. If the plan names a Spec, read that too: the spec is the
authority the plan argues from, and conflicts inside the plan resolve
against it. A plan with no reachable spec gets a ledger note saying so —
rulings made without one are provisional.

Then follow "The feature constitution" to "Before the first task" in
[solo build](../../references/solo-build.md): they save `constitution.md`, which you and the
final reviewer follow. "The design system in the code" and "Against an entry"
there hold for every task.

**REQUIRED SUB-SKILL:** load product-pipeline:test-driven-development now,
before Task 1. It governs every step of every task below; a plan whose
steps already say "write the failing test first" does not exempt you
from reading it.

Before Task 1, scan the plan for conflicts between tasks. The plan's
Interfaces blocks tell you where to look: for every task that consumes
what an earlier task produces, one ledger row — the two tasks, what one
produces against what the other consumes, and what you found. Tasks that
share nothing get no row; a plan whose tasks share nothing gets the single
line `Pre-flight: no shared interfaces`. Rule on each conflict a row
surfaces with the spec as the binding authority, record the ruling beside
its row, and start Task 1. Each task's own text is checked when you read
its brief, not here.

## The Task Loop

Everything you print, and every tool result, stays resident in your
context for the rest of the session. Redirect long test output to a file
in the workspace and read its tail; read a brief, not the whole plan.

### 1. Take the task

- Run this skill's `bash scripts/task-start PLAN_FILE N` by its absolute
  path, from the working tree you're executing in. It prints the brief
  path and BASE (the commit the task's range is cut from) in one call.
  Read the brief for every task, including ones you remember from setup:
  what you remember is a summary, the brief has the exact values,
  signatures, and test cases.
- Before the task's first step, write its `started` line, as "A task's
  start" in [solo build](../../references/solo-build.md) says, with the BASE just printed. After a
  restart in the middle of a task the line is there already: its commit is
  the BASE, not the newly printed one.
- Mark the task's todo in_progress.

Every tool call is a turn that re-reads your whole context. Bookkeeping
rides along with work — a ledger append in the same call as the commit,
never in a call of its own.

### 2. Work the steps

The plan's steps are already in RED-GREEN order; follow them in that
order under product-pipeline:test-driven-development, loaded at setup. A test
step's code is written first and run first. Watching it fail is a step,
not a formality — a test that passes before the implementation exists is
a finding about the test.

Every step that runs a command has an `Expected:` line. Run the command,
read its output, and compare. Three outcomes:

- **Matches.** Next step.
- **The code is wrong.** Use product-pipeline:systematic-debugging. Find the
  cause; never patch the symptom to make the step's output match.
- **The plan is wrong** — a step contradicts the spec, an interface from an
  earlier task doesn't match what this task consumes, a command that
  cannot work. Rule on the smallest change that satisfies the spec, ledger
  it as `Task <N>: Ruling: <finding> — <what you decided and why>`, and
  continue. The ruling is carried, not remembered: later tasks that touch
  the same interface read it from the ledger.

A task that still cannot be finished, for example because an access is
missing, is skipped: undo its work as "A skipped task" in [solo build](../../references/solo-build.md)
says, then append to `build.md` a `skipped` line in the format of "The build
file" there, one for this task and one for each task that depends on it, and
go on with the rest.

Commit as the plan's commit steps say. A task that spans several commits
is fine; BASE is what the review range is cut from, never `HEAD~1`.

### 3. The completion contract

Before a task's ledger line, all of the following are true, with evidence
in this session — not inferred from the diff looking right:

- Every test the brief names exists and ran in this task, and you read
  the output.
- The final test run for the task passed — `task-done` is that run, and
  it writes the command, exit status, summary line, and log filename into the ledger line.
- Every `Expected:` line in the brief was compared against real output.
- Every deviation from the brief has a `Ruling:` line in the ledger.

**REQUIRED SUB-SKILL:** product-pipeline:verification-before-completion governs
the claim. If any item is missing, the task is not complete: finish it.

### 4. Complete the task

Run this skill's `bash scripts/task-done PLAN_FILE N BASE -- <test command>`
by its absolute path, from the working tree you're executing in, with the test command the brief names for the whole task. It runs the
tests, keeps the full output in the workspace, prints the tail, and — only
if they pass — appends the completion line to the ledger:

`Task <N>: complete (commits <base7>..<head7>, tests: <command> → exit 0 — <last line> (log: task-<N>-tests.log))`

A failing run records nothing; the task is not complete. When it records,
mark the todo complete and take the next task.

## Final Review

Start when every task is complete or skipped. Which repos this review
covers, from which commit, and the line it leaves in `build.md`: "The last
review" in [solo build](../../references/solo-build.md). When it covers no repo, go to Finish.

First comes "The check against the spec" in
[solo build](../../references/solo-build.md): the review reads the code after its fixes.

Before the review package, finish the plan's closing sections. The last
task's brief ends at the first plan-level heading after it (`task-brief`
names it), so nothing from there on is in any brief. Read those sections
and run every check they name, comparing each `Expected:` line; fix any
failure like a failing step before building the package. Plan-authoring
notes (self-review, execution handoff) are not steps.

Run `bash ../subagent-driven-development/scripts/review-package PLAN_FILE MERGE_BASE HEAD`
by its absolute path, from the working tree you're executing in (MERGE_BASE = the commit the branch started from,
named after `at` in the repo's `Repo:` line, or the commit of its last
`Final review: done` line) and review from the file it prints. With several
repos, build one package in each repo's worktree that has commits, and give
all of them to the same reviewer.

**With a subagent tool:** dispatch the reviewer on the most capable
available model — the whole-branch review is a judgment task — using
product-pipeline:requesting-code-review's
[code-reviewer.md](../requesting-code-review/code-reviewer.md), with the
package path, the plan and spec paths, the plan's Review Focus section
verbatim if it has one (the input classes and failure modes the plan's
tests do not exercise — the reviewer checks each deliberately), the full path of
`constitution.md` unless it is empty, and a
pointer to the ledger's `Ruling:` lines so it can weigh the calls you
made, and to the `Against:` lines. Specify the model
explicitly; an omitted model inherits the session's, which may not be the
most capable. This is the one fresh context the whole run buys. Do not
skip it, and do not replace it with your own read of the diff.

**Without a subagent tool:** read code-reviewer.md and perform that review
yourself against the package, as a separate pass after the last task's
ledger line. Write `Final review: self-review (no subagent tool)` to the
ledger, and say so in your final message: a self-review by the author is
weaker than a fresh reviewer, and your human partner decides whether that
is enough before merge.

Sort the findings before you act on any of them. The reviewer's severity
labels are advice; the gate is yours. Its "Declined to judge" list is
yours too: every line there is a ruling you make and ledger, exactly like
a plan conflict — `Final: Ruling: <behavior the reviewer set aside> —
<what a reasonable person using this software gets, and why that stands
or why it is now a finding> — <cost if wrong>`. Re-grade first, by effect: the
spec is a vision document, and a finding's grade is what a reasonable
person using this software gets if it ships, not whether the spec names
the input that triggers it — a reviewer who set a finding at Minor
because the spec was silent has graded the spec, not the effect. A place that
goes against a constitution entry is never Minor, also when it is only about style;
one that already has an `Against:` line for that entry and no later `Against settled:`
one is not fixed, the PM settles it. A place the round of changes is to change is fixed
all the same. Then:

- **Critical and Important** enter the fix pass.
- **Minor** goes to the ledger as `Final: minor (deferred): <one-liner>`
  and to your final message under "Deferred minors". Minors never enter
  the fix pass, and never become rulings — a ruling is a decision about a
  conflict, not a note that you declined a polish suggestion.

Fix the Critical and Important findings yourself — you are the
implementer here — in ONE pass. Each fix is verified by TDD, not by a
second reviewer: write the test that reproduces the finding, watch it
fail, make it pass, then run the whole suite of each repo the pass changed.
Record each in `build.md` as
`Final: fixed <finding> — <test name> RED→GREEN, suite <N>/<N>`. A fix
without a test that failed first is not verified. One exception: a place against a
constitution entry that no test can show, such as a name, needs no failing test;
record it as `Final: fixed <finding> — <entry name>, <file>:<line>, suite <N>/<N>`. A suite that is not
green after the pass means the pass is not over. Do not dispatch a
re-review: it would re-read a diff whose covering tests already answer
"addressed" and whose suite run already answers "broke nothing".

A finding you decide not to fix is a ruling — `Final: Ruling: <finding> —
<why the code stands> — <cost if wrong>` — and reaches your human partner
in the rulings list. There is no second fix pass.

A place that still goes against a constitution entry after the pass also gets its
`Against:` line, as "Against an entry" in [solo build](../../references/solo-build.md) says.

## Finish

First append the `Final review: done` lines that are due.

Your final message is "The closing message" of
product-pipeline:finishing-a-development-branch, which takes its lists from
`build.md`. Do not write them here as well.

When the last review has ended, parked findings or not, delete this
plan's workspace directory in each repo's worktree — `build.md` stays. Sibling
directories belong to other plans; leave them alone.

Use product-pipeline:finishing-a-development-branch.

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "They said implement it, and the repo is on main, so main is fine" | The request is to do the work, not where to put it. The build commits only in its worktree, on its branch; they merge when they're ready. |
| "I remember what Task N says" | You remember a summary. The brief has the exact values. Read it. |
| "The plan's code is right, skip watching the test fail" | A test you never saw fail proves nothing. It is one step. Run it. |
| "I'll run the full suite at the end instead of per step" | Per-step runs are how you learn which step broke it. The end-of-task run is the contract, not a substitute. |
| "The plan is wrong here, I'll just do the right thing" | Do the right thing and ledger the ruling. Unledgered deviation is a decision made in secret. |
| "I'll write the ledger lines after a few tasks" | Compaction does not wait for a convenient moment. One line per task, in the same message as the commit. |
| "Let me check in before the next task" | They chose inline to spend less. Progress prompts spend their time instead. Only the four stops stop you. |
| "I read my own diff carefully; the final reviewer is redundant" | Same author, same blind spots. The reviewer is the only fresh context this run buys. |
| "Tests should pass, the change was trivial" | "Should" is not evidence. The contract requires the command and its output. |
| "Subagents are slow and expensive, I'll skip the final review too" | Inline already removed the per-task reviewers. One review of the whole branch is the floor, not the ceiling. |
| "The reviewer said Minor, so it's Minor" | The label graded the spec's silence. Grade what the person gets. Re-grade, then gate. |
| "The fix is obvious, no need for a failing test first" | The failing test is the only proof the finding was real and is now gone. Without it you have a diff and a hope. |
| "I'll fix the minors too while I'm in there" | Every minor you fix is a test, a fix, and a suite run your partner did not ask for. Ledger them; your partner decides. |

(Adapted from superpowers `executing-plans`.)
