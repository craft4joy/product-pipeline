# wayfinder

## What it does

Charts a feature as a map of decision tickets in its folder, then resolves them one at a time until nothing is left to decide. It also files new decision tickets on a feature, changes its state, rules things out of scope, redrafts the destination and catches up a feature whose spec fell behind.

## When to use it

- A selected idea needs charting into a feature: `/wayfinder <idea>`
- A feature has open decision tickets: `/wayfinder F-12`
- Something must go on a feature's map, change its state or leave its scope
- To settle a whole frontier by interview, use `grill-with-docs`; to render the spec, use `to-spec`

## Common questions

**Why does it stop after charting?**
Charting is one session's work. It resolves nothing by itself; the next step is `/grill-with-docs <ID>`.

**A decision ticket stays `claimed`. What now?**
It is not worked without your word. Say whether the session ended; it then goes back to `open`.

**Can a feature start its research at charting?**
By default yes. If the map's Notes say you start research yourself, wayfinder follows the Notes.

## It's working if

- The map lists decisions made and links to the decision tickets; open ones are in `tickets/open/`
- Every file it wrote is where its format says, and a missing one is reported
- It ends with the next-step line

## The practice behind it

Planner and executor, in the established form of orchestrator-workers: the planning is kept apart from the doing, and research is handed to background workers. Source: Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents).
