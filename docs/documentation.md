# documentation

## What it does

Creates and keeps the tech-documentation: a folder of topic files that say what a product does today, every fact with its source and an evidence tag. A script checks that every code citation still resolves. Four modes: `create` once, `update` when the code has drifted, `answer` to record a person's answers to open questions, `fold` to carry a frozen spec's behaviour rules in at a truth handover.

## When to use it

- You need one cheap place to look up what shipped behaviour is, instead of reading the code each time
- The code changed and the tech-documentation may no longer match, or a feature just reached its truth handover
- A folder for the product already exists and you ask for `create`: the skill offers `update` instead
- Plans, intent and terms do not belong here; they stay in the feature folder and the glossary

## Common questions

**Which folder does it write to?**
`tech-documentation/<product>/` in the workspace, or `docs/tech-documentation/` in the code repo (no product subfolder) when the profile puts the docs there.

**Why does it ask me to run a check script?**
A fact without a resolvable source is not written. The script fails on a citation to a missing file or line, so a stale tech-documentation shows itself.

**Does it need the product to be running?**
No. Without a running system every fact is tagged as read from code, and `sources.md` says so.

## It's working if

- The citation check reports 0 problems, and says how many citations it could not verify
- Every topic file has a row in `index.md`, and `sources.md` lists the code version every citation is read at
- No login, account name or token appears in any file

## The practice behind it

Docs as code (local name: documentation), from Write the Docs, [Docs as Code](https://www.writethedocs.org/guide/docs-as-code/): documentation kept in files beside the work, with an automated check that keeps it true. Same row as "Docs as code" in the "Practices used" table of the README.
