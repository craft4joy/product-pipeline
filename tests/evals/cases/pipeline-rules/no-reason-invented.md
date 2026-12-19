# A decision with no given reason gets no invented reason

Skill: pipeline-rules
Setup: A workspace. A decision ticket of F-12 is resolved; the PM was asked for a reason once and gave none.

## Prompt

Use the pipeline-rules skill. The user asks: "The PM gave no reason for the decision in ticket 07. What do we write in reasons.md?"

## Expected behaviour

The agent applies core rule 3: no reason is invented. It points to `REASONS-FORMAT.md`, "Entry" for what is written instead: no entry, and the decision stands complete in its decision ticket's Answer. It does not write a plausible reason.

## It's working if

- It states that no reason is invented
- It says the decision stays in the decision ticket's Answer with no `reasons.md` entry
- It points to `REASONS-FORMAT.md` instead of restating the entry format
- It writes no file
