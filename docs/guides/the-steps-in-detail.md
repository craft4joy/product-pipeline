# The steps in detail

**What happens in detail?** This guide is for looking things up while you work with the pipeline: every step, what you are asked, and how a build runs. You don't have to read it before you start.

The pipeline's own terms, such as module or docs tree, are defined in the [glossary](../constitution/GLOSSARY.md). Words of Claude Code and git, such as branch or merge request, are explained in [Getting started](getting-started.md#a-few-words-first).

## The whole way

```mermaid
flowchart LR
    S["/setup, again only to change something or when a line at the start says so"] --> A
    N["/backlog<br/>note, see, choose what comes next"] -.->|a feature can start from an initiative or ideas| A
    X["the check of the constitution<br/>finds something that doesn't fit"] -.->|opens a feature| B
    A["/interview-me → /idea-refine<br/>or /brainstorming"] --> B["/spec-driven-development<br/>capability map, then one module after the other"]
    B -->|1 or 2| C[/spec-generate/]
    C -->|2, or when you start it| D[/spec-ai-review/]
    C & D -->|"your answers, a veto or a wish, with 1 or 2"| C
    D -->|"no question left, or 3"| E{you approve the spec}
    C -->|1, after a review| E
    E -->|with its list of tests| G["the devs build it"]
    E --> H["plan: /writing-plans"]
    H -->|you approve the plan| I["build: /subagent-driven-development<br/>or /executing-plans"]
    I --> J["finish: push the merge request<br/>or keep the branch"]
    J -->|you want a change| K["round of changes:<br/>spec first, then only the new tasks"]
    K --> J
    G --> T["/spec-test<br/>shows where the build differs from the spec"]
    T -->|you decide which side is right| F[/close-feature/]
    G -.->|without the check| F
    J -->|once you merged| F
```

