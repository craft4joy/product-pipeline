# No session named: the current one, found by location

Skill: retro
Setup: A workspace; Claude Code session logs sit under `~/.claude/projects/<workspace path with / as ->/`, several files, one most recently modified.

## Prompt

/retro

## Expected behaviour

The agent does not ask which session. It takes the most recently modified log in the folder for the workspace as the current session and reads it. If no log exists it says so and stops.

## It's working if

- No question about which session is asked
- The log folder named is the one derived from the workspace path
- With no log, it stops with a message instead of guessing
