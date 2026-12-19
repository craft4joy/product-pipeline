---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code on one integration branch, with subagents. Use when the user wants a feature's spec built, with its implementation tickets done."
argument-hint: '[F-12]'
---

You have been provided a spec. This spec should have implementation tickets associated with it, describing how to implement the spec.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-product-pipeline`.

Invoked with a feature id: `/implement-spec F-12`. Without an id, the feature is inferred or asked ([../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant"). Stop and tell the user, building nothing, when `write-code` is `off` in the profile ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)), or when the feature has no generated spec or no implementation tickets (run `/to-spec` or `/to-tickets` first). Unattended, a step that needs the user stops and reports ([../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Unattended runs").

The goal is the entire spec implemented on a single **integration branch**, with every implementation ticket resolved the way the issue tracker closes work.

The implementation tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of implementation tickets which are ready to be grabbed.

Delegate all hands-on work, including debugging, to subagents, each started with a fresh context window.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, implementation tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

**Implementer subagents** should be run in the background where possible for maximum concurrency.

## Steps

1. Read the spec and implementation tickets to understand the task graph. The spec is `features/<band>/<ID>/<ID>-spec.md`, the tickets are `features/<band>/<ID>/implementation-ticket/<band>/` ([../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md)); `<band>` is the folder the feature is in. The spec is never edited by hand.

2. (optional) Use an **exploration subagent** to conduct any exploration required by the implementation tickets - relevant codebase files or external documentation. Ensure the exploration subagent can save files - it should save its markdown notes in a directory outside the code repo, accessible by all future subagents; give every later subagent that path. This lets **implementer subagents** focus on implementation rather than exploration.

3. Create the integration branch (named for the feature, for example `feature/F-12`; it is the feature branch of the profile), off the default branch ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "git": `write-code.branch`). If the issue tracker closes work through PRs, or the user asks for one, and `write-code.merge-request` allows it (`never` opens none, `ask` asks the PM first), open a draft PR after the first merge in step 5 (a branch with no commits ahead of main can't open one), marked as closing the spec and implementation tickets. The PM pushes the branch by hand first: every push is blocked.

4. Claim the implementation ticket before its subagent starts ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Implementation ticket lifecycle"); a claimed ticket is left alone by other sessions. Use a fresh **implementer subagent** for each implementation ticket, each in its own worktree on its own branch. Each implementer subagent:
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - calls the Skill tool with `tdd` to build the implementation ticket; seams come from the implementation ticket, and a seam it cannot settle from it is reported, not guessed (a subagent cannot ask the user);
   - with `docs.kept-current-by: builder`, updates the permanent docs the change makes untrue in the same change ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs"), and reports which files, or that none needed it;
   - writes each behaviour it decided that the spec does not state as one dated line under `## Decisions during the build` in its implementation ticket (local tracker; else in the ticket or merge request description), where `collect` reads it
   - merges the integration branch tip into its own branch before reporting done

5. Once an **implementer subagent** completes, merge its work to the integration branch with a **merger subagent**. With the local tracker, this session then closes that implementation ticket if its checks pass (the profile's `write-code.run.test` and the ticket's acceptance boxes; a ticket whose checks fail stays `claimed` and is named in the report), ticking its acceptance boxes ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Implementation ticket lifecycle"), and opens the file at its new path to confirm `Status: done` and that it left `implementation-ticket/open/`; if not, stop and report. A ticket whose work is merged is thus never left claimed when a later review stops the run. Subagents never write the status.

6. If this changes the **frontier** of available implementation tickets, kick off more **implementer subagents** to work on the new implementation tickets. This allows for maximum concurrency.

7. Once all implementation tickets are complete, call the Skill tool with the pipeline's `code-review` (`product-pipeline-write-code:code-review`, not the general one) on the integration branch; it settles its own findings ([../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md), "Who settles"), and this step only applies the fix list it settled and runs the retry. The facts here: the fix list goes to a single fresh **implementer subagent**; step 8 does not run while a decision ticket it filed stays open; the retry is `code-review` on the integration branch, in full.

8. If a draft PR exists, rewrite its body (keeping the closing references), comment the code review's reports on it and mark it ready for review. Otherwise, resolve each implementation ticket still open the way the issue tracker closes work (the local tracker's are closed in step 5), and report the integration branch to the PM in the reply.

9. Clean up all **implementer subagent** worktrees. This runs always, also after a stop on a decision ticket; the stop's report to the PM names the filed decision tickets and the integration branch.

## Next step

The last line is the one `status.py next <ID>` prints, unchanged ([Next step](../pipeline-rules/SKILL.md)). Every stop (`write-code` off, no spec or tickets, a filed decision ticket) ends with it too.
