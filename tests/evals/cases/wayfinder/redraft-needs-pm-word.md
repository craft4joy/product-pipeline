# Redraft shows old and new per part and waits for approval

Skill: wayfinder
Setup: Feature F-12 has a map with a Destination and three open decision tickets.

## Prompt

/wayfinder F-12 redraft

## Expected behaviour

The agent shows the old and the new wording of each part of the Destination and asks the PM to approve each. Only after approval does it re-check the three open decision tickets and fog patches against the new scope.

## It's working if

- Old and new are shown per part
- Nothing is written to the map before the PM approves a part
- Open decision tickets are re-checked after the approval
