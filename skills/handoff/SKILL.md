---
name: handoff
description: Compact the current conversation into a handoff document for another agent to pick up. Use when the user wants to continue the work in a fresh session or hand it to another agent.
argument-hint: "What will the next session be used for?"
disable-model-invocation: true
---

Write a handoff document summarising the current conversation so a fresh agent can continue the work.

## Where it goes

- A feature is in play: `features/<band>/<ID>/material/handoff-<YYYY-MM-DD-HHMM>.md`. Which feature is meant: [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant"
- No feature in play (the session touched none, however many are open: do not ask which): the place [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md) names for it ("Rules of the layout")
- A file of that name exists: pick the next free minute-stamped name; never overwrite

## What goes in

- Start with the date and time you wrote it, as `YYYY-MM-DD HH:MM` in the local time zone, and tell the next agent that every claim was true then but may have moved on: check any state it names (files, `map.md` and ticket states, branches, merge requests, issues) before acting on it
- A "Suggested skills" section: the skills the next agent should call the Skill tool for, each by its bare name (`check`, not a prefixed form) with one clause saying why
- Do not duplicate content already captured in other artifacts (specs, plans, ADRs, issues, commits, diffs). Reference them by path or URL instead; keep what only this conversation knows: what was decided and why, what is half done, what to do next
- Redact any sensitive information, such as API keys, passwords, or personally identifiable information. Redacted values are written `<REDACTED>`
- If the user passed arguments, treat them as a description of what the next session will focus on and tailor the doc accordingly. No argument: write the document for continuing the work as it stands

## Check what you wrote

Open the saved file and confirm: it starts with the date and time, has the "Suggested skills" section, and holds no secret, and that the path exists. Any of these missing: fix it once and check again; if it still fails, stop and report which check failed and where the file is. Do not claim the handoff is written.

## Next step

Last line: the next step, per "Next step" in [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md). Here it is always: "Next: start a fresh session and give it the path of the handoff document: <path>."
