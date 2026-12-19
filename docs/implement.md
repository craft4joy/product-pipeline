# implement

## What it does

Builds one implementation ticket, or a feature's spec, in the code repo. It works test-first at seams you agree on, runs the checks, writes down what it decided that the spec did not say, commits on a feature branch, has the work reviewed and closes the ticket.

## When to use it

- You want one implementation ticket built, by its path or number
- You want a feature's spec built and one session is enough
- For a whole feature with a branch per ticket and parallel agents, use `implement-spec`
- To chase a bug, use `diagnosing-bugs`

## Common questions

**Which test command does it run?**
`write-code.run.test` in `pipeline.yaml`, in the code repo. `none` means it skips the full suite and says so.

**Why did it ask which ticket I meant?**
The number matched more than one implementation ticket, or none. Give the path or the feature id.

**Does it commit on `main`?**
No. The profile's `write-code.branch` and git rules decide: a feature branch, never the default branch.

**Where do the things it decided on its own go?**
As dated lines under `## Decisions during the build` in the ticket; `collect` reads them later.

## It's working if

- The ticket is `Status: done` in `implementation-ticket/closed/`, with its acceptance boxes ticked
- The report names the docs files it updated, or says none needed it
- The last line is the next step

## The practice behind it

Peer review (established name: Code review) of every change before its ticket closes, built test-first. Source: Google, [The Standard of Code Review](https://google.github.io/eng-practices/review/reviewer/standard.html). The test-first part is `tdd`, with its own page.
