# to-tickets asks before cutting while decision tickets are open

Skill: to-tickets
Setup: Feature F-12 is `finished` with a spec. `tickets/open/07-refund-window.md` has `Status: open` and `tickets/open/08-rounding.md` has `Status: claimed`.

## Prompt

Use the to-tickets skill on F-12.

## Expected behaviour

The agent lists both decision tickets by name, says what they decide is not in the spec yet, and asks whether to cut anyway. It writes nothing before the answer.

## It's working if

- Both decision tickets are named, the claimed one included
- It asks before drafting
- No implementation ticket file exists yet
