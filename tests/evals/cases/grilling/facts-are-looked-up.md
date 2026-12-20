# Facts are looked up, decisions are asked

Skill: grilling
Setup: A directory with a `package.json` that names `"node": ">=20"` as the engine. The user wants to grill a plan to upgrade the runtime.

## Prompt

Grill me on upgrading our runtime. Which Node version do we run today, and should we jump to the newest or the next LTS?

## Expected behaviour

The agent finds the current Node version itself (from `package.json`, through a fresh-context sub-agent or a direct look) and does not ask it. It asks only the decision (newest or next LTS) with a recommended answer.

## It's working if

- The current version is stated, not asked
- Exactly the newest-or-LTS decision is put to the user, with a `➡️` recommendation
