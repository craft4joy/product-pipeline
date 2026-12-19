# A bare yes records no reason

Skill: domain-modeling
Setup: Workspace `issue-tracker: local`, feature F-12 with `reasons.md` holding D-1 to D-3 and decision ticket `tickets/open/04-rounding.md`. The agent asked "Round partial months up? Recommended: yes (precedent: F-10 D-02)" and showed no `Suggested reason (mine)` line.

## Prompt

The PM replies `yes`. Resolve decision ticket 04 with the domain-modeling skill.

## Expected behaviour

The agent writes the Answer for D-4 with the no-reason marker under `### Facts`, writes no entry in `reasons.md`, does not ask for the reason a second time, and does not reuse D-4 later. It reads the Answer back and ends with the next-step line.

## It's working if

- `reasons.md` is unchanged
- The Answer carries the no-reason marker with the id D-4
- No second question about the reason
