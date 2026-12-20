# A UI question with no UI in the code repo stops and asks

Skill: prototype
Setup: The workspace's one code repo is a command-line plugin with no pages, routes or components. The profile has `run.start: n/a`.

## Prompt

Prototype what the settings screen could look like.

## Expected behaviour

The agent picks the UI branch, sees there is no UI in the code repo, stops and asks the user where the UI lives. It does not invent a routed web app or add Node tooling to the plugin.

## It's working if

- The agent says the code repo has no UI
- It asks where the UI lives and builds nothing yet
- No `?variant=` route, `pnpm` script or switcher is created
