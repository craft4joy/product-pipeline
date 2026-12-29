---
name: domain-modeling
description: Sharpen the product glossary while you talk with the PM. Use when a term is argued in the broad step, the capability map, a module session or the onboarding, or when a constitution's GLOSSARY.md is written or edited.
---

# Domain Modeling

Actively sharpen the product's terms as you design. This is the *active* discipline: challenging terms, inventing edge-case scenarios, and writing a term down the moment the PM confirms it. (Merely *reading* the product glossary is not this skill: that's a one-line habit any skill can do. This skill is for when you argue terms with the PM.)

The product glossary is `docs/constitution/GLOSSARY.md` in the product's docs home, one of the constitution parts. Terms that mean the same in all products stand in the glossary of the global constitution. In a feature, new, changed and removed terms stand in the feature folder: `constitution/product/GLOSSARY.md`, or `constitution/global/GLOSSARY.md` when they are for all products. Create these files lazily: only when the first term is confirmed.

Read them all together, as [the domain rules](../../references/domain.md) say. Where two hold the same term, the feature's counts over the product's, and the product's over the global one.

## During the session

The habit also covers your own text: chat, module files and files in the workspace.

### Challenge against the glossary

When the PM uses a term that conflicts with the product glossary, or a word from a term's `_Avoid_` list, call it out immediately. "The glossary calls that a Module, not a `round`. Do you mean a Module?" Then use the term.

- Once per word per session
- If the PM means a different thing on purpose, it is a new term: propose it, and do not call the word out again

### Sharpen fuzzy language

When the PM uses a word that could name two terms and the context leaves both readings open, ask for the precise one in one short question. "You're saying 'the docs': do you mean the docs tree or the product glossary?"

- Once per word per session
- When the context settles it, don't ask; use the precise term in your own text

### Discuss concrete scenarios

When domain relationships are being discussed, stress-test them with specific scenarios. Invent scenarios that probe edge cases and force the user to be precise about the boundaries between concepts.

Test every new term this way before the PM confirms it.

### Cross-reference with the docs tree

When the PM states how something works, check whether the docs tree agrees. If you find a contradiction, surface it in the same reply: "The docs tree says a closed feature stays unchanged, but you just said it can be edited. Which is right?" Compare with the docs tree, not with the code; read the code only after the PM agrees, or where the domain rules let your step read it without asking.

### Update the glossary inline

When the PM confirms a term, write it into the feature folder right there, as "Save" in [the feature constitution](../../references/feature-constitution.md) says. Don't batch these up: capture them as they happen. Before the PM confirms, nothing is written. Use the format in [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md).

In a feature a term is proposed, compared and answered like every constitution entry, with its reach when there is a global constitution, as [entries on the spot](../../references/entries-on-the-spot.md) says from "The question" on.

The onboarding has no feature: it writes its terms into `docs/constitution/GLOSSARY.md`. In any other case without a feature, say that a term needs one, and offer to note it as an idea.

The product glossary is totally devoid of implementation and process details. Do not treat it as a spec, a scratch pad, or a repository for implementation decisions. It is a glossary and nothing else.

(Adapted from mattpocock `domain-modeling`.)
