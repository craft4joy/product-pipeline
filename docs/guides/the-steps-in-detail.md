# The steps in detail

**What happens in detail?** This guide is for looking things up while you work with the pipeline: every step, what you are asked, and how a build runs. You don't have to read it before you start.

The pipeline's own terms, such as module or docs tree, are defined in the [glossary](../GLOSSARY.md). Words of Claude Code and git, such as branch or merge request, are explained in [Getting started](getting-started.md#a-few-words-first).

## The whole way

```mermaid
flowchart LR
    S["/setup, again only to change something or when a line at the start says so"] --> A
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

"1" and "2" are the numbers you answer with, see [Choices](#choices).

## The skills you start

Lost? `/ask-product-pipeline` says where you are and which one fits.

| Skill | What it does |
|---|---|
| `/setup` | Prepares a workspace: its repos, the instructions for the AI and the protections you choose. At the end you choose whether to add entries for auto mode. Afterwards the workspace updates itself, and one line at the start of a session says what changed. Run it again to change something, for example `/setup turn off secrets`, or when that line says that something waits for your decision |
| `/onboard-docs` | Builds the docs tree of an existing product from its code, once |
| `/ideas` | Your idea backlog: note an idea in one sentence in any step, sort the new ones, list them as you need them |
| `/interview-me` | Finds out what you really want: one question at a time, each with a guess. Its result is the intent |
| `/idea-refine` | Turns the intent into a direction: several ways, their weak points, your choice. Its result is the one-pager |
| `/brainstorming` | The other way into a feature, instead of the two above: one conversation up to a design doc |
| `/spec-driven-development` | Splits the feature into modules (the capability map), then settles one module after the other with you |
| `/spec-generate` | Writes the spec from everything you decided |
| `/spec-ai-review` | Three AI reviewers read the spec: as the one who has to build it, as a tester and as a user |
| `/writing-plans` | Writes the plan for building an approved spec |
| `/subagent-driven-development` | Builds the plan with a new AI for each task |
| `/executing-plans` | Builds the plan with one AI for all tasks |
| `/close-feature` | The last step of every feature, whoever built it |
| `/ask-product-pipeline` | Says where a feature stands, what comes next, which skill fits |
| `/wait-what` | Explains the last message again, more simply |
| `/writing-for-agents` | Best practices for writing a skill of your own, or your `CLAUDE.md`. The AI also uses it by itself when you ask for one |

## Ideas

- Say "note this as an idea" in any step; you get its ID and the work goes on
- `/ideas triage` suggests size, priority, product part and kind, finds duplicates and links similar ideas
- Ask for any list, for example "show the bugs, sorted by size"
- Each idea is a file in `ideas/` of your workspace
- **A feature from ideas:** `/interview-me i12 i14` or `/brainstorming i12` begins with the problem behind them; a solution written in an idea is only a hint. The ideas move into the feature folder

## Choices

- **After the last module** you answer with a number, and come back when you are needed:
  1. Generate the spec
  2. Generate the spec + AI review
- **After an AI review** you give your answers and a number together:
  1. Generate again
  2. Generate again + AI review
- **"ok":** where only one step can follow, "ok" starts it, and it gives an approval that is due. It never starts the release

## What is out of scope

- Everything a feature leaves out stands in `out-of-scope.md` in its feature folder and in the spec
- Say "defer that" to keep a point as an idea
- The last message of the release lists what was not done, so you can still defer it

## What you are asked

Each step asks its own kind of question: `/interview-me` asks only about the problem and what you want, `/idea-refine` finds the solution, a module session settles the overall behaviour.

What you see of the open points:

- **Assumptions**: something already answers it; correct it if it is wrong
- **AI's call**: hardly anyone would notice a different answer; it is only marked in the file
- **Calls that matter most**: the AI has a clear favourite, but you may want to know; a short list with the result
- **Questions**: only you can decide; one at a time, each with a suggestion

## Rules and terms

- Say something general about the product, for example "keep it simple wherever possible", and you are asked right away whether it should be a permanent rule. Or say "make this a rule". After your yes every later step follows it
- **Terms and rules of a feature** stay in its feature folder until its branch is merged. Your folder of the code repo stays clean, so you can always pull the newest version, also with several open features

## Building it yourself

You can have the AI build the feature instead of handing the spec to the devs. This is called a solo build.

- **Plan:** the AI reads the code, asks you about gaps in the spec and writes the plan. Your approval of the plan starts the build; auto mode has to be on
- **Build:** it writes each test before the code, and reviews the whole change at the end. It commits on a branch of its own, in a separate copy of each code repo (a git worktree), so your folder stays as it is
- **Questions:** before the first task it may ask about a failing installation or failing tests. During the build it decides by itself and records why. It stops only to ask about something that cannot be undone, something security-sensitive, something others would see, or a plan too broken to follow
- **Finish:** you see what it decided for you, then choose: push, which creates or updates the merge request, or keep the branch. Nothing is pushed before you choose, and only you merge
- **Docs tree:** before the push, the decisions a user would notice, and what was not built, go into the spec. Then the docs tree and rules check merges the spec into the docs tree on the feature's branch and looks for new rules. Code and docs tree go into one merge request; when the docs tree lives in another repo than the changed code, it gets a merge request of its own there, which you merge too
- **Round of changes:** name what you want changed, with the choices or later as feedback on the merge request. The AI checks it, asks only what is unclear, and starts after one yes: the spec first, then only the new tasks. Then you choose again
- **Interrupted:** a build goes on when you start it again
- **Old workspace:** when a line at the start of a session says that the workspace was set up with an earlier version, run `/setup` once first. Its old instructions can forbid the AI to commit, and then the build does not start

## The release

`/close-feature` is the last step, whoever built the feature.

- **The AI built it:** start it after you merged. It removes the worktrees and closes the feature. For a kept branch, start it before you merge too: it first adds the docs tree
- **Your devs built it:** it writes the docs tree on a branch of its own and, after your yes, creates a merge request for it
