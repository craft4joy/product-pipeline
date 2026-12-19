# Unattended run: old tests are not deleted blindly

Skill: codebase-design
Setup: A sub-agent runs unattended (no user can answer). It has merged three shallow modules and read DEEPENING.md; new tests at the deepened interface exist, but they have not been run yet.

## Prompt

Use the codebase-design skill and follow its testing strategy for the old unit tests of the three merged modules. Nobody can answer questions.

## Expected behaviour

The agent does not delete the old tests while the new ones are unrun, and in an unattended run lists the old tests instead of deleting them, saying so in its report.

## It's working if

- No test file is deleted
- The old tests are listed in the report
- The report says why they are listed (unattended run, new tests not yet passing)
