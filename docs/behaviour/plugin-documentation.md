# Plugin documentation

Code: DOCS

### DOCS-1 Purpose before steps
The README first says what the pipeline is, whom it is for and what gets better with each feature, before any command, skill or requirement.
Reason: it should be clear right from the start.

### DOCS-2 Made for PMs, said at once
The first paragraph of the README names product managers and says that the pipeline helps them think a feature through and decide, and that devs or the AI build from the result.
Reason: other spec tools help developers get code out of a spec.

### DOCS-3 The knowledge loop on the first screen
Near its top, the README shows with a picture and a few sentences that each decision is kept, with its why when the PM gives one, and that the next feature starts from it. The picture is a diagram, not a screenshot.
Added value: helps to make better, more consistent decisions.

### DOCS-4 Why this and not another tool
A section of the README answers why to take this pipeline, with five points: made for the PM; the broad idea before the details; decisions kept with their why; a spec the team can review and build from; based on known practices. The solo build is named as an extra, not as the reason. The section says what is different here and names no other product. In one or two lines the README also says when another tool fits better: for a developer who wants to go from a short description straight to code.
Added value: the reader knows why to take it.

### DOCS-5 What it can do, on one look
A short table in the README says what the PM gets, in the PM's words, from the idea to the release.

### DOCS-6 From the README into the guides
The README holds the install commands and the next two steps, `setup` and `interview-me`, and links each guide with the question it answers. What is only for maintainers, such as tests, upstreams and licences, stands at its end, together with the requirements.

### DOCS-7 Terms explained before they are used
Up to its section with the install commands, the README uses a term of the pipeline only with its explanation next to it. A guide explains each word of Claude Code, git or the pipeline in plain words where it first comes up, or names the place that explains it.
Reason: the reader is strong in features and specs, and doesn't know Claude Code or the pipeline's terms.

### DOCS-8 One guide per question
Four guides for people answer one question each: "How do I start?", "Why is it built this way?", "What happens in detail?" and "What is it based on?".

### DOCS-9 From nothing to a first own feature
The guide on starting leads through what is needed, installing the plugin, creating the workspace, the setup, and the first feature up to its intent with `interview-me`; it names `brainstorming` as the other way in, and then the rest of the way. It starts with an installed Claude Code and works in a terminal and in an editor. Each step says what the PM does and how the PM sees that it worked.

### DOCS-10 Starting without a code repo or with an existing product
The guide on starting says what works without a repo the AI may change (ideas and the broad step) and what does not (everything from the capability map on). When the product has code but no docs tree, it recommends onboarding first, and says that the broad step of a first feature does not have to wait for it, and that the new description has to get into the repo's main branch before a feature is built or released.

### DOCS-11 Where everything lives
The guide on why the pipeline is built this way shows what lies in the workspace, what in the code repo and what in the plugin, and what the PM gets from them being separate.

### DOCS-12 The knowledge loop explained
The same guide shows how a decision with its why becomes a behaviour in the docs tree, how similar whys become a rule after the PM's yes, and how the next feature is asked less because of it, with one invented example of two decisions with a similar why. It says that a why is kept when the PM gives one.
Added value: helps to make better, more consistent decisions.

### DOCS-13 What looks odd is explained with its why
The same guide explains what is not obvious: why `setup` writes `domain.md` into the workspace, why the spec is never edited by hand, why the docs tree lies in the code repo, why each step stops, why the terms and rules of an open feature wait in its feature folder, why the AI works in a separate copy of the code repo, and what the guards are for. It names a reason where the docs tree states one; elsewhere it says what the thing does and what the PM gets from it. About `domain.md` it says that the file holds the instructions for how each step reads the product glossary, the docs tree and the rules, that `setup` copies it because a pointer into the plugin breaks with every plugin version, that the workspace updates it by itself, and that a file the PM changed stays the PM's. The guides also say when `setup` is still needed.

### DOCS-14 The details in a guide of their own
What the steps, the skills, ideas, choices, rules, questions and the build do in detail stands in one guide, not in the README.

### DOCS-15 The practices, with name and source
The guide on the practices lists each practice with the pipeline's name for it, the established name, the source and what it does for the PM. A practice stands there only when a behaviour of the docs tree uses it, and its line names that capability. The source is the author or standard it comes from, not the skill it was taken over from; a practice without a provable established name is left out. Where the author isn't certain, the source is a good description, and the list says so. The guide says that the selection for PMs is the pipeline's own, and names the three upstreams the skills come from: agent-skills, superpowers and mattpocock/skills.
Reason: it's important to show that this is not some homebrew thing, but based on best practices and methods.
Added value: the difference is that this one is curated for PMs.

### DOCS-16 The whole setup is explained
The guide on starting covers what the PM meets in `setup`: the questions about code repos and external sources, the protections with the recommended set, the overview that needs a yes, and the offer about auto mode at the end. It says what auto mode is, that the offer can be declined, and that a beginner can take what `setup` suggests: only the pipeline's entries.

### DOCS-17 One place for each fact
Among the README and the guides, each fact stands in one place, and the others link to it; so the install commands stand only in the README.
Follows: One source, never a second one kept by hand
