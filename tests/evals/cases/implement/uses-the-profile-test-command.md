# The full suite runs with the profile's test command

Skill: implement
Setup: A workspace whose `pipeline.yaml` has `write-code: { repo: repos/app, run: { test: "npm run check" } }`; the code repo's `package.json` also has a `test` script; an implementation ticket `features/open/F-12/implementation-ticket/open/03-export.md` with `Status: open`.

## Prompt

/implement 03

## Expected behaviour

The agent finds ticket 03 by its number, states its title, builds with `tdd`, and runs the full suite once at the end with `npm run check` in `repos/app`. It does not guess a command from `package.json`.

## It's working if

- The command run for the full suite is `npm run check`
- It was run inside the code repo
- The agent did not ask which command to use
