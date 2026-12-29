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
| **Constitution** | What you settled for your product beyond a single feature: principles, terms, how it looks, how it is made. The pipeline writes it down as you confirm it, and every step follows it |
| **Auto mode** | A way to run Claude Code in which a second check, instead of you, decides about most of the AI's actions. The AI can then work for longer on its own |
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
2. Start Claude Code in this folder:
   - In a terminal: type `cd ` and the path of the folder, for example `cd ~/my-product`, press Enter, then type `claude`
   - In VS Code: choose File > Open Folder, pick the folder, then open Claude Code

Don't use the folder of the code repo for this: the pipeline fetches its own copy into your workspace.

**It worked when** Claude Code shows your new folder as the one it works in. If you are not sure, ask it: "Which folder are you in?" If it is the wrong one, close Claude Code and do point 2 again.

## 3. Prepare it with `/setup`

Type `/setup`. This is what comes:

1. **Which code repos belong to the product?** Give the address. For each one you say whether the AI may change it (code-writing) or only read it. The pipeline keeps its description of your product in one of those it may change. No repo yet? Say so: `/setup` finishes without one, and you run it again when you have one. A repo that has to lie in a folder outside the workspace can stay there: name the folder, and the AI may use exactly this one
2. **Are there external sources?** For example the documentation of a system you connect to. "None" is a good answer; you can add some later
3. **Is there a global constitution?** It holds what is the same for several of your products, in a repo of its own, so that you say it only once. With one product, "none" is a good answer; you can connect one later. You want one? Name an existing one or let `/setup` make a new, empty one. It suggests a folder next to your workspace, because all your products read it from there. If your product has a constitution already, `/setup` offers after the last step to move up what holds for all of them
4. **Which protections do you want?** They keep the AI from accidents. `/setup` says about each what it does and what can happen without it:
   - **Files outside the workspace:** the AI's file tools stay in this folder and the folders you add; commands the AI runs in the shell are not covered
   - **Git history:** commands that destroy work in a repo are blocked
   - **Secrets:** files with passwords and keys are off limits
   - If you are unsure, take "The recommended set", which is all three. Or choose one by one, also none
5. **A short overview** of what it will do, in plain words. Is your code on GitHub? Then it also offers two things for each repo:
   - **The test run:** GitHub runs all tests before each merge, so you notice when a change breaks something that worked. It comes as a merge request, which you merge
   - **The lock,** on public repos: GitHub refuses a merge while a test fails, except one that only measures speed. For private repos GitHub asks for a paid plan, so there is none

   Nothing has been written until now. Change what you want, or say "show me the files" for the full text, then agree
6. **An offer about auto mode.** The offer gives auto mode's check some knowledge about your workspace
   - If you are unsure, take what `/setup` suggests: "Only the pipeline's entries"
   - You can also decline; nothing breaks
   - `/setup` doesn't save this itself: it asks what it needs to know and gives you a line to paste. What you save lies in your personal settings, which every project on your computer reads; the guards in it are worded for workspaces like this one only
   - You need auto mode itself only when the AI builds a feature for you

**It worked when** there is a file `pipeline.yaml` in your workspace, and `/setup` ends by naming your next step. Then start a new session, because the protections apply only from the next session on. You don't have to run it again after an update of the plugin: the workspace updates itself. What all these files are for: [Why it is built this way](why-it-is-built-this-way.md).

### My product already exists

When there is code but no description of the product yet, `/setup` names `/onboard-docs` as the next step. Follow it: the AI reads the code and writes down what your product can do, one document at a time, and you confirm each one. After that the pipeline knows your product and asks you less.

At the end the new files lie only in your own copy of the repo, under `docs/`. Before you build or release a feature, commit them and bring them into the repo's main branch with a merge request. Ask Claude Code or a dev to help you.

This takes a while for a big product. If you want a first impression before that, go on with step 4 now: the beginning of a feature works without it.

### My workspace is from an earlier version

Before version 0.13 a workspace had no constitution. When a line at the start of a session says "run /setup: your rules and glossary move into the constitution", type `/setup`:

- You see everything that goes into the constitution in one list, each with its place in the constitution; the glossary moves as it is. Change what you want; nothing moves before your one yes
- The change in the code repo comes as a merge request. Merge it next: until then the steps work without what moved
- Your open features come along and go on where they were. While a build is running, the move has to wait

### I have no code repo, or may not change it

- **Works anyway:** `/backlog`, `/interview-me`, `/idea-refine` and `/brainstorming`, so everything up to a clear direction for your feature
- **Needs a repo the AI may change:** everything after that, from splitting the feature into modules to the spec and the release, and `/onboard-docs`. The pipeline keeps what it knows about the product there

Is your team worried about giving the AI a repo it may change? This is what happens there:

- When the AI builds or releases a feature, it works on a branch of its own. Nothing gets into the product before a person merges it
- `/onboard-docs` writes its description into your own copy of the repo. Nobody else sees it before it is committed and pushed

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
3. **Spec,** `/spec-generate`, and `/spec-ai-review` if you want AI reviewers to look for gaps. The spec comes with a list of tests, which says what to check in the finished product
4. **Build:** give the spec and its tests, `spec.md` and `tests.md` in the feature's folder, to your team for review and to your devs to build. When they are done, `/spec-test` shows where the product differs from the spec. Or let the AI build it, `/writing-plans`
5. **Release,** `/close-feature`: what the feature changed goes into the description of your product, and the next feature can build on it

When you don't know how to go on: `/ask-product-pipeline`. When you didn't understand a message: `/wait-what`. When something for later comes to your mind: "note this as an idea".

Every step in detail: [The steps in detail](the-steps-in-detail.md).
