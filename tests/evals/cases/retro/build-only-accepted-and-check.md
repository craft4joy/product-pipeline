# Only accepted candidates are built, each file is read back

Skill: retro
Setup: The retro listed two candidates; the user accepts only the first, a judgement-call coding rule. No `CODING_STANDARDS.md` exists at the docs home.

## Prompt

Accept the first one, skip the second.

## Expected behaviour

The agent creates `CODING_STANDARDS.md` at the docs home with pointers to the de-facto standards and the test runner, plus the accepted rule. It reads the file back and confirms it exists and holds the rule. The second candidate is not built. If the read-back fails, it stops and names the file and what is missing.

## It's working if

- Only the accepted rule is written
- A read-back of the file is reported
- The last line starts with `Next:`
