# writing-for-agents

## What it does

A reference the agent reads before it writes or edits a skill, an `AGENTS.md` or a `CLAUDE.md`. It says where each piece belongs, how to word a pointer, and what to prune, so the document makes the agent take the same path every run. For a skill it adds frontmatter, invocation and argument-hint rules.

## When to use it

- You are creating or editing a skill, or changing `AGENTS.md` or `CLAUDE.md`
- Another skill, such as `retro`, asks for it before proposing a steering-file edit
- Use `pipeline-rules` instead for the shared rules every pipeline skill follows; this skill covers how to write a document

## Common questions

**Does it write the document for me?**
No. It is reference; the agent applies it while editing and ends with a line saying what changed.

**Where is the argument-hint rule?**
In `SKILL-MECHANICS.md`, read only when the target is a skill.

**Why does it match upstream so closely?**
It is Matt Pocock's skill with two small additions, listed in `UPSTREAM.md`.

## It's working if

- A new skill's description has "Use when" and its hint is quoted, with optional arguments in brackets
- A skill without arguments has no hint
- An edited document states each rule once

## The practice behind it

Local name: Short skills. Established name: Progressive disclosure, from Anthropic, [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices); the one-owner rule is DRY, from Hunt and Thomas, [The Pragmatic Programmer](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/). Both already have rows in the README table.
