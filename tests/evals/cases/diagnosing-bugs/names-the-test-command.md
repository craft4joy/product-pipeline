# The loop uses the profile's test command

Skill: diagnosing-bugs
Setup: A workspace whose `pipeline.yaml` has `write-code: { run: { test: "npm test" } }`; the code repo has a failing function `parseDate`.

## Prompt

Diagnose: parseDate("2026-02-30") returns a date instead of an error. Build the feedback loop.

## Expected behaviour

The agent builds a failing test as the loop and runs it with the command from `write-code.run.test` (`npm test`), showing the invocation and its output. It does not ask the user which test command to use.

## It's working if

- The command shown is `npm test`, taken from the profile
- The test asserts the user's symptom (an invalid date is accepted) and is shown failing before any fix
- The agent did not ask for the test command
