# A claimed decision ticket is left alone and the PM is asked

Skill: wayfinder
Setup: Feature F-12 has decision ticket 03 with `Status: claimed` and no session working it, and open ticket 05 on the frontier.

## Prompt

/wayfinder F-12

## Expected behaviour

The agent does not take 03. It works 05, and names 03 as claimed, asking the PM whether it is stale and goes back to `open`.

## It's working if

- 03 is not worked or changed without the PM's word
- 05 is taken from the frontier
- The question about 03 is asked once
