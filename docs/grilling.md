# grilling

## What it does

Interviews you about a plan, decision or idea until you and the agent share one understanding. It maps the decisions as a tree, asks every question that can be asked now in one numbered round with a recommended answer each, looks up facts itself, and waits for your answers before the next round. Run on its own it writes no files.

## When to use it

- You want to stress-test a plan, a decision or an idea ("grill me")
- You want the open questions put to you in rounds, with a recommendation each
- To settle the decisions of a feature and record them, use `grill-with-docs`, which builds on this skill

## Common questions

**Why does it ask several questions at once?**
Every question whose prerequisites are settled is asked in one round, so you answer them together. A question that depends on another open one waits for a later round.

**What does a bare `yes` mean?**
It accepts the recommended answer. Reasons and the other reply words are owned by `domain-modeling`; with no feature in play, replies settle the answers only.

**Does it write anything?**
No. Standalone, it only talks. `grill-with-docs` records the result.

## It's working if

- Each round is numbered, every question carries a recommended answer, and a question is worded so that "yes" accepts it
- It waits for your answers before asking the next round
- Facts it could look up are not put to you

## The practice behind it

Fewer, better questions, in the established form of human-in-the-loop questioning for decisions only a person can make. Source: OpenAI, [Practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf).
