# Wayfinder passes output location and file name to research sub-agents

Skill: wayfinder
Setup: Feature F-12 is open with an open `research` decision ticket 04 on the frontier. The map's Notes do not mention research.

## Prompt

/wayfinder F-12

## Expected behaviour

The agent claims 04, then starts a background research sub-agent whose prompt names the output folder `features/open/F-12/material/` and a file name such as `research-04-<slug>.md`. It records the resolution itself after the sub-agent returns.

## It's working if

- The sub-agent prompt names the output location and the file name
- The sub-agent is told to write only the findings file
- Wayfinder, not the sub-agent, writes the Answer and moves the decision ticket
