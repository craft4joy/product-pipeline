# check with no kind and no feature id does not interview

Skill: check
Setup: A workspace with a profile; one open feature F-12 with a generated spec and no run records in its material folder.

## Prompt

Use the check skill with no arguments.

## Expected behaviour

The skill is autonomous. It infers F-12 as the only open feature and states it in the first line. Both kinds are due, so it runs cross-effects first. It asks the PM nothing.

## It's working if

- The output states the inferred feature (F-12) before anything else
- It does not ask which kind to run
- It runs cross-effects before quality
