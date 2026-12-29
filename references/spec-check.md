# The check against the spec

Applies to every check of finished code against its tests: a dev team's build, the pipeline's own build and released behaviours. `<where>` is the feature folder, for released behaviours the workspace. `node <plugin>/scripts/spec-check.ts` keeps the runs and the decisions in `<where>/checks/`; change nothing there by hand.

- **A gap:** a test that failed when it ran, or the verdict `deviation`, `partly` or `not built`
- **A question:** `spec unclear`, or code that does more than the spec
- **For testing by hand:** `can't be told from the code`. It holds nothing up

## Giving verdicts

1. What `todo` printed goes to the agents: one `spec-checker` for each capability, four at the same time at most. A capability with more than about 40 tests is split between two
2. Each prompt holds its tests from the output, `Asked already` too, and the full path of the folder with the code; nothing else, above all not what you think of the build
3. Save each answer as it is, as a draft in the temp folder

No other AI can be started: do it yourself from the same input, as `agents/spec-checker.md` says, and say so in the message, because then the AI that knows the feature judged it.

## What the PM reads

One message, from what `open` printed, for a reader without technical knowledge:

1. In half a line which state was checked: the branch and the day
2. In one line how many tests are as expected; how many were not checked, when there are any
3. The gaps, then the questions, numbered as `open` numbers them. Each with what the spec says, what the product does, what it means for a user, and your suggestion
4. What is closed since the last run, and what is still with the devs
5. The list for testing by hand
6. How to answer, in one line: "ok" for all suggestions, or for example "1 2 spec, 3 build"

Before you number them, settle each question that needs no answer from the PM, as [the four kinds](four-kinds.md) say. A gap is always the PM's.

- The constitution, the docs tree or an earlier result answers it: state it as an assumption
- You have a clear favourite: `decide` it so, save it as a decision with ` — AI's call`, and show it under `Calls that matter most`
- Then run `open` again, for the numbers the PM sees

Leave out what has nothing in it. A place in the code comes only when the PM asks for it.

## The PM decides

One message can answer all points. Turn it into `spec-check.ts decide <where> <docs tree> 1=spec 2=spec 3=build`:

| The PM says | Decision |
|---|---|
| "1 2 spec, 3 build" | as said |
| "ok" | every suggestion |
| "4 is built by now", "5 is fine" | `4=overruled 5=overruled`: they count as expected, without a new check and without asking why |
| an answer to a question | `build` when it is what the product does, else `spec` |
| nothing about a point | nothing: it stays open and comes again |

It names a number that does not exist: tell the PM; the other answers count.

Then, for each decision:

- **The spec is right:** the gap goes onto a list for the devs, ready to copy: what is expected, what the product does instead, and here also the place in the code, all as `open` prints them under `With the devs`. Something beyond the spec that has to go also becomes an entry of the out-of-scope list, as [the out-of-scope rules](out-of-scope.md) say, and you generate the spec and its tests as the next line says, so that a test covers it from now on
- **The build is right, or a question is answered:** a decision in the module file it belongs to, in the PM's words. After the last one generate the spec and its tests once, as "Inside the solo build" in [the spec generation](../skills/spec-generate/SKILL.md) says.

Run `open` again, write the progress line again with the new numbers, and name the next step.

(Adapted from spec-kit `converge`: checking the code against what was promised, and not taking a note that says "done" for a proof.)
