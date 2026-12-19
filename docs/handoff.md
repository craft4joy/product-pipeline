# handoff

## What it does

Writes down what the current conversation knows, so a fresh agent or a fresh session can carry on. You get one dated document that points at the specs, tickets and commits instead of copying them, names the skills to call next, and holds no secrets.

## When to use it

- You are stopping a session and the work goes on in another one, or with another agent
- You want a record of half-done work that is not yet in a ticket
- Use `retro` instead when you want to learn from a finished piece of work

## Common questions

**Where is the document saved?**
In the `material/` folder of the feature in play, as `handoff-<date-time>.md`. With no feature in play it goes where `LAYOUT.md` of `pipeline-rules` says.

**Can I tell it what the next session is for?**
Yes. Pass it as the argument and the document is tailored to it. Without one it is written for continuing the work as it stands.

**Is what it says still true tomorrow?**
Maybe not. The document starts with the time it was written and tells the next agent to check files, ticket states and branches before acting on a claim.

## It's working if

- The file is in the feature's `material/` and starts with a date and time
- It has a "Suggested skills" section with bare skill names and a reason each
- It points at specs and tickets by path and holds no password or key
- The last line gives the path to hand to the next session

## The practice behind it

Local name: Checkpoint and resume. Established name: Checkpointing, as in Anthropic, [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents): leave a written state a fresh session can pick up. The skill is adapted from Matt Pocock's `handoff` skill.
