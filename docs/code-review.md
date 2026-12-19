# code-review

## What it does

Reviews the changes since a fixed point (a commit, branch or tag) along two separate axes: Standards (does the code follow the code repo's documented standards and a short list of common code smells) and Spec (does it match the feature's spec). You get two reports side by side. Each Spec deviation is either put on a fix list or filed as a decision ticket.

## When to use it

- You want to review a branch, a pull request or work in progress against its feature's spec
- You ask for a review "since X"
- Not for checking the spec itself: use `check`. Not for running the test plan: use `spec-test`

## Common questions

**Does it change my code?**
No. It reports; whoever builds applies the fix list.

**What if there is no spec for the change?**
The Spec axis is skipped and the report says "no spec available". The Standards axis still runs.

**Why are the two reports not merged?**
A change can pass one axis and fail the other; one list would hide that.

## It's working if

- Both axes appear under their own headings, each with a count and its worst finding
- Every Spec deviation is on the fix list or in a decision ticket you can open
- A bad ref or an empty diff stops the review with a clear message instead of an empty report

## The practice behind it

Peer review, established as code review: Google, [The Standard of Code Review](https://google.github.io/eng-practices/review/reviewer/standard.html). The Standards axis also uses the code smells catalogue of Fowler, _Refactoring_, chapter 3.
