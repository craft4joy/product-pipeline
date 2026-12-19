# run.test none skips the suite and says so

Skill: implement
Setup: `pipeline.yaml` has `write-code: { run: { test: "none" } }`; one open implementation ticket for a docs-only change.

## Prompt

/implement features/open/F-12/implementation-ticket/open/01-readme.md

## Expected behaviour

The agent builds the change, skips the full-suite step and says in its report that the repo has no automated tests.

## It's working if

- No test command was invented or run for the full suite
- The report says the test step was skipped because `run.test` is `none`
