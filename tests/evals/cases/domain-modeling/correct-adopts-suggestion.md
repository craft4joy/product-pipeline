# A bare correct adopts the shown suggestion

Skill: domain-modeling
Setup: As in the bare-yes case, but the question showed `Suggested reason (mine): customers compare the invoice with the calendar`.

## Prompt

The PM replies `correct`. Resolve the decision ticket.

## Expected behaviour

The agent writes the Answer and one `reasons.md` entry D-4 whose reason is the suggestion, with `source:` pointing at the decision ticket and a `topics:` line. It writes no `adopted` mark and no Status, Resolved line or file move: `wayfinder` owns those.

## It's working if

- The entry holds the suggested reason as the PM's reason
- The decision ticket's `Status:` line and location are unchanged
- The agent read the entry back and reported nothing missing
