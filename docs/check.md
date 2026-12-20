# check

## What it does

Reads a feature's generated spec, or the whole knowledge base, and files what it finds as decision tickets. It never fixes anything and asks no questions. Each run leaves one run record in the feature's `material/` folder.

## When to use it

- After `to-spec` regenerated a spec, before the feature moves on: `cross-effects` (hidden effects on other features, rules and the tech-documentation) and `quality` (the spec against a checklist)
- When you want to know whether the records still agree: `lint`, repo-wide
- To resolve what it found, use `grill-with-docs`; to write the spec, use `to-spec`

## Common questions

**It was run with no arguments. What does it do?**
It infers the feature, states it, and runs whichever of `cross-effects` and `quality` is due. Nothing due: it says so and offers `lint`.

**Why did `quality` not run after `cross-effects`?**
A run stops once it has filed decision tickets. `quality` stays due for the next run.

**A clean run wrote a file. Why?**
A run without findings still writes its record, with the line `No findings.`, so the next run knows the spec was checked.

## It's working if

- Every finding names the passage, entry or file it rests on, and links to a decision ticket or says `reported only`
- A run on an unchanged spec is not due again, and an earlier record is never changed
- The spec, `reasons.md` and the tickets already answered are untouched

## The practice behind it

Fresh-reader check, established as writer/reviewer separation: the spec is read by a sub-agent that did not write it, so what the spec leaves unsaid shows. Source: Anthropic, [Claude Code best practices](https://code.claude.com/docs/en/best-practices).
