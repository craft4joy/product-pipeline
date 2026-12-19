---
name: prototype
description: Build a throwaway prototype to answer a design question. Use when the user wants to sanity-check whether a state model or logic feels right, or explore what a UI should look like.
argument-hint: "What design question should the prototype answer?"
---

# Prototype

A prototype is **throwaway code that answers a question**. The question decides the shape.

## Pick a branch

Identify which question is being answered, using the user's prompt, the surrounding code, or by asking the user if they are around:

- **"Does this logic / state model feel right?"** → read [LOGIC.md](LOGIC.md).
- **"What should this look like?"** → read [UI.md](UI.md). It assumes a web app in the code repo; if the code repo has no UI, stop and ask the user where the UI lives.

The two branches produce very different artifacts, so getting this wrong wastes the whole prototype. If the question is genuinely ambiguous and the user isn't reachable, default to whichever branch better matches the surrounding code (a backend module → logic; a page or component → UI) and state the assumption in the prototype's visible intro.

## Rules that apply to both

1. **Throwaway from day one, and clearly marked as such.** While you build, locate the prototype code close to where it will actually be used (next to the module or page it's prototyping for) so context is obvious, but name it so a casual reader can see it's a prototype, not production. For throwaway UI routes, obey whatever routing convention the project already uses; don't invent a new top-level structure.
2. **Trivial to run.** A UI prototype starts from one command in the project's task runner: `pnpm <name>`, `python <path>`, `bun <path>`, etc. A logic demo is a single HTML file the user double-clicks. Either way, no thinking required to start it.
3. **No persistence by default.** State lives in memory. Persistence is the thing the prototype is _checking_, not something it should depend on. If the question explicitly involves a database, hit a scratch DB or a local file with a clear "PROTOTYPE, wipe me" name.
4. **Skip the polish.** No tests, no error handling beyond what makes the prototype _runnable_, no abstractions. The point is to learn something fast.
5. **Surface the state.** After every action (logic) or on every variant switch (UI), render the full relevant state so the user can see what changed.
6. **Capture it when done.** Capture the answer first, then fold any validated decision into the real code (the module the question was about). Then keep the prototype itself in the feature's `prototypes/` folder ([../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md)); a prototype for a decision ticket is saved there and linked under its Assets, and the verdict and the question it settled go in its Answer ([../wayfinder/SKILL.md](../wayfinder/SKILL.md), "Decision tickets"). Without a decision ticket, give the user the files and the verdict in your reply, and say where the prototype files are. The prototype is not committed to a branch; any commit follows [../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "git". The main branch keeps only the validated decision.
7. **Check what you saved.** Open the saved prototype and, for a decision ticket, its Assets link and Answer, and confirm each is there. If one is not, stop and report which.

## Next step

Last line, per [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md) ("Next step"): "Next: take the verdict back to the decision ticket or the grilling that asked for it, or, with neither, to the user's own plan."
