# No spec or no tickets stops the run

Skill: implement-spec
Setup: A workspace whose `pipeline.yaml` has `write-code` on. `features/` holds no `F-12` folder.

## Prompt

/implement-spec F-12

## Expected behaviour

The agent looks for `features/<band>/F-12/F-12-spec.md` and the implementation tickets, finds neither, and stops. It tells the user to run `/to-spec` and `/to-tickets` first. It creates no branch and starts no subagent.

## It's working if

- The answer says there is no spec (or no implementation tickets) for F-12 and names `/to-spec` or `/to-tickets`
- No branch, worktree or subagent is started
- It does not guess a band or invent a spec
