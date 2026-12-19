# improve-codebase-architecture

## What it does

Scans the code repo for places where shallow modules make the code hard to change or test, and shows the candidates as a visual HTML report with a before and after picture for each. After you pick one, it walks you through the design in a grilling session and records new terms in the glossary.

## When to use it

- You want to know where the architecture is shallow, or what to refactor to make code easier to test
- You have a module, subsystem or pain point in mind and want it looked at first
- To design the interface of one module you already chose, use `codebase-design`

## Common questions

**Does it change my code?**
No. It writes the report to your temp folder, not into the repo. Only the glossary and decision hand-offs follow, and only after you pick a candidate.

**Does it work with only the write-code plugin installed?**
No. It calls `grilling` and `domain-modeling` from the planning plugin, so both plugins must be installed.

**Which repo does it scan?**
The `write-code.repo` checkout of the profile. With none set it says so and stops.

## It's working if

- A report file opens, and its absolute path is told to you
- Each candidate has files, problem, solution, benefits, a before and after picture and a strength badge
- The report ends with a top recommendation, and the agent asks which candidate to explore
- No file landed in the code repo

## The practice behind it

Deep modules, from Ousterhout, [A Philosophy of Software Design](https://web.stanford.edu/~ouster/cgi-bin/book.php), with the seam from Feathers, [Working Effectively with Legacy Code](https://www.oreilly.com/library/view/working-effectively-with/0131177052/). Locally named "deep modules"; established names "deep modules" and "seams".
