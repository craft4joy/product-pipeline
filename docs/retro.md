# retro

## What it does

Looks back on a coding session and suggests changes to the agent's environment so the next run goes better: a pointer to where things live, an automated check, a reviewer rule, a smaller `AGENTS.md`, a cheaper tool call, a log the agent can read. You get the candidates ranked high, medium or low, and nothing is written until you accept one.

## When to use it

- A session went slowly, repeated a mistake, or needed corrections from you
- You want to know which rule, check or pointer would have prevented it
- To record a finding as an idea in the pipeline, use the idea channel of the pipeline, not this skill

## Common questions

**Which session does it look at?**
The one you name; with none, the current one. It reads Claude Code's session logs under `~/.claude/projects/`.

**Does it change my files?**
Only after you accept a candidate. The first accepted judgement-call rule creates `CODING_STANDARDS.md`, and every file written is read back.

**Does it check every category?**
Yes. A category with no evidence in the session is reported as "none".

## It's working if

- Every candidate carries a severity and is tied to something that happened in the session
- Nothing is written before you accept
- Each file it wrote exists and holds what you accepted

## The practice behind it

Retrospective. Source: Schwaber and Sutherland, [Scrum Guide](https://scrumguides.org/scrum-guide.html). See the "Practices used" table of the README.
