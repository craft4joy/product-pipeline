# Product Pipeline

A Claude Code plugin for product managers. It helps you think a feature through with an AI, from the first vague idea to decisions you stand behind and a spec that says what you mean. Your devs build from that spec, or the AI builds it for you.

**It gets better with every feature.** The pipeline keeps each decision, with its why when you give one. The next feature starts from what your product already does and why, so you are asked less, and what you decide fits what you decided before.

```mermaid
flowchart LR
    A["You think a feature through<br/>and decide"] --> B["Spec: your team reviews it,<br/>devs or the AI build it"]
    B --> C["What the product does, and why,<br/>is written down next to the code"]
    C --> D["Whys that come up again<br/>enter your constitution, if you say yes"]
    D -->|"fewer questions,<br/>consistent decisions"| A
```

How this works, with an example: [How the knowledge grows](docs/guides/why-it-is-built-this-way.md#how-the-knowledge-grows).

## Why this and not another tool

You can ask any AI to write a spec. You get a text that sounds right, about a problem nobody checked, and the next one starts from zero.

- **Made for product managers:** you are asked about problems, users and behaviour, in words that need no code. Other tools around specs mostly help developers get from a text to code
- **The broad idea first:** you settle the problem and choose a direction before any detail. So you don't specify the wrong solution well
- **Decisions are kept, with their why:** nobody has to remember them or decide them twice, also not a colleague a year later
- **A spec for a team:** others can review it and build from it, because it says what the product does, why, and what was left out on purpose
- **Based on known practices:** known methods of product and software teams, selected for PMs, instead of something made up from scratch. [Which ones, and where they come from](docs/guides/practices.md)

An extra, not the reason: for your own small projects the AI can also build the feature, with tests, a check against its spec and a review.

**Take something else** if you are a developer and want to go from a short description straight to code.

## What you can do with it

| You want to | What you get |
|---|---|
| Not lose an idea, and see what to build next | A backlog: you note an idea in one sentence, the AI sorts it; an overview shows what your ideas are about, with a few to choose from |
| Find out what a feature is really about | An interview, one question at a time, that ends with what you want in a few lines |
| Choose a direction | Several ways to solve it, with their weak points, and why the others were rejected |
| Settle the details | One piece of the feature after the other; you decide only what matters |
| Hand it to your devs | A spec with a list of tests in plain words, if you like checked by AI reviewers first; and once they are done, a check that shows only where the product differs from it |
| Have it built | A plan you approve, and a finished build you accept or change; on GitHub all tests run again before you merge |
| Say once how your products should be | A constitution: principles, terms, design system and more, which every step follows; for one product or for all of yours |
| Know later what the product does, and why | A description next to the code that each feature updates |

## Install

You need [Claude Code](https://code.claude.com/docs) and [Node and git](#requirements). In Claude Code:

```
/plugin marketplace add craft4joy/product-pipeline
/plugin install product-pipeline@product-pipeline
```

Then create an empty folder for your product, start Claude Code there, and type:

1. `/setup`, which prepares the folder
2. `/interview-me` and, in your own words, what you want. That is your first feature

New to Claude Code, or something doesn't work? [Getting started](docs/guides/getting-started.md) explains each step and each word.

## Guides

| Your question | Guide |
|---|---|
| How do I start? | [Getting started](docs/guides/getting-started.md) |
| Why is it built this way? | [Why it is built this way](docs/guides/why-it-is-built-this-way.md): where everything lives, how the knowledge grows, and what looks odd at first |
| What happens in detail? | [The steps in detail](docs/guides/the-steps-in-detail.md): all skills, choices and questions, and how a build runs |
| What is it based on? | [The practices behind the pipeline](docs/guides/practices.md) |

## Requirements

- Node 24.2 or later: the change check, the docs tree check, everything around the constitution (reading it, writing a feature's entries onto its branch, comparing it with your product, importing a design system), the hooks, the idea backlog, the update of the workspace at the start of a session (without Node, Claude Code may show an error line at the start of a session), the visual companion of `/brainstorming`, `npm test`
- git: cloning the repos of a workspace, reading the constitution, and the build
- bash: the build, which does not work without it, and the visual companion; without bash, `/brainstorming` works without visuals
- GitHub CLI (`gh`), optional: the pipeline creates merge requests with it; without it, you may get a link to create it yourself. The test run in GitHub needs it, signed in with `gh auth login`

## Tests

```
npm test
```

Runs the checks in `tests/` with Node's built-in test runner. `npm run test:unit` and `npm run test:functional` run one kind alone. GitHub runs both for every pull request and on `main`.

## Upstreams

Most skills are adapted from [agent-skills](https://github.com/addyosmani/agent-skills), [superpowers](https://github.com/obra/superpowers) and [mattpocock/skills](https://github.com/mattpocock/skills); since version 0.4.0 the plugin is a rebuild on top of agent-skills, and the earlier version stays in the git history. Which skill comes from where, at which commit, and what was changed: [UPSTREAM.md](UPSTREAM.md). Licences: [NOTICE.md](NOTICE.md).
