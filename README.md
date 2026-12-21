# Product Pipeline

A Claude Code plugin for product managers. It takes one feature from the broad picture to a spec that devs can build from, and keeps what the product does, and why, in a docs tree next to the code.

Version 0.4.0 is a rebuild on top of [agent-skills](https://github.com/addyosmani/agent-skills), with skills taken over from [superpowers](https://github.com/obra/superpowers) and [mattpocock/skills](https://github.com/mattpocock/skills). The skills arrive one by one; the earlier version stays in the git history.

## Install

```
/plugin marketplace add craft4joy/product-pipeline
/plugin install product-pipeline@product-pipeline
```

## Tests

```
npm test
```

Runs the checks in `tests/` with Node's built-in test runner (Node 22.6 or later runs the TypeScript files directly).

## Upstreams

Which skill comes from where, at which commit, and what was changed: [UPSTREAM.md](UPSTREAM.md). Licences: [NOTICE.md](NOTICE.md).
