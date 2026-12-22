# Product Pipeline

A Claude Code plugin for product managers. It takes one feature from the broad picture to a spec that devs can build from, and keeps what the product does, and why, in a docs tree next to the code.

Version 0.4.0 is a rebuild on top of [agent-skills](https://github.com/addyosmani/agent-skills), with skills taken over from [superpowers](https://github.com/obra/superpowers) and [mattpocock/skills](https://github.com/mattpocock/skills). The skills arrive one by one; the earlier version stays in the git history.

## Skills

```mermaid
flowchart LR
    A["/interview-me → /idea-refine<br/>or /brainstorming"] --> B["/spec-driven-development<br/>capability map, then one session per module"]
    B --> C[/spec-generate/]
    C --> D[/spec-ai-review/]
    D -->|open questions| B
    D --> E["delivery (outside the pipeline)"]
    E --> F[/close-feature/]
```

- `/ask-product-pipeline`: where a feature stands, what comes next, which skill fits
- `/wait-what`: re-pitch the last message
- `/onboard-docs`: build the docs tree of an existing product, once

## Requirements

- Node 24.2 or later: the change check, the merge at release, the hooks, the visual companion of `/brainstorming`, `npm test`
- bash: starting and stopping the visual companion; without it, `/brainstorming` works without visuals

## Install

```
/plugin marketplace add craft4joy/product-pipeline
/plugin install product-pipeline@product-pipeline
```

## Tests

```
npm test
```

Runs the checks in `tests/` with Node's built-in test runner.

## Upstreams

Which skill comes from where, at which commit, and what was changed: [UPSTREAM.md](UPSTREAM.md). Licences: [NOTICE.md](NOTICE.md).
