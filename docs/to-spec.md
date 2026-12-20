# to-spec

## What it does

Writes a feature's spec from its records: the map, the resolved decision tickets, the reasons, the out-of-scope entries and the glossary. It regenerates the whole file each time, adds an interaction spec when the map asks for one and a changelog entry when one is due, then has the result checked by a fresh reader. You get the spec files, the changelog entry and the decision tickets of whatever the check found.

## When to use it

- Decisions were resolved or changed and the spec has to match them
- A spec has to be generated for the first time
- To change what the spec says, file a decision ticket with `wayfinder` and resolve it with `grill-with-docs`; never edit the spec by hand

## Common questions

**What if I give no feature id?**
It infers the feature, says so in its first line, and asks once only when several features fit. An id with no feature folder is named and nothing is written.

**Why is something we discussed missing from the spec?**
Only recorded decisions count. What was said but not recorded is not in the spec.

**Why did it ask me a question?**
The changelog entry needs a line (reversible, reach, what builders must do) that no decision records. It asks for exactly that.

**Can I regenerate a frozen spec?**
It asks the frozen question first and regenerates only on a yes.

## It's working if

- `<ID>-spec.md` starts with a `Generated` stamp and every behaviour rule ends on a decision id
- A changelog entry carries the same stamp, when one was due
- Findings of the check are decision tickets, not chat remarks
- The last line names the next step

## The practice behind it

Local name: specification by example from the records. Established name: Specification by Example, with the check by a second model as writer/reviewer, as in Adzic, [Specification by Example](https://gojko.net/books/specification-by-example/) and Anthropic, [Claude Code best practices](https://code.claude.com/docs/en/best-practices). The skill is rewritten from Matt Pocock's `to-spec` skill.
