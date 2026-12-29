# Domain rules

How a step reads and uses what is known about the product. A workspace may hold its own copy of this file, `docs/agents/domain.md`; where it does, the copy is the one to follow.

`<plugin>` is the folder of the Product Pipeline plugin, `<workspace>` the PM's workspace. A path that starts with `references/` lies in the plugin.

## Before exploring, read these

1. **Before you suggest or ask anything, the constitution:** the product glossary, the core principles and the interaction principles, on every level, and the other constitution parts your step needs. Run `node <plugin>/scripts/constitution.ts read <workspace> --feature <feature folder> --parts <names>`, with the names from the table below
   - Outside a feature, leave `--feature` out
   - During a build and a round of changes, add `--product <worktree>`, with the worktree of the docs home: it holds more than the normal folder
   - Read the whole output. What it prints under `# Changed below you` comes only this once
   - It does not print two files. `REJECTED.md`, in `docs/constitution/` of the docs home and in the feature folder's `constitution/product/`: read it before you propose an entry. `EXCEPTIONS.md`, next to it: read it before you judge code against a global entry
   - It fails, or Node 24.2 or later is missing: read the files yourself, in `docs/constitution/` of the docs home and `constitution/` of the feature folder. Say so in one line, which names the global constitution as not read when one is connected
2. **Then the docs tree:** `docs/behaviour/` in the docs home, with its reasons and added values. The docs tree is never changed by hand, also not when the PM asks for one sentence: a feature changes it, so offer to open one
3. **The code:** only after the PM agrees. When the docs tree does not answer a question, ask the PM, and suggest looking it up in the code. Only onboarding, the plan step, the build, the constitution check, the checks against the spec and the creating of missing tests read the code without asking; onboarding builds the docs tree from it

| Step | `--parts` |
|---|---|
| Capability map, module sessions | `core-principles,interaction-principles,glossary,spec-template`, and `,design-system` when the feature changes something the user sees |
| Spec generation with its tests, AI review, the checks against the spec, and a step that proposes, adds or changes an entry | `all` |
| Plan, build and its review, round of changes | `core-principles,interaction-principles,glossary,design-system,coding-standards,workflow` |
| Release | `core-principles,interaction-principles,glossary,workflow` |
| Every other step | leave `--parts` out: it prints the first three |

Cloned external sources, in `repos/` or in their folder outside: read without asking. A link: only after the PM agrees.

If any of these don't exist, **proceed silently**. Pass over a missing constitution part or level in silence; a global constitution that can't be read was named at the start of the session, so go on without it.

The docs home is the repo with `docs-home: true` in `pipeline.yaml`. A step that needs it stops when there is none (say that a code-writing repo is needed) or when its folder is missing (say so), and names `/setup`. It never guesses a repo. The broad step goes on without it. `node <plugin>/skills/setup/scripts/repos.mjs list <workspace>` prints the folder of each repo, also of one outside the workspace.

Do not read past feature folders; what they decided is in the docs tree.

## What counts

Where two levels say something about the same point, the more specific one counts: feature over product, product over global. The command marks what does not count, `(overruled by …)` or `(removed by the feature)`; follow everything without a mark.

- An entry of this feature counts in it at once, also one `(for all products)`
- `removed:` means that the entry or term no longer holds
- **`# Changed below you`:** a global entry that this feature overrules is new or changed. Say this first in your next message, with both texts, and ask whether to keep the feature's entry or to drop it and follow the global one. Between the first task of a build and the choices: with the choices. Dropped: as "Taking back a change" in `references/feature-constitution.md` says
- **`# Other open features`:** each line is an entry of another open feature. It does not count here
  - It matters for what is planned: say in one line which feature holds it and that it is not merged yet, and ask whether this feature follows it already. Follow it only after the PM says so. A line that does not matter: say nothing about it
  - Then run `node <plugin>/scripts/feature-constitution.ts told <feature folder> <other feature ID> '<name>'`, with the ID and the name as the line has them, so that it comes only once
  - The PM follows it: copy the entry into this feature's constitution, into the folder of the same level, as "Save" in `references/feature-constitution.md` says

## Use the glossary's vocabulary

- Use a term as the product glossary defines it, instead of explaining again what it means
- Do not use a word from a term's `_Avoid_` list for what the term names; use the term
- This also holds for your own text: chat, module files, files in the workspace
- When you meet a new or ambiguous term, propose it to the PM: the term, a definition of one or two sentences, and the words to avoid. Propose only terms whose meaning is not obvious
- Add a term only after the PM confirms it, and then right away: into the feature constitution, never into the normal folder of the repo. `references/feature-constitution.md` says how
- A new, changed or removed term or entry needs a feature. Outside one, say so and offer to note it as an idea. Only the onboarding writes its terms straight into the product glossary

## Use what is known

- A question the knowledge answers with confidence is not asked. State it as an assumption; the PM can correct it. What the PM already decided in this feature is not repeated as one
- An assumption names its source in words only when it comes from a constitution entry, then with its level, as in "from the global core principle …", or from the reason of an existing behaviour; state every other one plainly
- What the knowledge cannot answer is the AI's call, a call that matters most or a question, as the step says
- A constitution entry always applies. A behaviour or a place in the code may deviate from it only with the PM's explicit agreement, recorded as an exception, as "Exceptions" in `references/feature-constitution.md` says
- The PM asks what the spec generation, an AI review or a check cost: answer as `references/check-costs.md` says
- When the PM describes how something works and the docs tree says otherwise, name both in the same reply

(Adapted from mattpocock `setup-matt-pocock-skills` `domain.md`.)
