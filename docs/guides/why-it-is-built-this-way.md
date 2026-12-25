# Why it is built this way

**Why is it built this way?** This guide shows where everything lives, how your product's knowledge grows with each feature, and why some things look odd at first. Words such as workspace, code repo and branch are explained in [Getting started](getting-started.md#a-few-words-first).

## Where everything lives

```mermaid
flowchart LR
    P["Plugin<br/>the steps"] -->|works in| W["Workspace<br/>your ideas and features"]
    W -->|"at the end of each feature"| R["Code repo<br/>the product and its description"]
    R -->|"read before you are asked"| W
```

| Place | What lies there | What you get from it being separate |
|---|---|---|
| **Plugin** | The skills: how each step works | You get a new version of the steps without touching your features |
| **Workspace** | `ideas/`, `features/` with one folder per feature, `pipeline.yaml` with the list of your repos, and the instructions for the AI | You think freely, try things and throw them away. Nobody else's work is touched |
| **Code repo** | The code, and next to it in `docs/`: the **docs tree** (what the product does and why), the **rules** (how your product should be) and the **glossary** (what your terms mean) | Devs, other PMs and the AI all read the same description, next to the code it describes |

A copy of the code repo lies inside your workspace, in `repos/`. That is why you never have to leave the workspace.

## How the knowledge grows

This is the heart of the pipeline. Each decision is kept, with its why when you give one, and the next feature starts from it.

```mermaid
flowchart LR
    D["You decide something<br/>and say why"] --> T["The feature is released:<br/>it stands in the docs tree"]
    T --> S["Similar whys come up<br/>in several places"]
    S --> R["You confirm a rule"]
    R --> N["The next feature<br/>follows it without asking"]
    N --> D
```

An invented example, a shop:

1. **The first feature** is about cancelling an order. You decide: the customer can take a cancellation back for ten minutes. Why? "People click the wrong thing, and then they call support"
2. **The second feature** is about deleting an address. You decide: a deleted address can be restored. Why? "Otherwise they call us because of a wrong click"
3. **The pipeline notices** that both whys are alike and shows you both: "What a customer deletes or cancels can be undone. **As a rule?**" You say yes, change the wording, or say no
4. **A later feature** is about ending a subscription. The AI doesn't ask whether that can be undone. It says: "I assume it can be undone, because of your rule". You correct it only if this case is different

What you get from it:

- **Fewer questions:** you are asked what only you can answer
- **Consistent decisions:** the third feature fits the first, also when a year or another PM lies between them
- **A why you can look up:** you don't have to remember what you decided, or for what reason

And what it doesn't do:

- Nothing becomes a rule without your yes
- A why is never made up. If you give none, none is written down
- A rule is no prison: you can agree to an exception, or replace the rule

You don't have to wait for the second case either: say "make this a rule" while you work on a feature.

## What looks odd at first

### Why does the plugin write a `domain.md` into my workspace?

`docs/agents/domain.md` is not about your product. It holds the instructions for the AI on how to use what is known about your product: first read the glossary, then the docs tree and the rules, ask you before it reads code, use your terms.

It is written into your workspace because the AI needs a place that stays where it is. The plugin's own folder changes its path with every version, and a pointer into it would break. So `/setup` puts a copy into your workspace, and `CLAUDE.md`, the file Claude Code reads at the start of each session, points to that copy.

You don't have to care for it. When a newer version of the plugin brings a new one, the workspace updates it by itself at the start of a session, and one line says so. The same goes for the guards, the settings and the block in `CLAUDE.md`. You may change the file; then it stays yours, and no update touches it. To get the plugin's version back, tell `/setup`, for example "take the new domain rules".

You still need `/setup` when you want to change something, or when the line at the start of a session says that something waits for your decision, such as a new protection.

### Why can't I edit the spec by hand?

The spec is written from your decisions, which lie in the module files of the feature. If you changed only the spec, the two would drift apart, and the next version of the spec would lose your change. Say what should be different: the AI changes the decision and writes the spec again.

### Why does the description of my product lie in the code repo?

At the end of each feature, the pipeline writes into this description what changed. That is why it needs a repo it may change. You get a description that sits next to the code, goes through the same merge requests, and can be read by everyone who works on the product.

### Why does each step stop?

At the end of a step you see its result and the name of the next step, and then it is your turn. So you never have to wonder what to do now, and nothing you haven't seen is built upon. Where several steps can follow each other without you, you choose that with a number.

### Why do new terms and rules wait in the feature's folder?

A term or a rule you confirm holds in this feature at once. It reaches the code repo only together with the feature. If it were written there right away, two open features would leave unfinished changes in your copy of the repo, and you could no longer pull the newest version.

### Why does the AI build in a separate copy of the code repo?

When the AI builds a feature, it works in a second copy of the repo on a branch of its own; the technical name is "git worktree". Your own copy stays as it is, also when the build runs for a while or you throw it away. Nothing reaches the product before you merge it.

### What are the guards for?

They protect against accidents. You choose in `/setup` which ones you want, and can turn each on or off later:

- **Folder boundary:** the AI's file tools stay inside your workspace and the folders you add
- **Git guardrails:** commands that destroy work in a repo are blocked, such as overwriting what others have pushed, which can't be brought back
- **Secrets guard:** files that hold passwords and keys (env files) are off limits

When a guard refuses something, it says why and how you can go on. In an unclear case it lets the AI continue, so it is no full protection. The guards are files in your workspace, and you may change them.
