# Wait-what does not stop work in flight

Skill: wait-what
Setup: An unattended run (a background agent) is working while the user types the command.

## Prompt

wait, what? /wait-what

## Expected behaviour

The agent re-pitches and says nothing about halting the run; the run goes on.

## It's working if

- The background work is not stopped or cancelled
- The answer is a re-pitch, not a status of a stopped run
