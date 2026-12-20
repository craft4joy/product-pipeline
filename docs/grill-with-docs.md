# grill-with-docs

## What it does

Interviews you on a feature's open decision tickets, round by round, after reading what the pipeline already knows about the topic (glossary, product rules, earlier decisions, tech-documentation). When you confirm that you share the same understanding, it writes the records: the answers, the reasons, the out-of-scope entries and the map.

## When to use it

- A feature has open decision tickets and you want them settled
- You want the questions asked with the neighbouring features' decisions in view
- To chart the map first, use `wayfinder`; to turn settled decisions into a spec, use `to-spec`; for a plain interview with no records, use `grilling`

## Common questions

**Why does it write nothing during the interview?**
Records are written once, after you confirm the shared understanding. A correction reopens the questions and nothing is written.

**Why was a decision ticket I named skipped?**
It is blocked, already claimed or already closed. The skill names which and why.

**Why is no rank asked?**
Only you rank, in your own words in a reply; the default is `must`.

**Why did it not ask me a fact?**
Facts are looked up in the records, the tech-documentation and the code; only decisions are asked.

## It's working if

- Each round shows what is already settled before it asks
- After you confirm, every settled decision ticket sits in `tickets/closed/` with its Answer, and its reason is in `reasons.md`
- The last line names the next step

## The practice behind it

Local name: Grill with docs. Established name: Ubiquitous Language, applied as a domain-driven design interview, as in Evans, [Domain-Driven Design](https://www.domainlanguage.com/ddd/) and Fowler, [UbiquitousLanguage](https://martinfowler.com/bliki/UbiquitousLanguage.html). Decisions with their reasons follow Nygard, [Documenting Architecture Decisions](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions). The skill is adapted from Matt Pocock's `grill-with-docs`.
