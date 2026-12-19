# diagnosing-bugs

## What it does

Takes a hard bug or a slowdown through a fixed loop: build a fast pass/fail signal, reproduce and shrink it, rank hypotheses, probe one at a time, fix with a regression test, clean up. You get a fix that is proven against the original symptom, or a clear statement of what is missing to build the loop.

## When to use it

- Something is broken, throwing, failing or slow and the cause is not obvious
- The `write-code` profile key is on and the feature is in the build state
- Use `tdd` instead when you are building new behaviour, not chasing a bug

## Common questions

**Which test command does it run?**
The one in `write-code.run.test` of `pipeline.yaml`. When that is `none`, it builds another kind of loop.

**What if no loop can be built?**
It stops, lists what it tried and asks you for an environment, a redacted artifact or permission to instrument. It does not guess a cause.

**Does it show secrets?**
No. Every secret in a command, output or captured artifact is replaced by `<REDACTED>`.

**What if no good place for a regression test exists?**
That is reported as a finding and written to the docs home, not hidden behind a shallow test.

## It's working if

- Before any fix you were shown one command, its output, and it fails on your exact symptom
- After the fix the same command passes, and no `[DEBUG-...]` tag is left in the code
- The final line names the next step

## The practice behind it

Local name: Feedback loop first. Established name: Scientific debugging, as in the debugging method of Zeller, [Why Programs Fail](https://www.whyprogramsfail.com/): reproduce, simplify, hypothesise, test the prediction, fix, check the fix against the original failure. The skill itself is adapted from Matt Pocock's `diagnosing-bugs` skill.
