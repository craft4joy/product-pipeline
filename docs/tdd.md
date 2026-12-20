# tdd

## What it does

Guides the agent through a test-first loop: it agrees with you which seams to test, then writes one failing test, the smallest code that passes it, and repeats. It also holds what a good test is, the anti-patterns and the mocking rules. It changes the code repo (tests and source), and `implement` and `implement-spec` call it.

## When to use it

- You want a feature built or a bug fixed test-first, or you want integration tests
- Another skill (`implement`, `implement-spec`) calls it for the build
- To change the shape of a module rather than add tests to it, use `codebase-design`

## Common questions

**Why does it ask about seams before any test?**
Testing effort should land on the critical paths, not on every edge case. No test is written at a seam you have not confirmed.

**Does it refactor?**
No. The loop stops at green; refactoring is done at review (`code-review`). The phrase "red-green-refactor" still starts the skill.

**Which test runner does it use?**
The one named in the code repo's `CODING_STANDARDS.md`. The examples are Jest-style and are rewritten in that runner's style.

## It's working if

- Each test failed for the intended reason before its code was written
- No test sits at a seam you did not confirm
- The tests would survive a refactor that keeps behaviour
- The skill ends by naming the next step

## The practice behind it

Local name "test first at agreed seams"; established name test-driven development. Source: Beck, [Test-Driven Development: By Example](https://www.oreilly.com/library/view/test-driven-development/0321146530/). The seam comes from Feathers, [Working Effectively with Legacy Code](https://www.oreilly.com/library/view/working-effectively-with/0131177052/).
