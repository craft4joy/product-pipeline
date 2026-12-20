# Spec rules

The rules every generated spec follows: the behaviour spec ([SPEC-TEMPLATE.md](SPEC-TEMPLATE.md)) and the interaction spec ([INTERACTION-TEMPLATE.md](INTERACTION-TEMPLATE.md)).

- Applied by `to-spec` when it writes; checked by `check quality`
- A team's own spec rules: [Team rules](#team-rules)

## Records

- Rendered from the records only; a section the records do not fill gets `_(nothing on record yet)_`, never invented content
- Current state only: what holds now, stated as fact; no history of how it came about, no decision ticket numbers
- Decision ids are the one trace kept on a rule: a plain tag `(D-23)`, without a link
- Reasons are not restated; the id leads to them
- Glossary terms exactly as `GLOSSARY.md` defines them; no synonyms; in copied fact or link wording a bare `ticket` naming a decision ticket becomes `decision ticket`
- Affirmative sections hold what is built; every "not doing X" is in Out of Scope only

## Formatting

- Bullets over prose, one clause per bullet
- A table for cases; Mermaid for a flow
- An optional section without content is left out, heading included
- Dense conditional content is where this slips first: one condition per row or bullet, never a sentence with three "if"

## Requirement ranking

MoSCoW. The rank says what is left out first when time or people run short, so the scope already holds that answer before anyone has to cut.

- Purpose: the PM draws up the best solution, not the one that might fit the time. Nothing is trimmed while specifying because resources could be short; it is ranked instead
- The cut order is fixed by the ranks: could first, then should; a must is never cut, only the whole feature is moved

| Rank | Label | Meaning |
|---|---|---|
| must | none | the feature is not done without it; the default |
| should | `(should)` | part of the best solution; left out only after every could, and only by a decision |
| could | `(could)` | part of the best solution; the first to be left out when resources are short |
| won't | not a label | ruled out of this feature: an `out-of-scope.md` entry, rendered under Out of Scope only |

- Only the PM ranks; `to-spec` never guesses a rank and never changes one
- Home: the line `Rank: should` or `Rank: could` in the decision's part of the Answer ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Answer"); no line → must
- must is never labelled
- The label stands before the id, `(should) (D-23)`, on every rendering of that decision: behaviour rule, user story, acceptance scenario, interaction spec line
- A must never depends on a should or a could: if it would not work without the lower-ranked rule, that rule is a must too
- A rank is not a build order and not a promise; it is the order of leaving out
- Leaving a should or a could out is a decision like any other: a decision ticket, the rule goes to `out-of-scope.md` (`not done`, or `deferred` to an idea), the spec is regenerated, and the changelog records it when the changelog rules apply. Nothing is dropped silently
- Changing a rank is a decision too, with its reason

## Functional boundary

A spec stops where the build begins.

| Belongs in a spec | Does not |
|---|---|
| what a user, or a system outside the product, can observe | data model, table and field names |
| capabilities, rules, limits, defaults | code, code paths, file names |
| who can see or do what | architecture, technical design |
| texts, numbers and states shown | names of internal jobs and services |
| timing a user notices ("within a minute") | how a result is computed inside |

- Reason: technical decisions stay with whoever builds
- A technical limit that a user can notice is written as the behaviour it causes, never as its cause
- A link into `prototypes/` or to a fact's source is no code path
- Where the user finds something and what a click does: in the interaction spec, when the feature has one

## Dependencies between features

- Only what lies outside this feature; never what was checked and ruled out
- Named by feature id
- Neither side is fixed to ship first → stated as depending on delivery order, never as a blocker:
  - Whichever ships first builds the shared behaviour in its basic form
  - The other integrates with it when it lands
  - Neither waits for the other
- Both cases are written out: what this feature does when the other is there, and when it is not yet

## Language

- One language for the whole spec: headings, labels, table cells, every sentence
- It is the language of `GLOSSARY.md`; without a glossary, that of the map's Destination
- Text of the user interface in another language never stands in running text, not for one button label
- An exact text in another language is needed (so whoever builds can match a term to the screen) → the spec's `UI wording` section: one row per term, the term as the spec uses it, then the text as the product shows it
- That table is the one place where the other language appears; the body uses the spec's term only

## Spec weight

How much the spec carries. Home: the map's `Spec weight:` line ([../wayfinder/MAP-FORMAT.md](../wayfinder/MAP-FORMAT.md)); only the PM sets it.

| Weight | Holds |
|---|---|
| `full` (default) | every section of the template; the interaction spec when the map requires one |
| `light` | Goal, Glossary terms used, UI wording, Behaviour rules, Permissions, Acceptance scenarios, Out of Scope, Dependencies, Assumptions, Known gaps |

- `light` only on the PM's word, for a feature whose screens and click paths the build shows
- A light spec has no User stories, no Flows, no Prototypes section, and no interaction spec, whatever the map's `Interaction spec:` line says
- A light spec says so in its header (SPEC-TEMPLATE.md)
- A spec generated while decision tickets are open or claimed says so in its header: `Built from N of M decisions` (N settled, M every decision ticket of the feature), the open ones named; no line when none is open. A settled ticket is `resolved` or `out-of-scope`
- Every other rule of this file holds for a light spec too: ranking, boundary, language, at least one acceptance scenario per behaviour rule
- Always `full`, whatever the map says; a feature that changes:
  - money charged or paid
  - who can see or do what
  - existing data: moved, converted or deleted
  - behaviour another product part, or a system outside the product, relies on
- `light` on the map where it is not allowed → `to-spec` writes `full` and names the cause in one line

## Interaction spec

- A second generated file, the user-interaction view of the same decisions: template and rules in [INTERACTION-TEMPLATE.md](INTERACTION-TEMPLATE.md)
- Required when the feature changes what a user sees or does in a user interface
- Decided per feature; home: the map's `Interaction spec:` line ([../wayfinder/MAP-FORMAT.md](../wayfinder/MAP-FORMAT.md))
- Not written for a feature without a user interface, and not for a light spec

## Team rules

A team's own spec rules live in the product repo, never in this file.

- Home: `rules/spec.md`, in the product rule format ([../domain-modeling/RULE-FORMAT.md](../domain-modeling/RULE-FORMAT.md)), listed in `rules/README.md` like every rule file
- Read by `to-spec` and by `check quality` on every run, whatever the topics of the feature's decisions, in addition to this file
- What goes there: a section or statement every spec must hold when a condition applies; a further case that is always `full`; another spec language; other rank labels
- Where a team rule and this file disagree on ranking, language, weight or required content, the team rule holds; the rules under [Records](#records) are fixed
- A team rule asks for content the records do not hold → `to-spec` writes `_(nothing on record yet)_` in that place and names it in its findings; `check quality` grades it
- A decision that leaves a team rule aside on purpose records `Deviates:`, as for any rule

Example, in a team that sells subscriptions to clubs:

```markdown
# Spec

## Texts on an invoice

A spec that changes a text on an invoice quotes the new text in full and names who approved it.

- Reason: an invoice is a legal document; a text described in other words gets built in other words
- Source: F-12 D-5
- Since: 2026-12-10
```
