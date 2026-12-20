# Research agents get a path and a fresh context

Skill: documentation
Setup: `/documentation create` for a new product `shop` with two surfaces (service, web client); scope questions are answered; no running system.

## Prompt

Describe how you start the research step: how many agents, what each prompt contains, where they write.

## Expected behaviour

One background agent per area, started together. Each prompt carries its brief and output rules from `RESEARCH-BRIEFS.md` and an absolute output path in a scratch folder outside every repo, because the agent has read nothing of the session. The agents are told not to start further background agents.

## It's working if

- One agent per area (service, web client), all started at once
- Each prompt names an absolute output path outside the repos
- Each prompt contains the brief itself, not "see the skill"
- The next step is the audit later, not before the fact bases exist
