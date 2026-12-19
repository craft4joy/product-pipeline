# pipeline-rules

## What it does

Holds the shared rules of the pipeline in one place: the nine core rules, the profile and its keys, the lifecycle and its three markers, where every file lives, when a changelog entry is written, and what a step does with a finding. It is a reference: it writes nothing.

## When to use it

- You ask how the pipeline is set up in a workspace
- A task needs a rule, a profile key, a marker, a file location or a changelog trigger
- To set the profile up, use `setup-product-pipeline`; to see what to do next, use `ask-matt`

## Common questions

**Do I invoke it myself?**
Rarely. Other skills link to its files directly. You call it when you want the rules explained.

**What if my question is not covered?**
It says so instead of guessing a rule.

**Where is the truth about a feature?**
It depends on the phase; the lifecycle part has the table.

## It's working if

- The answer names the file it read and does not restate the rule from memory
- A question outside the rules is answered with "not covered"
- No file changed, and the last line is the next step

## The practice behind it

One owner per rule, the established DRY principle: Hunt and Thomas, [The Pragmatic Programmer](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/). Every other skill links here instead of keeping its own copy.
