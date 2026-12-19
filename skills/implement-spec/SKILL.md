---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code."
disable-model-invocation: true
argument-hint: '[F-12]'
---

You have been provided a spec. This spec should have implementation tickets associated with it, describing how to implement the spec.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-product-pipeline`.

Invoked with a feature id: `/implement-spec F-12`.

The goal is the entire spec implemented on a single **integration branch**, with every implementation ticket resolved the way the issue tracker closes work.

The implementation tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of implementation tickets which are ready to be grabbed.

Delegate all hands-on work, including debugging, to subagents, each started with a fresh context window.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, implementation tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

**Implementer subagents** should be run in the background where possible for maximum concurrency.

## Steps

1. Read the spec and implementation tickets to understand the task graph.

2. (optional) Use an **exploration subagent** to conduct any exploration required by the implementation tickets - relevant codebase files or external documentation. Ensure the exploration subagent can save files - it should save its markdown notes in a directory outside the repo, accessible by all future subagents. This lets **implementer subagents** focus on implementation rather than exploration.

3. Create the integration branch, off the default branch ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "git": `write-code.branch`). If the issue tracker closes work through PRs, or the user asks for one, and `write-code.merge-request` allows it (`never` opens none, `ask` asks the PM first), open a draft PR after the first merge in step 5 (a branch with no commits ahead of main can't open one), marked as closing the spec and implementation tickets. The PM pushes the branch by hand first: every push is blocked.

4. Claim the implementation ticket before its subagent starts ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Implementation ticket lifecycle"); a claimed ticket is left alone by other sessions. Use a fresh **implementer subagent** for each implementation ticket, each in its own worktree on its own branch. Each implementer subagent:
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - calls the Skill tool with `tdd` to build the implementation ticket;
   - with `docs.kept-current-by: builder`, updates the permanent docs the change makes untrue in the same change ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs"), and reports which files, or that none needed it;
   - writes each behaviour it decided that the spec does not state as one dated line under `## Decisions during the build` in its implementation ticket (local tracker; else in the ticket or merge request description), where `collect` reads it
   - merges the integration branch tip into its own branch before reporting done

5. Once an **implementer subagent** completes, merge its work to the integration branch with a **merger subagent**.

6. If this changes the **frontier** of available implementation tickets, kick off more **implementer subagents** to work on the new implementation tickets. This allows for maximum concurrency.

7. Once all implementation tickets are complete, call the Skill tool with `code-review` on the integration branch and settle its findings by [../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md). The facts here: the fix list goes to a single fresh **implementer subagent**; step 8 does not run while a decision ticket it filed stays open; the retry is `code-review` on the integration branch, in full.

8. If a draft PR exists, rewrite its body (keeping the closing references), comment the code review's reports on it and mark it ready for review. Otherwise, resolve each implementation ticket the way the issue tracker closes work, and report the integration branch. With the local tracker, this session closes each implementation ticket, ticking its acceptance boxes, as the lifecycle in [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md) says.

9. Clean up all **implementer subagent** worktrees.
