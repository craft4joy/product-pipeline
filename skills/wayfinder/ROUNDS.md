# Rounds

A round: decision tickets opened together, of one round kind, stamped with the state the feature was in. Kinds and their keys come from the profile ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Round kinds"); this file names none.

```mermaid
flowchart TD
    A["PM brings items"] --> F{"Frozen?"}
    F -->|yes| X["refuse, offer a linked idea"]
    F -->|no| K{"kind opens in<br/>the current state?"}
    K -->|no| L["list the kinds that do, stop"]
    K -->|yes| R["row in Rounds, state stamp"]
    R --> G{"kind has a gate?"}
    G -->|item fails| O["out-of-scope.md"]
    G -->|passes, or no gate| T["decision ticket, or fog"]
    T --> N["research agents fired<br/>nudge /grill-with-docs"]
```

## Open a round

1. **Frozen check.** A `Frozen:` line on the map → [STATE.md](STATE.md), "A frozen feature".
2. **Pick the kind.**
   - The PM names it, or pick from the profile's `round-kinds`
   - Candidates: every kind whose `opens-in` holds the map's `State:`
     - A list: the state is in it
     - `downstream` in the list: any state of the profile's `downstream`
     - `any`: every state
   - One candidate → take it; several → ask, recommending the one whose `changelog` and `records` keys fit the request
   - The named kind does not open in this state → say so, list the candidates, stop
   - A kind without `opens-in` is not opened by hand; only its `fed-by` sources file into it
3. **Resume before opening.** An open round of that kind exists → add to it. Otherwise:
   - Id `{kind}-{n}`, `n` counting up per kind in this feature
   - New row in the map's Rounds table: kind, state stamp (the `State:` of this moment), date, `open`
4. **Requester.** The kind has `records: requester` → ask once who asked; write `Requested by:` on every decision ticket of the round.
5. **Gate.** The kind has a `gate` → put its question to the PM for each item, with a recommended answer.
   - Passes → continue; note `Gate: passed` in the decision ticket's Context
   - Fails → no decision ticket; entry in `out-of-scope.md` (SKILL.md, "Out of scope"), kind per the profile's `deferred-outcome`, or not done when the PM says it should never happen
   - Not decidable yet → decision ticket without the note; `grill-with-docs` puts the gate first
6. **File the items.**
   - Run the context lookup per item ([../domain-modeling/CONTEXT-LOOKUP.md](../domain-modeling/CONTEXT-LOOKUP.md)); answered on record → show the answer with its source, no decision ticket
   - Fog-or-decision-ticket test (SKILL.md, "Fog of war")
   - One file per question, per [TICKET-FORMAT.md](TICKET-FORMAT.md): `Type:`, `Origin:`, `Round:` with the round's state stamp, `Driver:`, `Status: open`
   - Wire `Blocked by:` in a second pass
7. **Hand off.**
   - Fire a background sub-agent per `research` decision ticket, in parallel
   - Nudge `/grill-with-docs <ID> <round id>`

## Rules

- The state stamp is the round's: a decision ticket added later carries the stamp of the round, in the profile's own state names
- A round is resolved as [MAP-FORMAT.md](MAP-FORMAT.md) says; whoever resolves its last decision ticket sets the row to `resolved`
- A resolved round is never reopened; a later change is a new round
- Opening a round never changes `State:`
- The changelog is not written here; `to-spec` writes it per [../pipeline-rules/CHANGELOG-RULES.md](../pipeline-rules/CHANGELOG-RULES.md)
- A skill that files decision tickets on its own (a `fed-by` source, or another intake) follows steps 1 to 4 and step 6 itself
