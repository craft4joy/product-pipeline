# The practices behind the pipeline

**What is it based on?** On known methods of product and software teams. Most have been used for years; those for working with AI are newer. This list names each one, its author or a good description of it, and what it does for you.

| In the pipeline | Known as | Source | What it does for you | Capability |
|---|---|---|---|---|
| Problem and direction first, details later | Double Diamond: open up, then narrow down | Design Council, [The Double Diamond](https://www.designcouncil.org.uk/our-resources/the-double-diamond/) | You don't specify the wrong solution well | [Broad step](../behaviour/broad-step.md) |
| One module after the other | Working in small batches | DORA, [Working in small batches](https://dora.dev/capabilities/working-in-small-batches/) | You settle details in small pieces without losing the whole | [Capability map and modules](../behaviour/capability-map-and-modules.md) |
| The spec comes before the code | Spec-driven development | Described by GitHub, [Spec Kit](https://github.com/github/spec-kit) | The behaviour is agreed before anybody builds it | [Spec generation](../behaviour/spec-generation.md) |
| The spec is generated from your decisions | DRY: every fact in one place only | Hunt and Thomas, [The Pragmatic Programmer](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/) | The spec always says what you decided | [Spec generation](../behaviour/spec-generation.md) |
| Decisions kept with their why | Decision records | Michael Nygard, [Documenting Architecture Decisions](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions) | You can look up why something is the way it is | [Knowledge and rules](../behaviour/knowledge-and-rules.md) |
| The docs tree, kept up to date by each feature | Living documentation | Gojko Adzic, [Specification by Example](https://gojko.net/books/specification-by-example/) | The description of your product stays up to date | [Docs tree](../behaviour/docs-tree.md) |
| The docs tree lies next to the code | Docs as code | Write the Docs, [Docs as Code](https://www.writethedocs.org/guide/docs-as-code/) | Devs review a change of the description like a change of the code | [Docs tree](../behaviour/docs-tree.md) |
| The product glossary | Ubiquitous language | Eric Evans, explained by Martin Fowler, [Ubiquitous Language](https://martinfowler.com/bliki/UbiquitousLanguage.html) | You, your devs and the AI mean the same thing by the same word | [Glossary](../behaviour/glossary.md) |
| What a new session needs lies in files, not in the chat | Context engineering | Described by Anthropic, [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | You can stop at any time and go on another day | [Feature folders](../behaviour/feature-folders.md) |
| The spec is read by reviewers who didn't write it | Writer and reviewer | Anthropic, [Claude Code best practices](https://code.claude.com/docs/en/best-practices) | Gaps show before your devs find them | [AI review](../behaviour/ai-review.md) |
| The AI stops before what can't be undone | Human in the loop | Described by OpenAI, [A practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) | Risky steps stay your decision | [Solo build](../behaviour/solo-build.md) |
| The test is written before the code | Test-driven development | Kent Beck, [Test-Driven Development: By Example](https://www.oreilly.com/library/view/test-driven-development/0321146530/) | What the AI builds is proven, not only claimed | [Solo build](../behaviour/solo-build.md) |
| Work on a branch, taken over by a merge request | GitHub flow | GitHub, [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow) | Nothing reaches your product before a person agrees | [Solo build](../behaviour/solo-build.md) |
| The guards of the workspace | Least privilege | Saltzer and Schroeder, [The Protection of Information in Computer Systems](https://www.cs.virginia.edu/~evans/cs551/saltzer/) | The AI's file tools stay inside your workspace | [Workspace setup](../behaviour/workspace-setup.md) |

The last column leads to the document that says exactly how the pipeline does it.

## What is our own

The practices are not ours; the selection is. Most collections of AI skills are made for developers. This one is put together for product managers: which practices help to think a feature through and decide, in which order, and in words that need no code.

Our own is also how three of them work together: decisions with their why, living documentation, and rules you confirm. Together they make the knowledge grow with each feature, as [Why it is built this way](why-it-is-built-this-way.md#how-the-knowledge-grows) shows.

## Where the skills come from

Most skills are taken over from three open collections and adapted for PMs:

- [agent-skills](https://github.com/addyosmani/agent-skills) by Addy Osmani: among others the interview, the refinement of an idea and the capability map
- [superpowers](https://github.com/obra/superpowers) by Jesse Vincent: among others brainstorming, the plan and the build
- [mattpocock/skills](https://github.com/mattpocock/skills) by Matt Pocock: among others the setup, the work with the glossary and `/wait-what`

What was changed in each, and why: [UPSTREAM.md](../../UPSTREAM.md).
