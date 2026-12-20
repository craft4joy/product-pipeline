# Standalone and vocabulary skills

Off the main flow: the router (`ask-matt`), phase boundaries, and the vocabulary layer that runs underneath the flow skills.

## ask-matt

- `ask-matt` is the router: before stating what a skill does or recommending a step be skipped, its `SKILL.md` is read — the summaries in ask-matt are orientation only [code] `product-pipeline/skills/ask-matt/SKILL.md:12`
- Argument hint: `[F-12 | status <target> | <what you're trying to do>]` [code] `product-pipeline/skills/ask-matt/SKILL.md:4`
- Invocation: `disable-model-invocation: true` [code] `product-pipeline/skills/ask-matt/SKILL.md:5`
- `/ask-matt F-12` (or "what's next / what's open") and `/ask-matt status` (optionally with a target) route to derived status [code] `product-pipeline/skills/ask-matt/SKILL.md:14` `product-pipeline/skills/ask-matt/SKILL.md:15`
- Anything else is answered from the flow map [code] `product-pipeline/skills/ask-matt/SKILL.md:16`
- Status step 3: with a non-local tracker and a feature at/past `build-state`, implementation-ticket states are read read-only through docs/agents/issue-tracker.md and one line added [code] `product-pipeline/skills/ask-matt/SKILL.md:29`
- Unreachable → said so [code] `product-pipeline/skills/ask-matt/SKILL.md:29`
- Status step 4: the first Act now command is offered; a `disable-model-invocation` skill is typed by the PM, any other may start once they agree [code] `product-pipeline/skills/ask-matt/SKILL.md:30`
- Phase boundaries offer five options — Continue, `/clear`, `/handoff`, Subagent, `/compact` [code] `product-pipeline/skills/ask-matt/SKILL.md:110`
- `/compact` is the default at the bottom of the tree, `/handoff` narrow (new harness, directory, colleague, mid-phase fork) [code] `product-pipeline/skills/ask-matt/SKILL.md:114` `product-pipeline/skills/ask-matt/SKILL.md:116`
- Context hygiene: steps 2–4 of the main flow stay in one unbroken window until after `/to-spec` [code] `product-pipeline/skills/ask-matt/SKILL.md:66`
- Near the ~150k-token smart zone mid-grilling, resolve the ticket in hand and take the nearest phase boundary [code] `product-pipeline/skills/ask-matt/SKILL.md:68`
- The pipeline itself changed in its own repository now reads: "Changing the pipeline itself happens in its own repository, outside this plugin; open an idea there." [code] `product-pipeline/skills/ask-matt/SKILL.md:86`

## handoff

- Compacts the current conversation into a handoff document for another agent; `disable-model-invocation: true` [code] `product-pipeline/skills/handoff/SKILL.md:5`
- Argument hint: `What will the next session be used for?` [code] `product-pipeline/skills/handoff/SKILL.md:4`
- Saved to the OS temp directory, not the workspace [code] `product-pipeline/skills/handoff/SKILL.md:8`
- Opens with what was true at writing time (check branches/PRs/issues before acting), carries a suggested-skills section [code] `product-pipeline/skills/handoff/SKILL.md:10`
- References other artifacts by path instead of duplicating them; redacts secrets [code] `product-pipeline/skills/handoff/SKILL.md:10`

## wait-what

- Re-pitches the last message that did not land, in ASD-STE100 Simplified Technical English and the `GLOSSARY.md` vocabulary (via `GLOSSARY-MAP.md` when several glossaries) [code] `product-pipeline/skills/wait-what/SKILL.md:7`
- `wait-what` sets `disable-model-invocation: true` [code] `product-pipeline/skills/wait-what/SKILL.md:7`

## teach

- Teaches a topic over multiple sessions from workspace files: `MISSION.md`, `RESOURCES.md`, `learning-records/`, `lessons/`, `reference/`, `assets/`, `NOTES.md` [code] `product-pipeline/skills/teach/SKILL.md:12`
- Paths resolve from where `/teach` was run; `disable-model-invocation: true` [code] `product-pipeline/skills/teach/SKILL.md:12`
- Argument hint: `What would you like to learn about?` [code] `product-pipeline/skills/teach/SKILL.md:5`
- Knowledge, skills and wisdom are taught differently: trusted resources first (parametric knowledge never trusted) [code] `product-pipeline/skills/teach/SKILL.md:30`
- Skills are taught through interactive lessons with tight feedback (quiz answers equal-length, correct position varied) [code] `product-pipeline/skills/teach/SKILL.md:30`
- Wisdom is delegated to a community after attempting an answer, unless the user declines to join one [code] `product-pipeline/skills/teach/SKILL.md:30`
- An unclear mission is questioned first; storage strength (retrieval practice, spacing, interleaving) is the goal, not fluency [code] `product-pipeline/skills/teach/SKILL.md:75` `product-pipeline/skills/teach/SKILL.md:39-45`

