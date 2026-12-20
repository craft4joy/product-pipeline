# setup-product-pipeline

## What it does

Sets a folder up for the product pipeline. It asks 12 short questions, each with a one-line reason and a recommended answer, shows one draft of everything it will write, and writes only after you confirm. The result is your profile (`pipeline.yaml`), the tracker, wiki and domain notes in `docs/agents/`, the code-repo list, and the git and secrets guards in `.claude/`.

## When to use it

- Before the first use of any other pipeline skill in a folder
- To change a setting later: run it again, the current values are the recommendations
- `/setup-product-pipeline check` after a restart or on a new machine; `/setup-product-pipeline upgrade` after a plugin update that has migrations
- Not for editing one key: change `pipeline.yaml` by hand

## Common questions

**Do I have to answer all 12?**
No. Say "accept all" and it takes the recommended value for the rest. It still asks for facts no profile can hold, such as a clone URL or a project key.

**What does it do to a file that already exists?**
Identical files are skipped. A different one is shown as a diff and replaced only if you say yes. Scripts are copied once and never replaced.

**Why does it edit `.gitignore`?**
Code repos are cloned into `repos/`, and secrets sit in a local env file. Neither belongs in the workspace's history. The draft lists the entry with its reason.

**Does it change my auto-mode settings?**
Not in the project. With `write-code` on, it writes the merge-request permissions into `.claude/settings.json`. It then offers one auto-mode rule for your own `~/.claude/settings.json` and writes it only after your yes, because auto mode reads that rule only from user or managed settings.

**Does it set up Jira or Confluence?**
Yes, when you pick them. The extra questions and the credential steps are in `skills/setup-product-pipeline/ATLASSIAN-AND-WIKI.md`. You enter tokens yourself; the agent never opens an env file.

## It's working if

- `pipeline.yaml` exists and the last check printed `Profile: all checks passed`
- `docs/agents/issue-tracker.md` and `domain.md` exist and match the answers
- `repos/` is in `.gitignore`
- The run ended with a one-line next step

## The practice behind it

Infer, then state (established name: sensible defaults; OpenAI, Practices for Governing Agentic AI Systems): the skill detects what it can, recommends a value, and asks you to confirm instead of asking for everything. Fewer, better questions (human-in-the-loop for high-risk actions; OpenAI, A practical guide to building agents): one fixed set of questions, one confirmation before anything is written.
