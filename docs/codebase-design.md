# codebase-design

## What it does

Gives the agent one shared vocabulary for designing deep modules: module, interface, depth, seam, adapter, leverage, locality. It also holds two guides: how to deepen a cluster of shallow modules given its dependencies, and how to get several radically different interfaces designed in parallel and compared. It is a reference; it writes nothing.

## When to use it

- You are shaping a module's interface, deciding where a seam goes, or making code easier to test
- Another skill (`tdd`, `improve-codebase-architecture`, `diagnosing-bugs`) needs the shared terms
- To scan a whole codebase for deepening opportunities, use `improve-codebase-architecture` instead

## Common questions

**Does it change my code?**
No. It gives vocabulary and guides; the calling skill or you make the change.

**Does it need `write-code`?**
Only the code-writing skills that call it do. Reading the vocabulary during design talk needs nothing.

**Why "seam" and not "boundary"?**
"Boundary" is already taken by the bounded context of domain-driven design.

## It's working if

- The answer uses the glossary terms and not "component", "service" or "API" in their place
- The skill ends by pointing back to its caller or naming the guide that fits
- No file changed

## The practice behind it

Deep modules, from Ousterhout, [A Philosophy of Software Design](https://web.stanford.edu/~ouster/cgi-bin/book.php), with the seam from Feathers, [Working Effectively with Legacy Code](https://www.oreilly.com/library/view/working-effectively-with/0131177052/). Locally named "deep modules"; established names "deep modules" and "seams".
