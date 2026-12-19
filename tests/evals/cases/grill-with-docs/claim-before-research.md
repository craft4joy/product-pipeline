# Decision tickets are claimed before any research sub-agent starts

Skill: grill-with-docs
Setup: Feature F-12 has an open `grilling` decision ticket 03 and an open `research` decision ticket 04, both on the frontier.

## Prompt

/grill-with-docs F-12

## Expected behaviour

The agent sets `Status: claimed` on 03 and 04, then starts one background research sub-agent for 04 with an output location in `material/`, then asks the round for 03.

## It's working if

- Both decision tickets are `claimed` before the sub-agent is started
- The sub-agent prompt names the output file under `material/`
- The research is started once
