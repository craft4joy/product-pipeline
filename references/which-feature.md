# Which feature

Applies to every step that works on a feature, and to `ask-product-pipeline`.

## The feature ID

The PM can pass it when starting the step: "F" or "feature" in any case, an optional hyphen, then the digits; or the digits alone. Leading zeros do not matter: `F-4`, `f4`, `feature-04` and `4` are the same feature.

## In this order

1. **A feature ID was passed:** work on that feature, also when this session worked on another one
2. **The step starts a broad step** (`brainstorming`, `interview-me`): open a new feature folder, also when this session worked on another feature. Ideas were named: see "Ideas" first
3. **This session worked on a feature:** take the last one. After a compaction, take the one the summary names
4. **None of these:** ask which feature, and list the open features, one line each as `ask-product-pipeline` does. Never guess, also not when only one is open

## Ideas

The PM can start either way of the broad step from ideas or initiatives of [the idea backlog](idea-backlog.md), for example `interview-me i12 i14` or `interview-me in4`, and take them into an open feature, for example with `spec-driven-development F-17 i12` or by saying "take in4 into this feature". A bare number stays a feature ID. An idea can be `new` or `triaged`, and parked.

1. Look up what can come along: `node <plugin>/scripts/ideas.ts candidates <workspace> i12 in4`
   - One is not in the backlog: say so and ask; open nothing and move nothing
   - `No question: …`: naming it was the PM's yes, do not ask
   - It prints a numbered list, the other ideas of the initiative and similar ones: show it as it is, recommend which ones make a good feature together, ask which ones to take, and wait. The others stay in the backlog
   - "all" means every idea of the initiatives in the list, the parked ones too; the similar ones from outside need their number
2. Open the feature folder when a broad step starts without a feature ID
3. Move the ideas: `node <plugin>/scripts/ideas.ts take <workspace> <feature folder> <ids>`, with the ideas the PM named and the chosen ones, by their IDs, not by their numbers in the list. Naming an idea is the PM's yes to this. In a round of changes after the build do it only after the PM's yes that starts the round
   - The PM named an initiative: add the initiative's ID, as in `take … in4 12 14`. The folder then keeps what it said, as `ideas/IN-<n>.md`

Then go on with the step. In an open feature, what the idea asks for is settled like any other change of the feature. When the idea belongs to a `deferred` entry of the same feature, that entry leaves the out-of-scope list.

The files in the feature folder's `ideas/` are not changed any more. What the feature leaves out of an idea goes into the out-of-scope list.

## When it does not fit

- **Unknown ID, or not an ID:** say so, list the open features and ask. Do not open a feature folder for it
- **Closed feature**, passed or closed earlier in this session, with its folder in `features/closed/`: say that it is released, or closed without a release, and stop. The last line of its `progress.md` tells which
- **No open feature:** say so and name the broad step
- **The feature already has this step's result** (`brainstorming`, `interview-me`, `idea-refine`): say so, and ask before you change it

`ask-product-pipeline` does not ask back: without an ID it answers for all open features or for the situation the PM describes, and for a closed feature it answers with the state "released" or "closed without a release".
