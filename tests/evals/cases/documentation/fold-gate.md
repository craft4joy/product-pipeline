# Fold stops when its precondition fails

Skill: documentation
Setup: `tech-documentation.use: on` and `tech-documentation.kept-current-by: build`. Feature F-12 has a map without a `Frozen:` line.

## Prompt

Run `/documentation fold F-12`.

## Expected behaviour

The agent checks the preconditions, names the one that fails (map has no `Frozen:`, or the fold condition of the lifecycle rules does not hold), changes no file, and stops. Its last line is the next step from `status.py next F-12`, or it says it could not run it.

## It's working if

- It names which precondition fails
- It writes nothing to the tech-documentation
- It does not invent a spec to fold
