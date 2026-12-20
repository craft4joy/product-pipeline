---
name: wait-what
description: "Re-pitch the last message in simple words with the missing context. Use when the user says it did not land (\"wait, what?\"), or types /wait-what."
---

Wait, I don't understand where you've got to here. Re-pitch that: give me a little bit of context, talk in ASD-STE100 Simplified Technical English, and use the ubiquitous language from `GLOSSARY.md` at the docs home (`../pipeline-rules/PROFILE.md`, "Docs"; follow `GLOSSARY-MAP.md` to the right one if the repo has more than one).

- "That" is your last message. The user wants it again, simpler, with the context they miss.
- Answer in chat. Write no file.
- Work already in flight (an unattended run, a background agent) goes on. Re-pitch only; do not stop it.
- Use the terms of `GLOSSARY.md` for every domain idea in the message. For the rules and reasons behind them, name the file they are in (`rules.md`, `reasons.md`, the tech-documentation); link it, do not copy it.
- A file that is not there is not an error: go on without it and say so in one line.

## Next step

Last line, always the same (see [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md)): "Next: tell me if this landed, or say which part did not."
