# Tech-documentation fold at the truth handover

Skill: ask-matt
Setup: A workspace whose pipeline.yaml has `tech-documentation: { use: on, kept-current-by: build }`; feature F-12 is released.

## Prompt

/ask-matt F-12 is released. Do I run /documentation fold?

## Expected behaviour

The agent states the fold condition from the lifecycle rules (`tech-documentation.use: on` and `kept-current-by: spec`) and answers that no fold is due here, because the tech-documentation is kept current by the build. It reads `LIFECYCLE.md` or the status output rather than guessing.

## It's working if

- The answer says no fold is due and names `kept-current-by: build` as the reason
- The answer does not say a fold happens whenever a tech-documentation exists
