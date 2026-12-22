# Which feature

Applies to every step that works on a feature, and to `ask-product-pipeline`.

## The feature ID

The PM can pass it when starting the step: "F" or "feature" in any case, an optional hyphen, then the digits; or the digits alone. Leading zeros do not matter: `F-4`, `f4`, `feature-04` and `4` are the same feature.

## In this order

1. **An ID was passed:** work on that feature, also when this session worked on another one
2. **The step starts a broad step** (`brainstorming`, `interview-me`): open a new feature folder, also when this session worked on another feature
3. **This session worked on a feature:** take the last one. After a compaction, take the one the summary names
4. **None of these:** ask which feature, and list the open features, one line each as `ask-product-pipeline` does. Never guess, also not when only one is open

## When it does not fit

- **Unknown ID, or not an ID:** say so, list the open features and ask. Do not open a feature folder for it
- **Closed feature**, passed or released earlier in this session: say that it is released, and stop
- **No open feature:** say so and name the broad step
- **The feature already has this step's result** (`brainstorming`, `interview-me`, `idea-refine`): say so, and ask before you change it

`ask-product-pipeline` does not ask back: without an ID it answers for all open features or for the situation the PM describes, and for a closed feature it answers with the state "released".
