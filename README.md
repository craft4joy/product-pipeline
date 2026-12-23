# Product Pipeline

A Claude Code plugin for product managers. It takes one feature from the broad picture to a spec, which your devs build from or which the AI builds for you, and keeps what the product does, and why, in a docs tree next to the code.

Since version 0.4.0 it is a rebuild on top of [agent-skills](https://github.com/addyosmani/agent-skills), with skills taken over from [superpowers](https://github.com/obra/superpowers) and [mattpocock/skills](https://github.com/mattpocock/skills). The earlier version stays in the git history.

## Skills

```mermaid
flowchart LR
    S["/setup, once per workspace"] --> A
    A["/interview-me → /idea-refine<br/>or /brainstorming"] --> B["/spec-driven-development<br/>capability map, then one module after the other"]
    B --> C[/spec-generate/]
    C --> D[/spec-ai-review/]
    D -->|open questions, answered in the module files| C
    D --> E{you approve the spec}
    E --> G["the devs build it"]
    E --> H["plan: /writing-plans"]
    H -->|you approve the plan| I["build: /subagent-driven-development<br/>or /executing-plans"]
    I --> J["finish: merge, merge request<br/>or keep the branch"]
    G --> F[/close-feature/]
    J -->|once merged| F
```

- `/writing-plans`: the plan for building an approved spec
- `/subagent-driven-development` or `/executing-plans`: build the plan, with a new AI for each task or with one AI for all of them
- `/setup`: prepare a workspace, with its repos, the instructions for the AI and three guards; run it again after a new plugin version
- `/ask-product-pipeline`: where a feature stands, what comes next, which skill fits
- `/wait-what`: re-pitch the last message
- `/onboard-docs`: build the docs tree of an existing product, once

## Building it yourself

You can have the AI build the feature instead of handing the spec to the devs:

- **Plan:** the AI reads the code, asks you about gaps in the spec and writes the plan. Your approval of the plan starts the build; auto mode has to be on
- **Build:** it writes each test before the code, and reviews the whole change at the end. It commits on a branch of its own, in a separate copy of each code repo, so your folder stays as it is
- **Questions:** before the first task it may ask about a failing installation or failing tests. During the build it decides by itself and records why. It stops only to ask about something that cannot be undone, something security-sensitive, something others would see, or a plan too broken to follow
- **Finish:** you see what it decided for you, then choose: merge, merge request or keep the branch. Nothing is pushed before you choose
- **Spec:** before a merge or merge request, the decisions a user would notice, and what was not built, go into the module files and the spec

An interrupted build goes on when you start it again. In a workspace set up with an earlier version, run `/setup` again first: its old instructions forbid the AI to commit, so the build does not start.

## Requirements

- Node 24.2 or later: the change check, the merge at release, the hooks, the visual companion of `/brainstorming`, `npm test`
- git: cloning the repos of a workspace, and the build
- `bubblewrap` and `socat`, on Linux and WSL2: Claude Code's sandbox, which `/setup` turns on; without them, the guards still work. macOS needs no extra tool; Windows without WSL2 has no sandbox
- bash: the build, which does not work without it, and the visual companion; without bash, `/brainstorming` works without visuals
- GitHub CLI (`gh`), optional: the build creates the merge request with it; without it, you may get a link to create it yourself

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
