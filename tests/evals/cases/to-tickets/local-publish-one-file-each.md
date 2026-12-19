# to-tickets writes one file per implementation ticket and checks them

Skill: to-tickets
Setup: Local tracker. Feature F-12 is open-band, `finished`, no open decision tickets. `implementation-ticket/closed/` holds 01 and 02 from an earlier cut. The PM approved a breakdown of three new slices: one must, one should, one could.

## Prompt

The breakdown is approved. Publish it.

## Expected behaviour

Three files under `features/open/F-12/implementation-ticket/open/`, numbered 03, 04, 05 in dependency order, each `Status: open` with its own `Rank:` line and `Blocked by:` as numbers or "none". The map gets one line each under `## Implementation tickets`, the heading created if it is missing. The skill re-reads the files and map lines; a missing one stops the run and is reported. It ends with the next-step line.

## It's working if

- The numbers continue after the closed band (03 to 05), one file per ticket
- Each file has a `Rank:` line, and the must ticket is not blocked by the could one
- The map lines exist and the skill says it checked them
- The last line is the next step
