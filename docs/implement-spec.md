# implement-spec

## What it does

Builds a feature's spec in code. It reads the spec and the implementation tickets, works through them with fresh subagents on one integration branch, reviews the result with `code-review` and settles what the review finds. You get the integration branch with every implementation ticket closed, or a stop that names the decision tickets that need you.

## When to use it

- A feature has a generated spec and implementation tickets and you want it built end to end
- Several implementation tickets can run side by side on a task graph
- To build one implementation ticket, use `implement`; to run it unattended, use `auto-build`

## Common questions

**What if I give no feature id?**
It infers the feature from the session and says so in its first line; with several candidates it asks once.

**Why did it stop before building?**
Either `write-code` is off in `pipeline.yaml`, or the feature has no spec or no implementation tickets. Run `to-spec` and `to-tickets` first.

**Why did it stop after the review?**
`code-review` found something where the spec may be wrong or the fix is not certain. That became a decision ticket. Resolve it, then run again.

**Does it push?**
No. Pushing is always by hand, and a draft merge request follows the `write-code.merge-request` key.

## It's working if

- Every merged implementation ticket is in `implementation-ticket/closed/` with `Status: done`
- The integration branch holds the work and its name is in the reply
- After a stop, no merged ticket is still claimed and the reply names the filed decision tickets
- The last line names the next step

## The practice behind it

Local name: task graph on an integration branch. Established name: trunk-based integration with small, frequently merged branches, as in Humble and Farley, [Continuous Delivery](https://continuousdelivery.com/). The skill itself is adapted from Matt Pocock's `implement-spec` skill.
