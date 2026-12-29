# The list of tests

`tests.md` in the feature folder says in plain words what the finished product has to do and what it must not do. The `test-engineer` writes it with every spec; devs, the people who test and every check work from it. The tests of released behaviours lie next to the docs tree, in `docs/behaviour/tests/`, one file per capability, in the same form.

Write for a reader who knows neither the docs tree nor the pipeline: each test can be understood and carried out from its own line and the behaviour above it.

## The form

```md
# Tests: Links that expire

Feature: F-31 · Spec version: 2

## Sharing

### LINK-4 Links expire
> After 14 days a link no longer works.

- **LINK-4-1** A link is 13 days old, open it → the page opens
- **LINK-4-2** A link is 14 days old, open it → the page says "This link has expired"
- **LINK-4-5** (performance) Open the list with 3000 links → it stands there within 3 seconds
- **LINK-4-6** (unclear) Open a link of a deleted page → ? What does the visitor see?

Numbers used before: 3, 4

### LINK-7 Copy a link
> A link can be copied with one click.

Affected: the copied link can have expired

- **LINK-7-1** Copy an expired link → the message says that it has expired

## Acceptance criteria

- An expired link never shows the page — LINK-4-2, LINK-7-1
- The help names the 14 days — F-31-C1

### Tests of a criterion alone

- **F-31-C1** Open the help → it says "14 days"

## Left out

- **F-31-O1** (left out) Look for a setting for the number of days → there is none
```

A result holds no ` → ` of its own; a way through the product is written with `>`, as in "File > Export". A test is one line: its ID, its marks in brackets when it has any, what is done and starting from what, the first ` → `, then the one expected result.

## A draft

`node <plugin>/scripts/tests.ts due <feature folder> <docs tree>` prints what needs tests. The draft answers it in the form above, and holds only what it writes:

- `### LINK-4`, then all tests this behaviour has from now on. They replace the ones it had
- A test that stays or changes keeps its ID. A new one has `**new-1**`, `**new-2**` and so on; the script gives the number
- Under `## Acceptance criteria` each due criterion with its text unchanged, and the tests that cover it: `— LINK-4-2, new-2`. Only a criterion no behaviour's test covers gets one of its own, under `### Tests of a criterion alone`
- Under `## Left out` all points that could be built by mistake

`tests.ts take <feature folder> <docs tree> <draft>` fills in names and texts, keeps every other section as it is, and writes `tests.md`; or it prints each problem and writes nothing.

## What gets a test

- **Every added and changed behaviour:** each thing its text promises, one test each
  - what works, and what must not work, for example a shortcut that is not allowed
  - each limit at its edge, on both sides; each default; each permission, allowed and denied
  - each edge case whose result is known
- **An unchanged behaviour,** only when the change makes another result possible for it: with `Affected: <the reason>`
- **A removed behaviour:** a test that it is gone, marked `(gone)`
- **A constitution entry** whose effect a user can notice in this feature: a test on each behaviour where it shows, with the entry applied, for example "leave the empty field → it says what is missing" for "a field is checked when the person leaves it"
- **Every acceptance criterion:** at least one test that decides it
- **An out-of-scope point** that a builder could build by mistake: a test marked `(left out)`

## What a test says

- One result that a stranger can decide with yes or no, in the values of the spec: "after 14 days the page says that the link has expired", not "the link expires after a while"
- The result comes from the spec, the docs tree or the constitution. None of them gives it: the test is `(unclear)`, and its result is `? <the question>`
- **`(performance)`** only where the spec or the docs tree says how fast something has to be, or how much it has to handle in a time. Exactly the limit passes. A time the product sets as a condition, such as "after 14 days the link no longer works", is an ordinary test
- `(decided by the build)` and `(skipped)` are set by a build, with `tests.ts mark`

Tests marked `(gone)` or `(left out)` and those of a criterion alone hold for this feature only: they stay in its folder and are judged by reading the code, never made runnable.