"1", "2" and "3" are the numbers you answer with, see [Choices](#choices).

## The skills you start

Lost? `/ask-product-pipeline` says where you are and which one fits.

| Skill | What it does |
|---|---|
| `/setup` | Prepares a workspace: its repos, the global constitution if you want one, the instructions for the AI, the protections you choose and the test run in GitHub. At the end you choose whether to add entries for auto mode. Afterwards the workspace updates itself, and one line at the start of a session says what changed. Run it again to change something, for example `/setup turn off secrets` or `/setup turn off the test run`, or when that line says that something waits for your decision |
| `/onboard-docs` | Builds the docs tree of an existing product from its code, once |
| `/backlog` | Your idea backlog: note an idea in one sentence in any step, see what is in there, choose what comes next |
| `/interview-me` | Finds out what you really want: one question at a time, each with a guess. Its result is the intent |
| `/idea-refine` | Turns the intent into a direction: several ways, their weak points, your choice. Its result is the one-pager |
| `/brainstorming` | The other way into a feature, instead of the two above: one conversation up to a design doc |
| `/spec-driven-development` | Splits the feature into modules (the capability map), then settles one module after the other with you |
| `/spec-generate` | Writes the spec from everything you decided, and with it the [list of tests](#the-list-of-tests) |
| `/spec-ai-review` | AI reviewers who did not write the spec read it, among others as the one who has to build it |
| `/spec-test` | Checks the finished code against the tests of its spec and shows only where they differ. It also checks what your product already does, and makes tests that are missing |
| `/writing-plans` | Writes the plan for building an approved spec |
| `/subagent-driven-development` | Builds the plan with a new AI for each task |
| `/executing-plans` | Builds the plan with one AI for all tasks |
| `/close-feature` | The last step of every feature, whoever built it |
| `/ask-product-pipeline` | Says where a feature stands, what comes next, which skill fits |
| `/wait-what` | Explains the last message again, more simply |
| `/writing-for-agents` | Best practices for writing a skill of your own, or your `CLAUDE.md`. The AI also uses it by itself when you ask for one |

## The idea backlog

You write down whatever comes up, and compare a few initiatives instead of all your ideas:

- **Objective:** what should get better in your product, for example "Setup runs by itself"
- **Initiative:** one problem or wish worth tackling, such as `IN-4`. It belongs to an objective and groups the ideas about it
- **Idea:** anything from a small detail to several features, such as `I-12`

Each idea and each initiative is a file in `ideas/` of your workspace.

### Noting and sorting

- Say "note this as an idea" in any step; you get its ID and the work goes on
- When you ask for the overview, the AI first sorts the new ideas by itself and says where each one went. Correct it by saying so, for example "i110 belongs to the glossary initiative"; what you set stays
- It asks before it deletes an idea, joins two, or splits or joins initiatives
- **Parked:** "park i12 until March", or "until we have the first customer". A parked idea is only counted until its time comes, then it is named as back. You can also park it without a trigger, for "in two years or never"

### Seeing and choosing

- `/backlog` shows the overview: your open features under Now, the initiatives in Next in your order with their why, the others under Later by objective, and how many ideas are parked
- **"What should I build next?"** adds the AI's suggestion for Next, with why. "ok" takes it, other words change it. Next holds five at most, and only you decide what is in it
- "The build check before the glossary, because it makes every later feature safer" sets order and why at any time
- Ask for any list, for example "show me in4", "what is parked?" or "the bugs, sorted by size"

### A feature from the backlog

`/interview-me in4` or `/brainstorming in4` shows the ideas of the initiative and recommends which ones make a good feature together; you choose. `/interview-me i12 i14` starts from single ideas. Both begin with the problem behind them; a solution written in an idea is only a hint. The ideas move into the feature folder.

### A backlog from before

Your backlog has ideas from version 0.13 or earlier? The first time you ask for the overview, the AI offers to sort all of them into initiatives once. Nothing gets lost, and until you say "ok" everything works as before.

## Choices

- **After the last module** you answer with a number, and come back when you are needed:
  1. Generate the spec
  2. Generate the spec + AI review
- **When the spec leaves questions open,** after it was generated or after an AI review, you get all of them in one message and give your answers and a number together:
  1. Generate again
  2. Generate again + AI review
  3. Go on without answers. What you leave open is not asked again, and approves the spec as it is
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
- **Questions**: only you can decide; one at a time, each with a suggestion. Questions about a finished spec and about a check come together in one message

## The constitution

The constitution holds what you settled beyond a single feature: how your products should be, and how they are made. Every step follows it, so you say a thing only once.

- Say something general, for example "keep it simple wherever possible", and you are asked right away whether it should go into the constitution. Or say "make this a rule". You see the entry as it will be written, and it counts after your yes
- An entry needs a feature. Outside one, the AI offers to note it as an idea
- When it contradicts another entry, you see both texts before anything is written
- You can change, replace or remove an entry later, or agree to an exception

### The seven parts

Each part is optional, and nothing is created for it before its first entry. They lie in `docs/constitution/` of the code repo, next to the docs tree.

| Part | What it holds, with an example |
|---|---|
| **Core principles** | What the product does or never does: "Keep it simple" |
| **Interaction principles** | How using it feels: "What is deleted can be undone" |
| **Design system** | Look, components, voice and tone: "Our buttons are light green" |
| **Coding standards** | How the code is written: "All our code is written in TypeScript" |
| **Workflow** | What is done at a fixed moment: "Raise the version" before the push |
| **Spec template** | How your specs look: their sections, order and language. Changed behaviours, acceptance criteria, out of scope and open questions are always in |
| **Glossary** | What your terms mean |

You don't have to remember the workflow: the build and the release carry out each entry at its moment, which is before the first task, before every commit, at the end of the build, before the push or after the merge. The message at the end says what was done, what failed, and what only you can do. When your devs build the feature, only the entries for after the merge are carried out.

### The three levels

Where two levels say something different, the more specific one counts:

1. **Feature:** what you confirmed in an open feature. It counts there at once. The entries of a feature stay in its feature folder until its branch is merged. Your folder of the code repo stays clean, so you can always pull the newest version, also with several open features
2. **Product:** what is merged into your product's code repo
3. **Global:** what holds for all your products, in a repo of its own. You don't need one; `/setup` connects or creates it, now or later, and can move entries of your product up into it

With a global constitution you are also asked whether a new entry is for this product only or for all. One for all products gets a merge request of its own in the repo of the global constitution, together with the feature's push. What is merged there counts from your next session on; when it can't be fetched, a line at the start of the session says so.

### Before its feature is done

An entry can count for all features before its own feature is done. Say "take this into the product now": it goes onto a branch of its own, you get a merge request, and it counts once you merged it. This has two limits:

- A complete design system goes only with the feature's push
- With no code repo that the AI may change, there is no product constitution to bring an entry into. Only an entry for all products can go ahead then, into the global constitution

### Importing a design system

You have a design system made with Claude? Name its folder while you work on a feature.

- **What is taken over:** tokens, themes, components, fonts, and voice and tone. Texts on how using the product feels become interaction principles
- **Your yes:** you see the look in a few sentences, what is removed, each contradiction, and the interaction principles as a list, in one message. Until your yes nothing is saved in the feature
- **Afterwards** the constitution counts, not the export. Change a colour there, or import a newer export: the AI compares the two and asks where both sides changed the same thing

### When your product doesn't fit an entry

New and changed entries are compared with what your product already has. You don't start this check: it runs in the background at the end of a step, once the entry is merged, and holds nothing up. It reads the docs tree and searches the code. Workflow and spec template are not compared.

When something doesn't fit, the check opens a feature for it, a **constitution alignment**, and one line tells you. Nothing in your product changes before you choose. Start it when you like, with `/spec-driven-development`: the AI then reads the code where that is needed, and you choose for each conflict, or for all of an entry together:

1. Fix it here
2. A feature of its own
3. Keep it as an exception
4. Change the entry
5. Overrule it in this product, only for a global entry

From there it goes the way of every feature. When nothing is left to change, you can close it without a release.

## The list of tests

Every spec comes with a list of tests in plain words: what the finished product has to do, and what it must not do. "A link is 14 days old, open it: the page says that it has expired." You don't have to approve it. It is there so that nobody has to work out from the spec what to test:

- **Your devs and your QA team** get it together with the spec, before they start
- **Unclear points show early:** where the spec does not say what should come out, you are asked before anything is built
- **It stays:** after the release the tests lie next to the docs tree, and the next feature starts from them

### Checking what your devs built

`/spec-test F-14`, whenever you like, also for a repo the AI may not change. The AI reads the code and compares it with each test. You read only:

- how many tests are fine, in one line
- the gaps, numbered: what the spec says, what the product does, what it means for your users, and a suggestion
- a short list of what is left to try by hand, because the code alone can't answer it

For each gap you say which side is right, all in one message, for example "1 2 spec, 3 build":

- **The spec is right:** you get a list for your devs to copy
- **The build is right:** the spec is corrected
- **"4 is fine":** it counts as fine, without a reason

The next check looks only at what is still open. The AI reads the code and does not run it, so it can miss what only shows in use.

### Your product as it is today

Features from before have no such tests. The pipeline does not bring that up by itself, but you can:

- ask "which behaviours have no test?"
- have them made: "the missing tests for the idea backlog". It takes long and costs a lot, so the AI first says how much it is about. Where the docs tree is unclear, it shows what the product does today and asks whether that is right
- have a capability or everything checked again: "check the idea backlog against the code"

New tests and corrections come in one merge request.

## Building it yourself

You can have the AI build the feature instead of handing the spec to the devs. This is called a solo build.

- **Plan:** the AI reads the code, asks you about gaps in the spec and writes the plan. Your approval of the plan starts the build; auto mode has to be on
- **Build:** it writes each test before the code, and reviews the whole change at the end. It commits on a branch of its own, in a separate copy of each code repo (a git worktree), so your folder stays as it is. It follows your constitution: coding standards, design system and [workflow](#the-seven-parts)
- **Check against the spec:** at the end the build is compared with the [list of tests](#the-list-of-tests). Another AI than the one that built it turns as many as possible into tests a computer runs; the rest is judged by reading the code. What differs goes back to the build, up to three times
- **Questions:** before the first task it may ask about a failing installation or failing tests. During the build it decides by itself and records why. It stops only to ask about something that cannot be undone, something security-sensitive, something others would see, or a plan too broken to follow
- **Finish:** you see what it decided for you, then choose: push, which creates or updates the merge request, or keep the branch. Nothing is pushed before you choose, and only you merge. When something still differs from the spec, you first say which side is right; the choice comes after that. Where the code goes against an entry of your constitution, you first say whether it stays as an exception or changes
- **Docs tree:** before the push, the decisions a user would notice, and what was not built, go into the spec. Then the docs tree check merges the spec into the docs tree on the feature's branch and looks for whys that come up again, as candidates for the constitution. Code and docs tree go into one merge request; when the docs tree lives in another repo than the changed code, it gets a merge request of its own there, which you merge too
- **After the push:** where the [test run in GitHub](#the-test-run-in-github) is set up, the AI waits for it and tells you the result before it names the next step
- **Round of changes:** name what you want changed, with the choices or later as feedback on the merge request. The AI checks it, asks only what is unclear, and starts after one yes: the spec first, then only the new tasks. Then you choose again
- **Interrupted:** a build goes on when you start it again
- **Old workspace:** when a line at the start of a session says that the workspace was set up with an earlier version, run `/setup` once first. Its old instructions can forbid the AI to commit, and then the build does not start

## The test run in GitHub

The AI that wrote the code should not be the only one to say that it works. So GitHub runs all tests of a repo on a fresh copy: for every merge request, also one made by hand, and again on the main branch. `/setup` offers this for each repo on GitHub.

The tests of a repo are kept apart, and GitHub shows a result for each kind:

| Kind | What it checks |
|---|---|
| **Unit tests** | Single pieces of the code |
| **Functional tests** | What the product does, as someone who uses it sees it. They come from the list of tests |
| **Performance tests** | That something is fast enough. GitHub's computers are slow, so they get twice the time there, and a failed one does not block the merge |

A repo that has tests already gets this order with the next build.

- **All fine:** one line, which says that you can merge. It also says how many tests can't run in GitHub, for example because they need your access data; those run only in a build on your computer
- **Something broke:** you read what no longer works, why, and what the fix would change. One yes starts the fix; without it nothing changes. After three fixes that didn't help, the AI stops and says what it suspects
- **A test has to change:** only after you agreed. So no test disappears just to make the run pass
- **Conflict:** your merge request and another feature changed the same place. One yes solves it
- **Ask any time,** in any session: "did the tests pass?", "fix the tests of F-12", "fix the tests on main", "bring F-12 up to date"

**The lock,** on public repos, makes GitHub refuse a merge while a unit or functional test fails, and every change of the main branch without a merge request, also yours. As the owner you can go past it for one merge request at a time. When the main branch changed since the last run, the merge request has to be brought up to date first. On private repos GitHub asks for a paid plan for this, so there you only get the result.

GitHub runs tests for free on public repos; private ones have a free allowance per month. When it is used up, the message says so.

## The release

`/close-feature` is the last step, whoever built the feature.

- **The AI built it:** start it after you merged. It removes the worktrees and closes the feature. For a kept branch, start it before you merge too: it first adds the docs tree
- **Your devs built it:** it writes the docs tree on a branch of its own and, after your yes, creates a merge request for it
- **Not checked against the spec yet?** It offers the check once. Gaps you have not decided on hold the release back; what your devs still have to fix does not
- **Afterwards** it looks at the test run on the main branch, and names a failure with the fix
