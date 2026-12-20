---
name: retro
description: Conduct a retrospective on a coding session. Use when the user asks what went wrong or slow in a session, what to change so the next run goes better, or says "retro".
disable-model-invocation: true
argument-hint: "[session]"
---

The user has asked for a **retrospective**. You are suggesting improvements to the coding agent's **environment** (the steering files, checks, tools and docs the agent works with) to improve future runs.

## Steps

1. Call the Skill tool with `writing-for-agents` for the style guide to steering files (`CLAUDE.md`/`AGENTS.md`, skills, docs an agent reads).

2. Read the primary sources for the session the user specifies: the session log and the files and commits the session touched. Claude Code keeps session logs as `~/.claude/projects/<working directory path, `/` replaced by `-`>/<session id>.jsonl`; if the user's tool keeps them elsewhere, ask once. If the user doesn't specify a session, default to the current one: the most recently modified log in that folder (state which file you took). No log found: say so and stop.

3. Go through every category below. A category yields a candidate only when its _Use when_ matches evidence from the session; a category with no match is reported as "none", not skipped silently.

- **Navigation**: how easy was it for the agent to find the right files? Are there hidden dependencies between files? Would a **navigation pointer** (a line in `AGENTS.md` or a doc naming where to look and when) make it easier? _Use when_ the session took a long time to find a piece of information: more than a few searches for one file or fact.
- **Automated checks**: are there automated checks that could catch errors the agent made? Linting, typing, tests, filesystem linters? Read the repo's own check command first (its `package.json`/build-tool `lint`/`check` scripts, its CI workflow under `.github/workflows/` or the CI config at the repo root), so a check that already exists but sits unwired or silently broken (never run in CI, always failing, skipping files) is the finding, not a reinvention. A repo with no **guardrail** (no pre-commit hook and no CI job running its lint/typecheck/test command) is itself a finding: an un-linted repo is a standing missed opportunity, not a neutral default. _Use when_ the agent made a mistake an automated check could have caught, or the repo has no guardrail at all.
- **Coding standards**: should the **reviewer agent** (the agent that reviews the diff; see Reference) be given a new rule to enforce? Should an existing rule be removed or clarified? Classify the violation first: a **mechanical** one (a fixed syntactic pattern, a banned API, an import shape, a file-location rule) gets a deterministic check, full stop: a custom rule in the repo's own linter, a new pre-commit hook, or a new CI job, whichever the repo's language and existing guardrail make cheapest. Default to building the check over writing the rule. Reserve `CODING_STANDARDS.md` for genuine **judgement calls** (cross-file consistency, "matches the surrounding style," anything no guardrail could ever substitute for). _Use when_ the reviewer agent failed to catch a mistake, or a review comment or a user correction in the session names a standard.
- **Global AGENTS.md**: are there any steering instructions that should be moved to coding standards (or automated checks) instead? _Use when_ the AGENTS.md file is particularly large (over about 100 lines) - in the repo OR the user's global scope (`~/.claude/CLAUDE.md`).
- **Tool economy**: did the agent make expensive tool calls that could be streamlined? Is there any custom tooling (CLI's, MCP's) that is particularly token-inefficient? _Use when_ the agent made an expensive tool call: one whose output filled a large part of the context, or that was repeated for the same answer.
- **No-ops**: look for instructions in steering files that don't modify the agent's behavior. _Use when_ the steering files are large and unwieldy.
- **Information access**: look for opportunities to increase the agent's access to information. Teeing dev server logs, readonly access to third-party services. _Use when_ a crucial piece of information was not available to the agent.

4. Present these candidates to the user, in order of severity, each with its severity word:

- **High**: the agent's mistake reached the user or the repo (a wrong result, a broken build, work redone).
- **Medium**: it cost the session real time or context (long searches, repeated calls, a user correction).
- **Low**: friction that did not change the outcome.

Candidates are suggestions; this step writes nothing.

5. Build only what the user accepts. When an accepted candidate adds the first judgement-call rule, create `CODING_STANDARDS.md` as the Reference describes. After each file written, read it back: the file exists, and holds the rule or pointer accepted. A failed check stops the retro and reports which file and what is missing.

## Reference

### Implementation vs Review

Remember that all work goes through two stages: implementation and review. The implementation agent has the most **context pressure**. They are responsible for exploration, writing code, and debugging failures.

The review agent has the least context pressure - it receives a diff, so no exploration needed. It often does not need to write code or debug.

This means that the review agent should be responsible for imposing coding standards, not the implementation agent.

### Files

You have access to several files in the repo:

- `CLAUDE.md`/`AGENTS.md`: these files are pushed to the context window of any agent working in this repo. They should be used incredibly sparingly, usually only for **navigation pointers** to other files.
- `CODING_STANDARDS.md`, at the docs home (`../pipeline-rules/PROFILE.md`, "Docs"): `retro` creates it when the first judgement-call rule is added, starting with a section that points at the de-facto standards (`../writing-for-agents/SKILL.md`, the validate pass, the core rules in `../pipeline-rules/SKILL.md`) and one that states the test runner and where tests live. This file is read during review, not implementation. Add **navigation pointers** to docs folders if the standards file gets more than 1,000 lines long.
- Docs: use docs as references files, pointed to by other files. Look for existing docs before writing new ones.
- Skills: use skills for docs (since their description goes into the agent's context window), or for user-invoked commands. Which invocation to pick: [../writing-for-agents/SKILL-MECHANICS.md](../writing-for-agents/SKILL-MECHANICS.md), "Invocation".

## Next step

End with this line, the same every time ([../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step"): "Next: build the candidates the user accepted (the user names them if none is accepted yet); for steering-file wording run `/writing-for-agents`."
