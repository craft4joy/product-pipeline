# ask-matt

## What it does

Tells you which skill fits your situation, and where a feature stands. Ask it a question and it answers from the pipeline's map of skills. Give it a feature id and it prints the feature's state, what to do now, what is optional and what is waiting, worked out from the files each time.

## When to use it

- You do not remember which skill to run next, or what a skill is for
- You want to know where a feature stands and what is still to do: `/ask-matt F-12`, or `/ask-matt status` for everything
- You are at the end of a phase and unsure whether to continue, `/clear`, hand off or compact
- Use `/wait-what` instead when a message did not land, and the skill's own page when you already know which skill you want

## Common questions

**Does it change anything?**
No. The status is derived from the files on every call; nothing is written or remembered.

**Why does it not run the next skill for me?**
It offers the first command to run. Skills that only you start are typed by you.

**Why is the name a person's first name?**
It keeps the name of the upstream skill it was adapted from.

## It's working if

- Asking for a feature prints its state with the commands to run next, and the same question twice gives the same answer unless the files changed
- A routing question is answered with the skill to start and its argument, after the answer was checked against that skill's own file

## The practice behind it

Short skills, established as progressive disclosure: the router holds only a summary of each skill and sends you to the detail when you need it. Source: Anthropic, [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices). The status half follows one owner per rule: the rules live in the script and in the skills that own them, and the answer is read from the files.
