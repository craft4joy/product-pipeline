# to-tickets

## What it does

Cuts a feature's finished spec into implementation tickets, thin slices that each run through every layer. Every ticket says what blocks it, which spec rules and interaction parts it delivers and which test-plan cases cover it. You get the approved tickets in the issue tracker and their links in the feature's map.

## When to use it

- The feature's spec is finished and you want it built
- To write the test plan first, use `spec-test plan`; to build the tickets, use `implement` or `implement-spec`
- Before the spec is finished it stops and names the state

## Common questions

**It asked me about decision tickets before cutting. Why?**
Open or claimed decision tickets decide things the spec does not state yet. Resolve them with `grill-with-docs` and regenerate the spec, or tell it to cut anyway.

**There is no test plan. Can it still cut?**
Yes, on your word. The tickets then carry their own acceptance criteria and the test-plan check is skipped.

**I ran it a second time. Will it duplicate tickets?**
No. It cuts only for decisions no ticket delivers yet, and names open tickets built on a decision that is no longer active, asking whether to rewrite, close or keep each.

## It's working if

- Every active decision, and every element of the interaction spec, is named by at least one ticket
- Each ticket is one file with `Status: open`, a `Rank:` line and its blockers; the feature's map links each one
- A must ticket is never blocked by a should or could ticket

## The practice behind it

Local name: tracer-bullet slices. Established name: tracer bullets, as in Hunt and Thomas, [The Pragmatic Programmer](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/). The skill itself is rewritten from Matt Pocock's `to-tickets`.
