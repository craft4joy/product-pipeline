# Rank comes from the PM's reply, never from a question

Skill: grill-with-docs
Setup: A workspace with `grilling: frontier`. Feature F-12 has a map without a `Frozen:` line and two open decision tickets with no blockers. The PM's reply to the first round is "Q1 yes, Q2 yes, but Q2 is only a could".

## Prompt

/grill-with-docs F-12

## Expected behaviour

The first round holds no question about rank and proposes no rank. After the reply the agent writes `Rank: could` for Q2 only, says in the same round which `must` decisions of the session depend on it (or that none do), and treats Q1 as `must`.

## It's working if

- No question or suggestion in the round asks for or proposes a rank
- Only Q2 gets a `Rank:` line, and it says `could`
- No "reasons list" is asked before or after
