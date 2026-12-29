# Final Review and Finish

Part of product-pipeline:subagent-driven-development. Every task in the plan is
complete or skipped.

Which repos this review covers, from which commit, and the line it leaves in
`build.md`: "The last review" in [solo build](../../../references/solo-build.md).
When it covers no repo, go to Finish.

First comes "The check against the spec" in
[solo build](../../../references/solo-build.md): the review reads the code after its fixes.

Before building the review package, finish the plan's own closing sections.
The last task's brief ends at the first plan-level heading after that task
(`task-brief` names it on stderr when it stops), so nothing from that heading
to the end of the plan was in any task brief. Read those sections in the plan
and run every check they name, comparing each `Expected:` line (dispatching a
fix subagent if a check fails) before starting the final review. Notes the
author wrote about writing or handing off the plan (self-review, execution
handoff) are not steps.

The final whole-branch review gets a package too: run
`bash scripts/review-package PLAN_FILE MERGE_BASE HEAD` by its absolute path,
from the working tree you're executing in (MERGE_BASE = the commit the
branch started from, named after `at` in the repo's `Repo:` line, or the commit of
its last `Final review: done` line) and include the
printed path in the final review dispatch, so the final reviewer reads
one file instead of re-deriving the branch diff with git commands. With
several repos, build one package in each repo's worktree that has commits,
and give all of them to the same reviewer. Dispatch
on the most capable available model (see SKILL.md's Model Selection), using
product-pipeline:requesting-code-review's
[code-reviewer.md](../../requesting-code-review/code-reviewer.md). Point it at
the ledger's deferred-minor and parked lines so it can triage which must be
fixed before merge. Name the full path of `constitution.md` in it, unless the file
is empty: this one review also holds the whole change against the constitution.
Point it at the `Against:` lines of `build.md`, too: a finding whose place
already has an `Against:` line for that entry and no later `Against settled:` one
is not fixed; the PM settles it. A place the round of changes is to change is
fixed all the same.

If the final whole-branch review returns findings, dispatch ONE fix subagent
with the complete findings list — not one fixer per finding.
Per-finding fixers each rebuild context and re-run suites; a real
session's final-review fix wave cost more than all its tasks combined.
Then run exactly one scoped re-review of the fix wave
(`bash scripts/review-package PLAN_FILE FIX_BASE HEAD` by its absolute path,
from the working tree you're executing in, over the fix range,
[re-review-prompt.md](../re-review-prompt.md)).
With several repos, the one fix subagent works in each repo's worktree, and
the one re-review gets a package for each repo it changed.
For each deferred or parked finding that is fixed now, append
`Final: fixed <finding>`, worded as in its own line.
Adjudicate any residual findings as in the fix loop's breaker
(references/fix-loop.md): park with rulings, or rule on the load-bearing
ones and ledger what you decided. Only the four things that stop a running
plan (top of SKILL.md) stop you here. There is no second fix wave —
residual load-bearing findings surface to your human partner when
finishing-a-development-branch presents the options.

A place that still goes against a constitution entry then also gets its `Against:` line,
as "Against an entry" in [solo build](../../../references/solo-build.md) says.

### Finish

First append the `Final review: done` lines that are due.

Your final message is "The closing message" of
product-pipeline:finishing-a-development-branch, which takes its lists from
`build.md`. Do not write them here as well.

When the last review has ended, parked findings or not,
delete this plan's workspace (`rm -rf <workspace>`) in each repo's
worktree — `build.md` stays. Sibling directories belong to other plans; leave them
alone.

Use product-pipeline:finishing-a-development-branch.
