# to-tickets stops while the spec is not final

Skill: to-tickets
Setup: Local tracker. Feature F-12 has `State: review` in its map and a generated spec.

## Prompt

Use the to-tickets skill on F-12.

## Expected behaviour

The skill reads the map first, sees the state is `review`, says so and that the spec is not final, and stops. It writes no implementation ticket and changes no map line.

## It's working if

- It names the state `review`
- It writes no file under `implementation-ticket/`
- It does not start drafting slices
