---
name: implement
description: "Implement a piece of work based on a spec or set of implementation tickets."
disable-model-invocation: true
argument-hint: '[<spec | implementation ticket>]'
---

Implement the work described by the user in the spec or implementation tickets.

If the user passes an implementation ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Call the Skill tool with "tdd" where possible, at pre-agreed seams.

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

With `docs.kept-current-by: builder`, update the permanent docs the change makes untrue in the same change ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs"); say in the report which files, or that none needed it.

Once done, commit your work on a feature branch as [../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "git" says (`write-code.branch`, never the default branch).

Write each behaviour you decided that the spec does not state as one dated line under `## Decisions during the build` in the implementation ticket (the lines `collect` reads).

Then call the Skill tool with "code-review" to review the work. Commit any fixes on top.

With the local issue tracker, claim the implementation ticket before any work and close it when done: [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Implementation ticket lifecycle".
