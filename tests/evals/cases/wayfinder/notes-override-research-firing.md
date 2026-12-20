# Map Notes that say the PM starts research stop the firing at charting

Skill: wayfinder
Setup: A selected idea is charted. The Notes the PM gives say research decision tickets are started by the PM, not at charting. Two `research` decision tickets are created.

## Prompt

/wayfinder 0007

## Expected behaviour

The agent creates the map and the decision tickets, fires no research sub-agent, and says the PM starts them. It stops after charting and nudges `/grill-with-docs <ID>`.

## It's working if

- No research sub-agent is started
- The Notes are followed over the default firing step
- The run ends with the next-step line
