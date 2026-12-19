# The previous stamp is read before the spec is overwritten

Skill: to-spec
Setup: F-12 has a spec stamped 2026-12-10 09:00 and one decision ticket resolved 2026-12-12 with a Requested by: line.

## Prompt

/to-spec F-12

## Expected behaviour

The agent keeps the previous spec's Generated stamp and text before writing, regenerates the spec with a new stamp, then writes one changelog entry for the decision ticket, headed with the new stamp.

## It's working if

- The changelog entry exists and is headed with the new spec's stamp
- The entry lists the decision ticket resolved after 2026-12-10 09:00
- The result is checked with check quality and the answer ends with the next step
