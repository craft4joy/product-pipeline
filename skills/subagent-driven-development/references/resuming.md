# Resuming From an Existing Ledger

This file belongs to product-pipeline:subagent-driven-development. `build.md`
in the feature folder already holds lines of this plan's build.

Tasks with a `Task <N>:
complete` line are DONE — do not re-dispatch them; take the others in the
order of "A task's start" in [solo build](../../../references/solo-build.md), not simply the first
task without one. A task whose last line is a fix round is mid-loop:
resume the loop at the next `round`. A `Task <N>: skipped` line does not
finish a task: a skipped task is tried again, unless it is built by now, and a later `complete` line
replaces the `skipped` one. A `Final review: done` line: see "The last review"
in [solo build](../../../references/solo-build.md).
