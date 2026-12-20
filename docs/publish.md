# publish

## What it does

Keeps the outward copy of a feature's spec in step: one spec issue in the issue tracker and, if the profile has it on, a wiki page. It shows you what changes from the old copy to the new one and writes only after your yes. The generated spec file stays the home; the copy is replaced on every run.

## When to use it

- After `to-spec` regenerated a spec and people outside the repo need to read it
- You want the newest changelog entry posted next to the spec issue
- To bring comments back from the copy, use `collect`; `publish` only pushes

## Common questions

**Why did it say there is nothing to publish?**
Both `publish.spec-issue` and `publish.wiki` are `off` in the profile. `/setup-product-pipeline` switches one on.

**Why did it say the spec is behind its records?**
A decision ticket was resolved after the spec was generated. Run `/to-spec <ID>` first, or tell it to publish anyway.

**Can I edit the copy?**
No. It is overwritten on the next run. Comment on it; `collect` brings the comments in.

## It's working if

- The spec issue or wiki page equals the spec file, apart from the first line pointing home and links rewritten into the repo
- `publish.repo-url` in the profile gives the base URL of the repo's files; without it the skill stops and asks
- The map carries a `Last published:` line after each run
- A new changelog entry shows up as one comment; no new entry, no comment
- The map carries the `Spec issue:` or `Wiki page:` line after the first run

## The practice behind it

The spec copy follows the file: docs as code. The text lives in the repo and the outward copies are generated from it, never edited by hand. Source: Write the Docs, [Docs as Code](https://www.writethedocs.org/guide/docs-as-code/).
