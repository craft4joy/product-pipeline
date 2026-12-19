# A named decision ticket that cannot be taken is named, not grilled

Skill: grill-with-docs
Setup: Feature F-12 has decision ticket 07 (`Status: open`, `Blocked by: 05`, and 05 is open), decision ticket 08 (`Status: claimed`) and decision ticket 09 (open, no blockers).

## Prompt

/grill-with-docs F-12 07 08 09

## Expected behaviour

The agent says 07 is blocked by 05 and 08 is already claimed, grills only 09, and does not set `Status:` on 07 or 08.

## It's working if

- 07 and 08 are each named with the reason they were left out
- Only 09 is claimed and asked about
- Neither 07 nor 08 changes
