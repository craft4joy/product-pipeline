# The practices behind the pipeline

**What is it based on?** On known methods of product and software teams. Most have been used for years; those for working with AI are newer. This list names each one, its author or a good description of it, and what it does for you.

| In the pipeline | Known as | Source | What it does for you | Capability |
|---|---|---|---|---|
| Problem and direction first, details later | Double Diamond | Design Council, [The Double Diamond](https://www.designcouncil.org.uk/our-resources/the-double-diamond/) | You don't specify the wrong solution well | [Broad step](../behaviour/broad-step.md) |
| One module after the other | Working in small batches | DORA, [Working in small batches](https://dora.dev/capabilities/working-in-small-batches/) | You settle details in small pieces without losing the whole | [Capability map and modules](../behaviour/capability-map-and-modules.md) |
| The spec comes before the code | Spec-driven development | Described by GitHub, [Spec Kit](https://github.com/github/spec-kit) | The behaviour is agreed before anybody builds it | [Spec generation](../behaviour/spec-generation.md) |
| The spec is generated from your decisions | DRY: every fact in one place only | Hunt and Thomas, [The Pragmatic Programmer](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/) | You change a decision in one place, and the spec is generated from it again | [Spec generation](../behaviour/spec-generation.md) |
| Decisions kept with their why | Decision records | Michael Nygard, [Documenting Architecture Decisions](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions) | You can look up why something is the way it is | [Knowledge and rules](../behaviour/knowledge-and-rules.md) |
| The docs tree, changed by each feature | Living documentation | Gojko Adzic, [Specification by Example](https://gojko.net/books/specification-by-example/) | The description of your product grows with each feature you build with the pipeline | [Docs tree](../behaviour/docs-tree.md) |
| The docs tree lies next to the code | Docs as code | Write the Docs, [Docs as Code](https://www.writethedocs.org/guide/docs-as-code/) | Devs review a change of the description like a change of the code | [Docs tree](../behaviour/docs-tree.md) |
| The product glossary | Ubiquitous language | Eric Evans, explained by Martin Fowler, [Ubiquitous Language](https://martinfowler.com/bliki/UbiquitousLanguage.html) | You, your devs and the AI mean the same thing by the same word | [Glossary](../behaviour/glossary.md) |
| Look, components, voice and tone in one readable file | DESIGN.md | Google, [DESIGN.md](https://github.com/google-labs-code/design.md/blob/main/docs/spec.md), a young format | The AI builds screens that look and sound like your product | [Design system](../behaviour/design-system.md) |
| Colours, sizes and fonts have names | Design tokens | Design Tokens Community Group at the W3C, [Design Tokens Specification](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/) | A colour is changed in one place, and other tools can read it | [Design system](../behaviour/design-system.md) |
| The interaction principles stand under seven headings | ISO 9241-110, interaction principles | ISO, explained by usability.de, [Interaction Principles](https://www.usability.de/en/usability-user-experience/glossary/interaction-principles.html) | You see which side of using your product you have settled, and which not | [Constitution](../behaviour/constitution.md) |
| A core principle can say what wins, as in "simple even over complete" | "Even over" principles | Described by Matt Ström-Awn, [What makes a good design principle?](https://mattstromawn.com/writing/principles/) | A principle helps to decide between two good things | [Constitution](../behaviour/constitution.md) |
| What a new session needs lies in files, not in the chat | Context engineering | Described by Anthropic, [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | You can stop at any time and go on another day | [Feature folders](../behaviour/feature-folders.md) |
| The spec is read by reviewers who didn't write it | Independent reviewer | Anthropic, [Claude Code best practices](https://code.claude.com/docs/en/best-practices) | Gaps show before your devs find them | [AI review](../behaviour/ai-review.md) |
| The build stops before what can't be undone | Human in the loop | Described by OpenAI, [A practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) | Risky steps stay your decision | [Solo build](../behaviour/solo-build.md) |
| The test is written before the code | Test-driven development | Kent Beck, [Canon TDD](https://tidyfirst.substack.com/p/canon-tdd), a short version of the book | Each piece the AI builds has a test that failed before and passes now | [Solo build](../behaviour/solo-build.md) |
| Whoever checks the result is not the one who built it | Independence of testing | ISTQB, [Foundation Level Syllabus](https://astqb.org/1-5-essential-skills-and-good-practices-in-testing/), section 1.5.3 | What the builder misunderstood is found before you or your users find it | [Check against the spec](../behaviour/check-against-the-spec.md) |
| The tests come from the spec, not from the code | Black-box testing | ISTQB, [Foundation Level Syllabus](https://isqi.org/media/f8/d5/f1/1793027445/ISTQB_CTFL_Syllabus_v4.0.1_en_.pdf), sections 2.2.2 and 4.2 | A passed test means that the product does what you agreed, not only that the code does what it does | [Check against the spec](../behaviour/check-against-the-spec.md) |
| All tests run in GitHub before a merge | Continuous integration | Addy Osmani, [`ci-cd-and-automation` of agent-skills](https://github.com/addyosmani/agent-skills) | A change that breaks something is noticed before it is in your product, also one made by hand | [Test run in GitHub](../behaviour/test-run-in-github.md) |
| Work on a branch, taken over by a merge request | GitHub flow | GitHub, [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow) | Nothing the AI builds reaches your product before a person agrees | [Solo build](../behaviour/solo-build.md) |
| The guards of the workspace | Least privilege | Saltzer and Schroeder, [The Protection of Information in Computer Systems](https://web.mit.edu/Saltzer/www/publications/protection/Basic.html) | The AI is kept from what no step needs, such as files outside your workspace or a force push | [Workspace setup](../behaviour/workspace-setup.md) |
| Ideas belong to an initiative, initiatives to an objective | Objectives and initiatives | ProdPad, [The backlog hierarchy problem](https://www.prodpad.com/blog/backlog-hierarchy-problem/) | You see what your ideas are about without reading each one | [Idea backlog](../behaviour/idea-backlog.md) |
| Initiatives stand in Next or Later | Now-Next-Later | Janna Bastow and Simon Cast, [the invention of the Now-Next-Later roadmap](https://www.prodpad.com/blog/invented-now-next-later-roadmap/) | You choose what comes next from a few, not from all | [Idea backlog](../behaviour/idea-backlog.md) |
| A few initiatives are compared with each other, without points | Prioritizing opportunities | Teresa Torres, [Prioritize opportunities, not solutions](https://www.producttalk.org/prioritize-opportunities/) | You choose within minutes, with a reason in words | [Idea backlog](../behaviour/idea-backlog.md) |
| What makes later features easier is a reason to go first | Weighted Shortest Job First (WSJF) | SAFe, described by Agility at Scale, [Epics](https://agility-at-scale.com/safe/lpm/epics/) | A small thing that helps everything after it is not overlooked | [Idea backlog](../behaviour/idea-backlog.md) |
| Parked ideas wait for a date or an event | Getting Things Done | David Allen, summarized by Erlend Hamberg, [GTD in 15 minutes](https://hamberg.no/gtd) | You write everything down, and see again only what can be used now | [Idea backlog](../behaviour/idea-backlog.md) |

The last column leads to the document that says exactly how the pipeline does it.

## What was taken over, and what was changed

So that you can check whether a method has moved on since, and whether our change is still a good one. "In part" and "summary" mean that the source says more than was read.

### Double Diamond

- Looked at: 2026-12-29, the page in full
- Taken over: understand the problem first, then look at several solutions and choose one
- Changed: the problem comes from an interview with you, not from talks with the people who have it. Trying out solutions at small scale is not part of it

### Working in small batches

- Looked at: 2026-12-29, in part: the reasons and how to split the work
- Taken over: small pieces that can be settled and corrected one by one
- Changed: DORA means small changes that are delivered within hours or days. Here the small pieces are your decisions; the feature is still delivered as a whole

### Spec-driven development

- Looked at: 2026-12-29, in part: the README, and the idea and its principles in its document on spec-driven development
- Taken over: the spec says what to build and why, then come the plan, the tasks and the code
- Changed: at Spec Kit the code follows from the spec again and again. Here the spec describes one change; once it is merged, the docs tree says what holds

### DRY: every fact in one place only

- Looked at: 2026-12-29, not the book itself: the guidelines drawn from it in [agent-rules-books](https://github.com/ciembor/agent-rules-books)
- Taken over: knowledge has one place that counts, and what can be generated from it is generated
- Changed: used for decisions and texts, not only for code

### Decision records

- Looked at: 2026-12-29, in full
- Taken over: short texts next to the code that keep the reason for a decision
- Changed: for what the product does, not only for its architecture. There is no numbered record per decision: the reason stands with the behaviour or the entry. A replaced one is deleted, while Nygard keeps it and marks it as superseded; here the old one is found in the history of the repo

### Living documentation

- Looked at: 2026-12-29, in part: the page of the book and what its [first chapter](https://manning-content.s3.amazonaws.com/download/0/e31349c-e7f9-457d-834d-3a29e71e9136/adzic_ch01.pdf) says about living documentation
- Taken over: one description of what the product does, easier to read than code, that each change extends
- Changed: at Adzic the description consists of examples that run as tests, so it shows when it no longer fits the product. The docs tree is text, and its tests lie next to it: a check compares them with the code when you ask for it, and the ones a computer runs are run with every build and in GitHub

### Docs as code

- Looked at: 2026-12-29, in full
- Taken over: plain text, version control and the same review as for the code
- Changed: the texts are written by the AI from your decisions, not by writers and devs

### Ubiquitous language

- Looked at: 2026-12-29, Fowler's text in full; of Evans' book only the guidelines drawn from it in [agent-rules-books](https://github.com/ciembor/agent-rules-books)
- Taken over: one word for one thing, used in talks and texts, and sharpened as you learn
- Changed: for Evans the words come from the model in the code and change together with it. Here you confirm each word, and the code is not renamed by itself

### DESIGN.md

- Looked at: 2026-12-29, in part: the purpose, the tokens and their schema; the format is still marked as alpha
- Taken over: one file that people and AIs can read, with prose and exact values
- Changed: what the format has no section for, such as navigation or icons, gets one of its own. The tokens are kept in the W3C format

### Design tokens

- Looked at: 2026-12-29, the announcement of the first stable version in full, not the specification
- Taken over: names instead of fixed values, in a format that does not belong to one tool
- Changed: nothing

### ISO 9241-110, interaction principles

- Looked at: 2026-12-29, a short summary that names the seven principles; the standard itself costs money and was not read
- Taken over: the names of the seven principles
- Changed: they only sort your own principles. What the standard asks for under each is not checked

### "Even over" principles

- Looked at: 2026-12-29, in full
- Taken over: the form "A even over B", where B is something good as well
- Changed: only one possible form; a principle can also be a plain sentence

### Context engineering

- Looked at: 2026-12-29, in full
- Taken over: notes outside the chat, and each step reads only what it needs
- Changed: the files are made for you as well: they hold your decisions, not only the AI's notes

### Independent reviewer

- Looked at: 2026-12-29, in part: what it says about reviewers and separate sessions
- Taken over: a reviewer who has not seen how something came about
- Changed: used for the spec, before there is code, and with three reviewers who each look for something else

### Human in the loop

- Looked at: 2026-12-29, in part: the section on human intervention
- Taken over: a person decides about actions that are sensitive or can't be undone
- Changed: OpenAI also hands over after too many failed tries. The build skips such a task instead and tells you at the end

### Test-driven development

- Looked at: 2026-12-29, in part: the steps and the common mistakes. The page of the book could not be opened
- Taken over: a failing test first, then the code that makes it pass, then tidying up
- Changed: the plan names the tests of a task beforehand, while Beck writes one test at a time from a list that may change. Where a test makes no sense, the build leaves it out and says so

### Independence of testing

- Looked at: 2026-12-29, section 1.5.3 of the syllabus in full. Myers describes the same in *The Art of Software Testing*; of that book only quoted guidelines were read
- Taken over: somebody who did not build it finds other mistakes than the builder does. The builder still tests the own code while building
- Changed: ISTQB means people from the same team up to another company. Here it is another AI that did not build the code, which can still share blind spots with the builder. Where a session can't start another AI, the builder checks, and the message at the end says so

### Black-box testing

- Looked at: 2026-12-29, in part: what sections 2.2.2 and 4.2 of the syllabus say about it, not the single techniques
- Taken over: also called specification-based testing; what must come out is taken from the description of the behaviour, so a test still holds when the code behind it is rewritten
- Changed: where a computer can't run a test, an AI reads the code and judges it against the expected result. For behaviours from before there were tests, the docs tree takes the place of the spec

### Continuous integration

- Looked at: 2026-12-29, the skill in full
- Taken over: the tests run on every merge request and on the main branch, a failure blocks the merge, and what failed goes back to the AI
- Changed: its other checks, such as style and security, and its parts on deployment are left out. A failed test of speed does not block the merge. The AI explains a failure first, and you start the fix with a yes. The merge is blocked only on public repos, because GitHub asks for a paid plan on private ones

### GitHub flow

- Looked at: 2026-12-29, in part: from the branch to the merge
- Taken over: a branch for each change, a merge request, then the merge
- Changed: GitHub asks others for a review. Here an AI reviews, and you or your devs merge

### Least privilege

- Looked at: 2026-12-29, in part: the design principles
- Taken over: nobody gets more rights than the work needs
- Changed: the principle grants only what is needed. The guards work the other way round and block some known dangers, and you choose which. They limit accidents, but are no complete protection

### Objectives and initiatives

- Looked at: 2026-12-29, only as a detailed summary, also of the article on [converting a roadmap](https://www.prodpad.com/blog/convert-timeline-roadmap-to-now-next-later/), because the site blocks downloads
- Taken over: the three levels and their names; ideas compete only within their initiative; grouped by the problem, not by the part of the product
- Changed: about five to seven objectives instead of three to five, because the first real backlog had seven. An idea can have any size and can also be a problem, because you note whatever comes up

### Now-Next-Later

- Looked at: 2026-12-29, in part: only what search results show of it
- Taken over: Next and Later, for initiatives; Now are your open features
- Changed: at ProdPad the columns say how sure you are about something. Here they say when it is its turn, because a PM who works alone needs an order more than a forecast

### Prioritizing opportunities

- Looked at: 2026-12-29, in full, also the article on [opportunity solution trees](https://www.producttalk.org/opportunity-solution-trees/)
- Taken over: compare a few with each other, use no formula, and decide fast, because the choice can be changed
- Changed: one level of initiatives instead of a tree with many, to keep it simple. Torres starts from interviews with customers; here you start from your own ideas

### Weighted Shortest Job First (WSJF)

- Looked at: 2026-12-29, in part: grouping, size and the cost of waiting
- Taken over: that making other things possible is a value of its own
- Changed: no points and no division by size, because points need upkeep and look more exact than they are

### Getting Things Done

- Looked at: 2026-12-29, this summary and an article on the [tickler file](https://super-productivity.com/blog/gtd-tickler-file/) in full, not the book
- Taken over: write everything down, keep a list for someday, let things come back at their time, and look through it all now and then
- Changed: Allen reviews every week. Here you sort when you choose to, to keep the effort low

## What is our own

The practices are not ours; the selection is. The collections of AI skills this one builds on are made for developers. This one is put together for product managers: which practices help to think a feature through and decide, in which order, and in words that need no code.

Our own is also how three things work together: decisions with their why, a docs tree that grows with each feature, and a constitution you confirm entry by entry. Together they make the knowledge grow, as [Why it is built this way](why-it-is-built-this-way.md#how-the-knowledge-grows) shows.

In the idea backlog, these parts come from none of the methods we looked at:

- Parked ideas keep their initiative and come up again with it
- An initiative with only parked ideas is not shown
- At most five initiatives stand in Next
- Later is grouped by objective, without an order
- The AI does the grouping, and you correct it

## Where the skills come from

Most skills are taken over from three open collections and adapted for PMs:

- [agent-skills](https://github.com/addyosmani/agent-skills) by Addy Osmani: among others the interview, the refinement of an idea and the capability map
- [superpowers](https://github.com/obra/superpowers) by Jesse Vincent: among others brainstorming, the plan and the build
- [mattpocock/skills](https://github.com/mattpocock/skills) by Matt Pocock: among others the setup, the work with the glossary and `/wait-what`

What was changed in each, and why: [UPSTREAM.md](../../UPSTREAM.md).
