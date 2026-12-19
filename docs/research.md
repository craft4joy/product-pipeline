# research

## What it does

Investigates a question against primary sources (official docs, source code, specs) and saves the findings as one Markdown file in your workspace. Every claim carries its source; what could not be traced is listed under "Unresolved" instead of being stated as fact. Started by you, it runs as a background agent so you keep working; started by another skill, it does the reading itself.

## When to use it

- You want a topic researched or docs or API facts gathered
- You want reading legwork delegated to a background agent
- To record a decision that rests on the findings, use `wayfinder` or `grill-with-docs`; research only gathers

## Common questions

**Where does the file go?**
Where the caller says. With no instruction, into the folder where the workspace already keeps such notes, usually the feature's `material/` folder, and the reply says where. Never into a code repo.

**Does it start another agent?**
Only when you start it. When another skill started it as a background agent, it does the work itself.

**What if a fact cannot be found?**
It is not written as a fact. It sits under "Unresolved" with what was checked.

## It's working if

- Each claim in the file has a source you can open
- The file ends with an "Unresolved" section
- The reply gives the file path and a short summary

## The practice behind it

Fresh-context sub-agent, in the established form of context engineering: the reading happens in a clean context and only a condensed result comes back. Source: Anthropic, [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents).
