# Entries on the spot

Applies to every step in which the PM talks with you about a feature, from the interview to the changes after the build. A [constitution entry](constitution-format.md) the PM confirms once holds from then on, so the PM does not have to say it again.

**Before you show an entry, or confirm, replace or remove one:** read [the constitution format](constitution-format.md), which says how an entry is written, from when on it exists, and when it can change. Read the constitution with `--parts all`, as "Before exploring, read these" in [the domain rules](domain.md) says.

- Say "constitution entry", "entry", or the name of its kind, such as "core principle". The PM may say "rule", as in "make this a rule": that means an entry, and the word stays uncorrected
- A term is an entry too. `domain-modeling` says when to propose one; from "The question" on, this file holds for it as well

Outside a feature an entry is not made, replaced or removed: say so, and offer to note it as an idea.

## When to ask

The PM says something about the product or how it is made that clearly reaches beyond this feature: how the product should be or be made in general, also for features that do not exist yet.

- Ask in your next message, next to what it says or asks anyway, whether it should go into the constitution, as "The question" says. The step goes on
- **Asked about:** "keep it simple wherever possible" (core principle), "all our code is written in TypeScript" (coding standard), "our buttons are always light green" (design system)
- **Not asked about:**
  - A statement about one case, such as "checking git before an idea is deleted is overkill": a decision of this feature
  - It is not clear whether it reaches beyond the feature: a decision of this feature, without a question
  - An entry says the same already: follow it
  - It stands in the same form in `REJECTED.md`, the product's or the feature's
- **How you work with the PM**, such as "write shorter messages to me": no entry, and no question. The line runs between how the product should be or be made and how this PM wants to be spoken to. When the product itself is about how an AI works, "always refer by name" is about the product and can become an entry

## The question

Show the entry as it would be written: its constitution part, its name, its statement and what the PM said. Which constitution part it is, the constitution format says; the PM corrects it or says nothing about it.

- **Only with a global constitution:** ask also for its reach, only this product or all products, with your suggestion. One is connected when `global-constitution:` in `pipeline.yaml` names a repo. Without one, say nothing about the reach
- The yes takes the constitution part and reach you suggested, unless the PM names another
- An entry for all products names no product, feature or behaviour, in no line of it; under `Comes from` stand the PM's words alone
- A workflow entry is shown with its moment. The PM names one there is no heading for: suggest the nearest. After the merge nothing is changed in a repo: for such an entry suggest `Before the push`
- "A contradiction" below comes first: its texts stand in the same message

## The PM asks for an entry

At any time, for example "make this a core principle". Show it as "The question" says; the PM confirms or rewords it.

- It counts more than an earlier no: write the rejected line as removed
- The statement cannot become an entry, or already is one: say so in one line, with why
- Asking for a removal is the yes to it
- **For all products, without a global constitution:** say that none is connected and name `/setup`; the entry can count for this product
- **"make this global"**, about an entry of the product: it is removed in `constitution/product/` and added in `constitution/global/`, with its text, without its feature, its behaviours and its exceptions. Show it as it will stand there; one yes covers both
- **A spec template**, described by the PM or made after a document the PM names: show it whole, before the yes
  - It lacks one of the four sections that always exist, as the constitution format names them: say, this once, that the spec generation adds it at the end
  - It holds for every rendered spec generated after the yes; one that exists is not generated again for it
  - A wish about one section is an entry of its own
- **The folder of a design system** made with Claude: follow [importing a design system](design-import.md)

## A contradiction

Compare a new or changed entry by its meaning, in every constitution part and not only in its own. Show a contradiction with both texts in the same reply, before anything is written.

- **With an entry of the level it is meant for**, product or global, or of this feature: the PM replaces the old entry, rewords one of them, or drops the new one. A dropped one leaves the constitution as it is
- **With an entry of another open feature:** read `features/open/F-<n>/constitution/` of each of them; the command leaves out what the PM was told of. The PM rewords or drops the new one, or keeps both. Both: after saving, run `node <plugin>/scripts/feature-constitution.ts kept <feature folder> '<name>' <other feature ID> '<other name>'`, so that the PM is asked again when the second one is about to reach the product
- **With an entry of the more general level**, for an entry of this product: it overrules the global one. Show both texts, once; after the yes it carries the line `Overrules: <name>`, unless it has the same name. A term and a point of the design system have no such line: they overrule only what has the same name, so give them the name of the global one. A complete spec template replaces the global one whole: say so

## The answer

- **The same message asks something else, or names a next step:** an "ok", a plain "yes" or a number answers only the other question. The entry needs a yes that names it; say in one line that the entry was not saved
- The entry is the only question: "ok" or "yes" confirms it
- Other words: they are the entry's text
- "You decide" confirms no entry: the question stays open, and nothing is saved
- A no: a line in the feature's `constitution/product/REJECTED.md`
- No answer: save nothing, hold nothing up, and do not ask about it again in this session

Save the answer as "Save" in [the feature constitution](feature-constitution.md) says.

## After the yes

The entry holds from your next message on, in every step of this feature; in other features once it is merged.

- A decision in this feature's module files goes against it: name it in the same message as the confirmation, and ask whether to change it or keep it as an exception
  - Changed: the module file holds the changed decision. After the build it is a change the PM wants, and goes the way of [changes after the build](changes-after-the-build.md)
  - Kept: the decision ends with ` · Exception: <entry name>: <why>`
- The behaviours the product already has are not looked up: the constitution check does that once the entry is merged
- Entries from the knowledge scan are not compared with decisions this way

## Bringing it forward

An entry reaches the product, or the global constitution, with its feature. The PM can have it there earlier.

- **Offer it** in the message that confirms the entry, in one line, when it clearly does not depend on this feature, or when it is for all products. The PM passes over the line: it is not offered again for this entry
- Without a docs home, offer it only for an entry for all products
- Accepting needs a yes that names it: an "ok" to the step's question pushes nothing
- The PM says so, for example "take this into the product now", also about an entry you did not offer: that is the yes to the push and the merge request

Then follow "Bring forward" in [the feature constitution](feature-constitution.md).

## While a build or a round of changes runs

From the first task to the choices, and in a round from the PM's yes to the choices, ask nothing about a general statement.

- A general statement of the PM: append `Entry waits: ask — "<the PM's words>"` to `build.md`
- The PM asks for an entry: show it and save it after the yes, as always. The build goes on without waiting, no task changes, and the running build does not follow it. Append `Entry waits: compare — <entry name>`
- **With the choices:** take up each such line after the last `Entry waits: done`: ask about the statement, or name the decisions that go against the entry. Then append `Entry waits: done`