## retro

- Runs a retrospective over a session (default: the current one) and proposes improvements to the agent's environment, presented in severity order; `disable-model-invocation: true` [code] `product-pipeline/skills/retro/SKILL.md:5`
- The steering style comes from `writing-for-agents` [code] `product-pipeline/skills/retro/SKILL.md:12` `product-pipeline/skills/retro/SKILL.md:14` `product-pipeline/skills/retro/SKILL.md:26`
- Argument hint: `Which session should I look back on?` [code] `product-pipeline/skills/retro/SKILL.md:4`
- A repo with no guardrail (no pre-commit hook and no CI lint/typecheck/test) is itself a finding [code] `product-pipeline/skills/retro/SKILL.md:19`
- Mechanical standards violations become deterministic checks, `CODING_STANDARDS.md` is for judgement calls [code] `product-pipeline/skills/retro/SKILL.md:20`
- Candidate categories: Navigation, Automated checks, Coding standards, Global AGENTS.md, Tool economy, No-ops, Information access [code] `product-pipeline/skills/retro/SKILL.md:18`

## writing-for-agents

- The reference for writing any agent-consumed document (skill, `AGENTS.md`/`CLAUDE.md`, pointed-to doc) [code] `product-pipeline/skills/writing-for-agents/SKILL.md:6`
- For skills it directs to `SKILL-MECHANICS.md` [code] `product-pipeline/skills/writing-for-agents/SKILL.md:8`
- A context pointer's wording (not the target) decides reachability [code] `product-pipeline/skills/writing-for-agents/SKILL.md:12`
- State what the material is and list the trigger branches; a must-have target behind a weak pointer is a variance bug [code] `product-pipeline/skills/writing-for-agents/SKILL.md:14`
- Hierarchy: in-file step, in-file reference, disclosed reference behind a pointer; disclosure follows branches [code] `product-pipeline/skills/writing-for-agents/SKILL.md:33` `product-pipeline/skills/writing-for-agents/SKILL.md:39`
- Every step ends on a completion criterion; the strongest are checkable and exhaustive [code] `product-pipeline/skills/writing-for-agents/SKILL.md:47-52`
- Leading words (pretrained compact concepts) anchor behaviour in body and pointer alike [code] `product-pipeline/skills/writing-for-agents/SKILL.md:63` `product-pipeline/skills/writing-for-agents/SKILL.md:65`
- Steer by the positive target — negation makes the forbidden behaviour more available [code] `product-pipeline/skills/writing-for-agents/SKILL.md:74`

## wizard

- Generates an interactive bash wizard for steps only a human can take (credentials, CI secrets, unfamiliar dashboards, one-off migrations); never for steps the agent can do itself [code] `product-pipeline/skills/wizard/SKILL.md:3`
- Argument hint: `What manual procedure should I walk a human through?` [code] `product-pipeline/skills/wizard/SKILL.md:4`
- The shipped `template.sh` library (progress, confirmations, cross-platform URL opening, hidden secret entry, idempotent `.env` upserts, `gh secret` writes) [code] `product-pipeline/skills/wizard/SKILL.md:11`
- The `template.sh` library is identical in every wizard and never hand-edited [code] `product-pipeline/skills/wizard/SKILL.md:11`
- The agent scopes stages and authors only them [code] `product-pipeline/skills/wizard/SKILL.md:11`
- Scoping (repo first, then a confirmed ordered stage list with per-value source/destination/secret flags) precedes authoring [code] `product-pipeline/skills/wizard/SKILL.md:21` `product-pipeline/skills/wizard/SKILL.md:24`
- A wizard is ephemeral unless the user wants it repeatable in the repo [code] `product-pipeline/skills/wizard/SKILL.md:13`
- Verification is static only (`bash -n`, shellcheck when available, `chmod +x`); never run end-to-end [code] `product-pipeline/skills/wizard/SKILL.md:42-44`
