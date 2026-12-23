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

The PM can start either way of the broad step from ideas of [the idea backlog](idea-backlog.md), for example `interview-me i12 i14`, and take an idea into an open feature, for example with `spec-driven-development F-17 i12` or by saying "take i12 into this feature". A bare number stays a feature ID. An idea can be `new` or `triaged`.

1. Look up the ideas and what they link to: `node <plugin>/scripts/ideas.ts list <workspace> --similar-to 12,14`
   - One is not in the backlog: say so and ask; open nothing and move nothing
   - It lists ideas: show them with ID and title, ask which ones to take along, and wait. The others stay in the backlog
   - It prints `No idea matches.`: no question
2. Open the feature folder when a broad step starts without a feature ID
3. Move the ideas: `node <plugin>/scripts/ideas.ts take <workspace> <feature folder> <ids>`. Naming an idea is the PM's yes to this. In a round of changes after the build do it only after the PM's yes that starts the round

Then go on with the step. In an open feature, what the idea asks for is settled like any other change of the feature. When the idea belongs to a `deferred` entry of the same feature, that entry leaves the out-of-scope list.

The files in the feature folder's `ideas/` are not changed any more. What the feature leaves out of an idea goes into the out-of-scope list.

## When it does not fit

- **Unknown ID, or not an ID:** say so, list the open features and ask. Do not open a feature folder for it
- **Closed feature**, passed or released earlier in this session: say that it is released, and stop
- **No open feature:** say so and name the broad step
- **The feature already has this step's result** (`brainstorming`, `interview-me`, `idea-refine`): say so, and ask before you change it

`ask-product-pipeline` does not ask back: without an ID it answers for all open features or for the situation the PM describes, and for a closed feature it answers with the state "released".
