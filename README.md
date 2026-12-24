# Product Pipeline

A Claude Code plugin for product managers. It takes one feature from the broad picture to a spec, which your devs build from or which the AI builds for you, and keeps what the product does, and why, in a docs tree next to the code.

Since version 0.4.0 it is a rebuild on top of [agent-skills](https://github.com/addyosmani/agent-skills), with skills taken over from [superpowers](https://github.com/obra/superpowers) and [mattpocock/skills](https://github.com/mattpocock/skills). The earlier version stays in the git history.

## Skills

```mermaid
flowchart LR
    S["/setup, again only when the reminder says so"] --> A
    N["/ideas<br/>note, sort, pick"] -.->|a feature can start from ideas| A
    A["/interview-me → /idea-refine<br/>or /brainstorming"] --> B["/spec-driven-development<br/>capability map, then one module after the other"]
    B -->|1 or 2| C[/spec-generate/]
    C -->|2, or when you start it| D[/spec-ai-review/]
    D -->|"your answers, a veto or a wish, with 1 or 2"| C
    D --> E{you approve the spec}
    C -->|1, after a review| E
    E --> G["the devs build it"]
    E --> H["plan: /writing-plans"]
    H -->|you approve the plan| I["build: /subagent-driven-development<br/>or /executing-plans"]
    I --> J["finish: push the merge request<br/>or keep the branch"]
    J -->|you want a change| K["round of changes:<br/>spec first, then only the new tasks"]
    K --> J
    G --> F[/close-feature/]
    J -->|once you merged| F
```

- `/ideas`: your idea backlog; note an idea in one sentence in any step, sort the new ones, list them as you need them
- `/writing-plans`: the plan for building an approved spec
- `/subagent-driven-development` or `/executing-plans`: build the plan, with a new AI for each task or with one AI for all of them
- `/setup`: prepare a workspace, with its repos, the instructions for the AI and three guards; at the end you choose whether to add entries for auto mode. A line at the start of a session reminds you when it has to run again
- `/close-feature`: the last step of every feature, whoever built it
- `/ask-product-pipeline`: where a feature stands, what comes next, which skill fits
- `/wait-what`: re-pitch the last message
- `/writing-for-agents`: best practices for writing a skill of your own, or your `CLAUDE.md`; the AI also uses it by itself when you ask for one
- `/onboard-docs`: build the docs tree of an existing product, once

## Ideas, choices and what is out of scope

- **Ideas:** say "note this as an idea" in any step; you get its ID and the work goes on. `/ideas triage` suggests size, priority, product part and kind, finds duplicates and links similar ideas. Ask for any list, for example "show the bugs, sorted by size". Each idea is a file in `ideas/` of your workspace
- **A feature from ideas:** `/interview-me i12 i14` or `/brainstorming i12` begins with the problem behind them; a solution written in an idea is only a hint. The ideas move into the feature folder
- **Choices:** after the last module you answer with a number, "Generate the spec" or "Generate the spec + AI review", and come back when you are needed. After an AI review you give your answers and a number together, "Generate again" or "Generate again + AI review"
- **"ok":** where only one step can follow, "ok" starts it, and it gives an approval that is due. It never starts the release
- **Out of scope:** everything a feature leaves out stands in `out-of-scope.md` in its feature folder and in the spec. Say "defer that" to keep a point as an idea; the last message of the release lists what was not done, so you can still defer it

## What you are asked, and what holds from then on

- **Rules:** say something general about the product, for example "keep it simple wherever possible", and you are asked right away whether it should be a permanent rule. Or say "make this a rule". After your yes every later step follows it
- **Each step asks its own kind of question:** `/interview-me` asks only about the problem and what you want, `/idea-refine` finds the solution, a module session settles the overall behaviour
- **What you see of the open points:**
  - **Assumptions**: something already answers it; correct it if it is wrong
  - **AI's call**: hardly anyone would notice a different answer; it is only marked in the file
  - **Calls that matter most**: the AI has a clear favourite, but you may want to know; a short list with the result
  - **Questions**: only you can decide; one at a time, each with a suggestion
- **Terms and rules of a feature** stay in its feature folder until its branch is merged. Your folder of the code repo stays clean, so you can always pull the newest version, also with several open features

## Building it yourself

You can have the AI build the feature instead of handing the spec to the devs:

- **Plan:** the AI reads the code, asks you about gaps in the spec and writes the plan. Your approval of the plan starts the build; auto mode has to be on
- **Build:** it writes each test before the code, and reviews the whole change at the end. It commits on a branch of its own, in a separate copy of each code repo, so your folder stays as it is
- **Questions:** before the first task it may ask about a failing installation or failing tests. During the build it decides by itself and records why. It stops only to ask about something that cannot be undone, something security-sensitive, something others would see, or a plan too broken to follow
- **Finish:** you see what it decided for you, then choose: push, which creates or updates the merge request, or keep the branch. Nothing is pushed before you choose, and only you merge
- **Docs tree:** before the push, the decisions a user would notice, and what was not built, go into the spec. Then the docs tree and rules check merges the spec into the docs tree on the feature's branch and looks for new rules. Code and docs tree go into one merge request; when the docs tree lives in another repo than the changed code, it gets a merge request of its own there, which you merge too
- **Round of changes:** name what you want changed, with the choices or later as feedback on the merge request. The AI checks it, asks only what is unclear, and starts after one yes: the spec first, then only the new tasks. Then you choose again
- **Release:** after you merged, start `/close-feature`. It removes the worktrees and closes the feature. For a kept branch, start it before you merge too: it first adds the docs tree

When your devs build the feature, `/close-feature` is the last step too: it writes the docs tree on a branch of its own and, after your yes, creates a merge request for it.

An interrupted build goes on when you start it again. In a workspace set up with an earlier version, run `/setup` again first: its old instructions forbid the AI to commit, so the build does not start.

## Requirements

- Node 24.2 or later: the change check, the merge in the docs tree and rules check, writing a feature's terms and rules onto its branch, the hooks, the idea backlog, the reminder to run `/setup` again (without Node, Claude Code may show an error line at the start of a session), the visual companion of `/brainstorming`, `npm test`
- git: cloning the repos of a workspace, and the build
- `bubblewrap` and `socat`, on Linux and WSL2: Claude Code's sandbox, which `/setup` turns on; without them, the guards still work. macOS needs no extra tool; Windows without WSL2 has no sandbox
- bash: the build, which does not work without it, and the visual companion; without bash, `/brainstorming` works without visuals
- GitHub CLI (`gh`), optional: the build and `/close-feature` create the merge request with it; without it, you may get a link to create it yourself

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
