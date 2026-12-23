# Glossary

Code: GLOS

Keeps one vocabulary per product, so every step uses the same terms for the same things.

### GLOS-1 Read first by every step that touches the domain
Every step that touches the domain (the broad step, the capability map and module sessions, spec generation, the AI review, the plan step, the build, the release, the onboarding, the skill `ideas`) reads the product glossary first. `ask-product-pipeline` does not touch the domain and does not read it.
Added value: specs, one-pagers and docs read consistently.

### GLOS-2 No product glossary is no blocker
If the product has no product glossary, the step carries on and does not mention that it is missing.

### GLOS-3 Term instead of explanation
A step uses a glossary term instead of explaining again what it means.
Reason: the same things were described again and again.

### GLOS-4 No avoided words
A step does not use a word from a term's avoid list for what the term names; it uses the term.
Added value: each product term means one thing, so a dev does not build the wrong concept.

### GLOS-5 New terms are proposed
When a step meets a new or ambiguous term, it proposes it to the PM: the term, a definition of one or two sentences, and the words to avoid.

### GLOS-6 Added right after the PM confirms
A term goes into the product glossary only after the PM confirms it, and then right away, never collected for later; until then the glossary stays unchanged. When there is no docs home to hold it, the step says so and names `setup`.
Added value: the vocabulary stays the PM's.
Follows: Lasting knowledge needs the PM's yes

### GLOS-7 One entry per term
Each term has a definition of one or two sentences that says what it is, and may list words to avoid; terms are grouped under headings.

### GLOS-8 One product glossary per product
Each product has one product glossary, in its code repo next to its docs tree.

### GLOS-9 Plugin glossary
The pipeline's own terms are kept in the plugin glossary, used when a skill is written or changed; skills do not read it at runtime. For the pipeline itself, the plugin glossary and the product glossary are the same file.
Reason: the skills already carry its wording.

### GLOS-10 The plugin's own text uses no avoided word
The plugin's own skills, agents and references, also those adapted from an upstream, use no avoided word of the plugin glossary, in no inflected form (for example the plural); only text taken over unchanged from an upstream is exempt.
Reason: the adapted ones carry the plugin's own wording.

### GLOS-11 Conflicting terms are called out
When the PM uses a word that conflicts with the product glossary, or a word on a term's avoid list, the AI says so at once, names the term, and uses it from then on; it does this once per word per session. If the PM means a different thing on purpose, it is a new or ambiguous term and is proposed.

### GLOS-12 Vague words are asked about once
When the PM uses a word that could name two glossary terms and the context leaves both readings open, the AI asks for the precise term in one short question, once per word per session. When the context settles it, the AI uses the precise term in its own text without asking.

### GLOS-13 Terms are tested with a scenario
The AI tests the boundary between two terms with an invented, concrete scenario before the PM confirms a term.

### GLOS-14 Contradictions with the docs tree are named
When the PM describes how something works and the docs tree says otherwise, the AI names both in the same reply. It compares with the docs tree, not with the code; the code is read only after the PM agrees, except in onboarding, the plan step and the build.

### GLOS-15 The habit covers the AI's own text
The AI uses the product glossary's terms also in its own text: chat, module files and workspace files.

### GLOS-16 The product glossary is only a glossary
The product glossary holds no implementation details and no process details, and only terms that are specific to the product and not obvious; for each it picks one term and lists the other words under avoid.
Reason: a definition should not need an update when a process changes.

### GLOS-17 The habit is active where terms are argued
The active glossary habit (conflicting terms, vague words, scenarios, contradictions with the docs tree) is loaded in the steps that argue terms with the PM in conversation: `interview-me`, `idea-refine`, `brainstorming`, `spec-driven-development` and `onboard-docs`. The steps that write from settled inputs (`spec-generate`, `spec-ai-review`, the plan step, the build, `close-feature`) do not load it.
Reason: it is relatively cheap, and makes absolutely sure the steps that argue terms with the PM have it loaded.

### GLOS-18 New terms travel with the docs tree
The docs tree and rules check moves all glossary changes that are not committed yet onto the branch it writes on. With several open features they all go with the feature that finishes first, because the glossary does not record which feature a term came from; until the merge the other features do not see them, and throwing the build away loses them. What the check takes out of the normal folder is kept as a backup, and the message names its path.
Added value: the base branch changes only through merge requests, and every step can use a term at once.
