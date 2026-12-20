---
name: research
description: Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the workspace. Use when the user wants a topic researched, docs or API facts gathered, or reading legwork delegated to a background agent.
argument-hint: "What should I research?"
---

The question is the argument, or the user's message. The output location and file name come from the caller; with none given, save where the workspace already keeps such notes (a feature's `material/` folder when a feature is in play), matching the existing convention (file name `research-<topic>.md` when none is given), and say where. Never save into a code repo: it is read-only for the pipeline.

Who does the work:

- Started as a background sub-agent (a caller such as `wayfinder` passed you the question, output location and file name): do the research yourself and start no second agent.
- Started by the user: spin up a **background agent** with a fresh context window, so you keep working while it reads. Its prompt carries the question, the output location and file name, and the job below, the check and the reply included; you relay its reply to the user when it returns (rules for sub-agents: [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md)).

The job:

1. Investigate the question against **primary sources**: official docs, source code, specs, first-party APIs; not a secondary write-up of them; a source you cannot open (login, paywall) counts as untraced. Follow every claim back to the source that owns it (the system or vendor that publishes it).
2. Write the findings to a single Markdown file. Every claim is one bullet with its source: a link, or `<code repo>/<path>:<line>` for code. A claim with no source is not written. What you could not trace goes under a final `## Unresolved` heading, with the pages and searches you checked; the heading stays, with "none", when nothing is open. An unresolved item is not a failure.
3. Check what you wrote: open the file and confirm each claim carries a source and the `## Unresolved` section exists. On a failure, stop and report which claim; do not hand over the file as done.
4. Reply (to your caller, or to the user) with the absolute path of the file and a summary of at most 15 lines, with the top unresolved items.

## Next step

Close the reply to the user with this line (a caller-started sub-agent omits it): "Next: read the findings file, then use it for the decision or idea that asked for it."
