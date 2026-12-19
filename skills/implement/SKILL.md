---
name: implement
description: "Implement a piece of work based on a spec or set of implementation tickets. Use when the user wants one implementation ticket, or a feature's spec, built."
disable-model-invocation: true
argument-hint: '[<feature id (F-12) | implementation ticket path or number>]'
---

Implement the work described by the user in the spec or implementation tickets.

If the user passes an implementation ticket reference (its path or number), fetch it (and its spec, if any) from the issue tracker and state its title before starting. A feature id means that feature's spec (`<ID>-spec.md` in its folder) and its open, unblocked implementation tickets, one after another. If the reference is ambiguous, ask.

Call the Skill tool with "tdd" where possible, at pre-agreed seams.

Run typechecking regularly, single test files regularly, and the full test suite once at the end. The full suite is the command in `write-code.run.test` of `pipeline.yaml` ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "write-code"), run in the code repo; `none` there means skip the step and say so in the report.

With `docs.kept-current-by: builder`, update the permanent docs the change makes untrue in the same change ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs"); say in the report which files, or that none needed it.

Once done (decision lines below written first), commit your work on a feature branch as [../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "git" says (`write-code.branch`, never the default branch).

Write each behaviour you decided that the spec does not state as one dated line under `## Decisions during the build` in the implementation ticket (the lines `collect` reads). Then open the ticket and confirm each line is there; if one is not, stop and report.

Then call the Skill tool with "code-review" to review the work. Commit any fixes on top.

With the local issue tracker, claim the implementation ticket before any work and close it when done: [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Implementation ticket lifecycle". After the claim and again after the close, open the ticket and confirm its `Status:` and its folder (`open/` or `closed/`) match; if they do not, stop and report.

Your last line is the next step: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step".
