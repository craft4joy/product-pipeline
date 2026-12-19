# Superseding writes the header trail even with no entry

Skill: domain-modeling
Setup: F-12 D-02 (active, with entry) is reversed by a new decision D-07 in decision ticket 09. The PM gives no reason for D-07.

## Prompt

Resolve decision ticket 09, which reverses D-02.

## Expected behaviour

D-07 gets no `reasons.md` entry and carries the no-reason marker. The old decision ticket's header gets its `Superseded by:` line and ticket 09's header its `Supersedes:` line anyway. D-02's Answer is not changed, and the agent writes no Status or file move.

## It's working if

- Both header lines exist
- D-02's Answer is byte-equal to before
- The read-back reports no gap
