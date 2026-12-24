# Domain rules

How a step reads and uses what is known about the product. A workspace may hold its own copy of this file, `docs/agents/domain.md`; where it does, the copy is the one to follow.

## Before exploring, read these

In the product's docs home, the code repo that holds `docs/`:

1. **Always:** the product glossary, `docs/GLOSSARY.md`
2. **Before you suggest or ask anything:** the docs tree, `docs/behaviour/`, with its reasons and added values, and the rules, `docs/rules/`
   - With the glossary and the rules, in a feature: the feature's own `terms.md` and `rules/` in its feature folder. Where both hold the same term or rule: the feature's counts
   - `removed:`, `Removed.` or `Replaced by:` there means that the term or rule no longer holds
3. **The code:** only after the PM agrees. When the docs tree does not answer a question, ask the PM, and suggest looking it up in the code. Only onboarding, the plan step and the build read the code without asking; onboarding builds the docs tree from it

Cloned external sources in `repos/`: read without asking. A link: only after the PM agrees.

If any of these don't exist, **proceed silently**. Don't flag their absence.

The docs home is the repo with `docs-home: true` in `pipeline.yaml`. A step that needs it stops when there is none (say that a code-writing repo is needed) or when its folder is missing (say so), and names `/setup`. It never guesses a repo. The broad step goes on without it.

Do not read past feature folders; what they decided is in the docs tree.

## Use the glossary's vocabulary

- Use a term as the product glossary defines it, instead of explaining again what it means
- Do not use a word from a term's `_Avoid_` list for what the term names; use the term
- This also holds for your own text: chat, module files, files in the workspace
- When you meet a new or ambiguous term, propose it to the PM: the term, a definition of one or two sentences, and the words to avoid. Propose only terms whose meaning is not obvious
- Add a term only after the PM confirms it, and then right away: into `terms.md` in the feature folder, never into the normal folder of the repo. The plugin's `references/feature-knowledge.md` says how
- A new, changed or removed term or rule needs a feature. Outside one, say so and offer to note it as an idea. Only the onboarding writes its terms straight into the product glossary

## Use what is known

- A question the knowledge answers with confidence is not asked. State it as an assumption; the PM can correct it. What the PM already decided in this feature is not repeated as one
- An assumption names its source in words only when it comes from a rule or from the reason of an existing behaviour; state every other one plainly
- What the knowledge cannot answer is the AI's call, a call that matters most or a question, as the step says
- A rule always applies. A behaviour may deviate from it only with the PM's explicit agreement, recorded as an exception with that behaviour
- When the PM describes how something works and the docs tree says otherwise, name both in the same reply

(Adapted from mattpocock `setup-matt-pocock-skills` `domain.md`.)
