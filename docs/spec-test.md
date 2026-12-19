# spec-test

## What it does

Writes a test plan from the finished spec alone, then judges the delivered build against it: one verdict per case (pass, fail, spec unclear, not testable), each with its evidence from the code. It reads the code and never changes it. Cases the spec leaves open become decision tickets.

## When to use it

- The spec is finished and you want the test plan before the build starts: `plan`
- The build is delivered and you want to know whether it matches the spec: `run`
- To harvest what the builders decided, use `collect`; to review the spec itself, use `check`

## Common questions

**Why did it stop and say `to-spec` comes first?**
There is no generated spec; the plan is derived from the spec alone.

**Why is a case `not due`?**
Every implementation ticket that covers it is unfinished, so the build is not expected to meet it yet.

**Why does it not test one merge request?**
There is no such mode; `run` judges the whole plan, so a regression elsewhere shows too.

## It's working if

- Every case in the plan names the rule it covers, and every unclear case links its decision ticket
- Every due case in the run file has one verdict with evidence
- Nothing in the code repo changed

## The practice behind it

Acceptance testing against a written specification, established as specification-based (black-box) testing: expected results come from the spec, never from the implementation. Source: ISTQB, [Glossary](https://glossary.istqb.org/).
