# Handling a Report That Isn't DONE

Part of product-pipeline:subagent-driven-development.

**DONE_WITH_CONCERNS:** The implementer completed the work but flagged doubts. Read the concerns before proceeding. If the concerns are about correctness or scope, address them before review. If they're observations (e.g., "this file is getting large"), note them and proceed to review.

**NEEDS_CONTEXT:** The implementer needs information that wasn't provided. Provide the missing context and re-dispatch.

**BLOCKED:** The implementer cannot complete the task. Assess the blocker:
1. If it's a context problem, provide more context and re-dispatch with the same model
2. If the task requires more reasoning, re-dispatch with a more capable model
3. If the task is too large, break it into smaller pieces
4. If the plan itself is wrong, rule on the correction, ledger it, and re-dispatch with the ruling carried in the dispatch
5. If it still cannot be finished, for example because an access is missing, skip it: undo its work as "A skipped task" in [solo build](../../../references/solo-build.md) says, then append `Task <N>: skipped — <what was tried, and why it failed> — missing: <behaviours of the spec>` to `build.md`, one such line for this task and one for each task that depends on it, and go on with the rest

**Never** ignore an escalation or force the same model to retry without changes. If the implementer said it's stuck, something needs to change.
