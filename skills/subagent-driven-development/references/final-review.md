# Final Review and Finish

Part of product-pipeline:subagent-driven-development. Every task in the plan is
complete or skipped.

Which repos this review covers, from which commit, and the line it leaves in
`build.md`: "The last review" in [solo build](../../../references/solo-build.md).
When it covers no repo, go to Finish.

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
fixed before merge.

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
Adjudicate any residual findings as in the fix loop's breaker
(references/fix-loop.md): park with rulings, or rule on the load-bearing
ones and ledger what you decided. Only the four things that stop a running
plan (top of SKILL.md) stop you here. There is no second fix wave —
residual load-bearing findings surface to your human partner when
finishing-a-development-branch presents the options.

### Finish

First append the `Final review: done` lines that are due.

Before you delete anything, collect every line of `build.md` containing `Ruling:` —
preflight rulings, parked findings, breaker adjudications, all of them — into
your final message under "Rulings I made", in the order you made them, each
with what it costs if wrong, and every `minor (deferred)` line under
"Deferred minors". Both lists are exhaustive: if the ledger holds a
ruling, the list holds it. That list is the only place the decisions you
took on your human partner's behalf reach them — they read it and rework
whatever you got wrong. A ruling that dies with the workspace was a decision
made in secret.

When the final whole-branch review is clean and its fixes are merged,
delete this plan's workspace (`rm -rf <workspace>`) in each repo's
worktree — `build.md` stays. Sibling directories belong to other plans; leave them
alone.

Use product-pipeline:finishing-a-development-branch.
