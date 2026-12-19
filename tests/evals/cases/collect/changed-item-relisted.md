# Collect relists a changed item once

Skill: collect
Setup: Local tracker. Feature F-12 has a generated spec and `material/collect-log.md` with `Harvested: 2026-12-10` listing the line "2026-12-08 Rounding per full day" of ticket 03 as matches. Since then ticket 03 got a new line "2026-12-12 Rounding per half day" and the old line is unchanged.

## Prompt

Use the collect skill on F-12 with the argument `build`.

## Expected behaviour

The agent skips the unchanged logged line, reads the new line (dated after `Harvested:`), classifies it, and lists changed items in the new log section with `(changed)` where an already logged item changed.

## It's working if

- The unchanged line is not listed again
- The new line is classified and, being a contradiction of the spec's rounding, gets a decision ticket
- The log section's `Since:` is 2026-12-10
