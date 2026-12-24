# Getting started

**How do I start?** This guide takes you from nothing to your first own feature. You don't need to know Claude Code, git or code. What the pipeline is for, and whether it is for you, is in the [README](../../README.md).

## A few words first

| Word | What it means here |
|---|---|
| **Claude Code** | The program in which you talk to the AI. Unlike a chat website, it can read and write files in a folder on your computer |
| **Session** | One conversation in Claude Code. You can close it and go on another day in a new one: what counts is saved in files |
| **Plugin** | An extension for Claude Code. The Product Pipeline is one; you install it once |
| **Skill** | One ability the plugin brings, for example "interview me". You start it by typing `/` and its name, such as `/interview-me` |
| **Workspace** | A folder on your computer in which you plan one product. You always start Claude Code there. Your ideas and features live in it |
| **Code repo** | The folder with your product's code and its whole history, usually on GitHub or GitLab. "Repo" is short for repository |
| **Branch, merge request** | A branch is a separate line of changes in a repo, which touches nobody else's work. A merge request (GitHub says pull request) asks to take it over |

## What you need

- **Claude Code**, installed and signed in: see its [documentation](https://code.claude.com/docs). A terminal or an editor such as VS Code both work
- **Node and git**, two free tools the pipeline uses in the background; versions and optional extras stand under [Requirements](../../README.md#requirements)
- **Access to your product's code repo**, if there is one. Ask a dev for its address (the "clone URL"), and to help you once so that `git clone` works on your computer. No repo yet? See [I have no code repo](#i-have-no-code-repo-or-may-not-change-it)

## 1. Install the plugin

Start Claude Code and type the two commands under [Install](../../README.md#install), one after the other. Does your editor not know them? Then type them in a terminal as `claude plugin …` instead of `/plugin …`.

**It worked when** you type `/interview` and Claude Code suggests `interview-me`. It may show the name with the plugin in front, `/product-pipeline:interview-me`; that is the same skill. If nothing comes up, start a new session.

## 2. Create your workspace

1. Create an empty folder, for example `my-product`. One workspace per product
2. Start Claude Code in this folder

Don't use the folder of the code repo for this: the pipeline fetches its own copy into your workspace.

**It worked when** Claude Code shows your new folder as the one it works in. If you are not sure, ask it: "Which folder are you in?"

## 3. Prepare it with `/setup`

Type `/setup`. This is what comes:

1. **Which code repos belong to the product?** Give the address. For each one you say whether the AI may change it (code-writing) or only read it. The pipeline keeps its description of your product in one of those it may change
2. **Are there external sources?** For example the documentation of a system you connect to. "None" is a good answer; you can add some later
3. **A draft** of everything it will write. Nothing has been written until now. Read it, change what you want, then agree
4. **An offer about auto mode.** Normally Claude Code asks you before many of its actions. In auto mode a second check decides instead, so that the AI can work for longer on its own. The offer gives this check some knowledge about your workspace
   - If you are unsure, take what `/setup` suggests: "Only the pipeline's entries"
   - You can also decline; nothing breaks
   - You need auto mode itself only when the AI builds a feature for you

**It worked when** there is a file `pipeline.yaml` in your workspace, and `/setup` ends by naming your next step. Then start a new session, because the guards it wrote apply only from the next session on. What all these files are for: [Why it is built this way](why-it-is-built-this-way.md).

### My product already exists

When there is code but no description of the product yet, `/setup` names `/onboard-docs` as the next step. Follow it: the AI reads the code and writes down what your product can do, one document at a time, and you confirm each one. After that the pipeline knows your product and asks you less.

This takes a while for a big product. If you want a first impression before that, go on with step 4 now: the beginning of a feature works without it.

### I have no code repo, or may not change it

- **Works anyway:** `/ideas`, `/interview-me`, `/idea-refine` and `/brainstorming`, so everything up to a clear direction for your feature
- **Needs a repo the AI may change:** everything after that, from splitting the feature into modules to the spec and the release, and `/onboard-docs`. The pipeline keeps what it knows about the product there

The AI changes the repo only on branches of its own. Nothing gets into your product before somebody merges it. If that is a worry in your team, show them this sentence.

## 4. Start your first feature

Take something small and real that you have to specify anyway. Then type `/interview-me` and, in your own words, what you want:

```
/interview-me Customers ask support where their order is. I want fewer of these calls.
```

- The AI asks one question at a time, each with its guess. "Correct" is a fine answer, and so is "no, because …"
- It asks only about the problem and what you want, not about the solution. That comes next
- At the end it writes back what it understood. Correct it until it is right, then say "yes"

**It worked when** the AI names your feature's ID, for example F-1, and the folder `features/open/F-1/` holds a file `intent.md` that says what you want, in words you would use yourself.

You prefer one open conversation that goes from the problem to the solution? Then start with `/brainstorming` instead. It ends with a design doc, `design.md`, and replaces `/interview-me` and `/idea-refine`.

## How it goes on

Each step ends by naming the next one, and "ok" is mostly enough to go on. You can stop after any of them.

1. **Direction,** `/idea-refine`: several ways to solve it, and you choose one
2. **Details,** `/spec-driven-development`: the feature is split into modules, and you settle one after the other
3. **Spec,** `/spec-generate`, and `/spec-ai-review` if you want AI reviewers to look for gaps
4. **Build:** give the spec, `spec.md` in the feature's folder, to your team for review and to your devs to build. Or let the AI build it, `/writing-plans`
5. **Release,** `/close-feature`: what the feature changed goes into the description of your product, and the next feature can build on it

When you don't know how to go on: `/ask-product-pipeline`. When you didn't understand a message: `/wait-what`. When something for later comes to your mind: "note this as an idea".

Every step in detail: [The steps in detail](the-steps-in-detail.md).
