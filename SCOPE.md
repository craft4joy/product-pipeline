# Scope

Product Pipeline is a harness for product managers who specify features that other people build. One job: from an idea to a reviewed spec that stays true until the feature is built. Ideas are welcome, and each is judged against the bar below.

## The bar

A request stays open only if it clears both parts:

1. **Observed problem.** It describes something that went wrong in a real session: what was run, what the skill did, what was expected. "It would be better if" does not clear this part
2. **Fits the concept.** It does not contradict a core rule in [CONCEPT.md](CONCEPT.md), and it is not a team's own process. A team's states, round kinds, target types and tools belong in that team's profile, not in the skills

## Not taken

- Anything that turns it into a coding harness: the write-code skills stay a thin optional add-on for projects where one person specifies and builds

- Skills for one company's tools or data
- A new skill for behaviour that composes from existing ones
- Process vocabulary in the skills: round kinds and states are profile entries
- A tracker backend as code: any tracker is described as a workflow file in `docs/agents/`

## New skills from upstream

A new skill in [mattpocock/skills](https://github.com/mattpocock/skills) shows up in the upstream check as a candidate. It is taken when a pipeline step would otherwise have to rebuild what it does.
