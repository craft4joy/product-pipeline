# Write-code skills

The optional build skills: who may run them is a profile rule (see `setup-profile.md`); this file records what each of the nine skills itself does.

## auto-build

- Task: run a feature's whole chain from spec to tested build — `to-spec`, `check` and the test plan, the move to build, tickets, implementation and the spec test — reporting one line per step [code] `product-pipeline/skills/auto-build/SKILL.md:3`
- Argument hint: `[F-12]` [code] `product-pipeline/skills/auto-build/SKILL.md:5`
- Invocation: `disable-model-invocation: true`, `argument-hint: '[F-12]'` [code] `product-pipeline/skills/auto-build/SKILL.md:4` `product-pipeline/skills/auto-build/SKILL.md:5`
- The feature id is the only argument, any other is ignored, no id → ask for one and stop [code] `product-pipeline/skills/auto-build/SKILL.md:18-20`
- The chain: `to-spec` → `check` and `spec-test plan` in parallel on that spec → the build move → `to-tickets` → `implement-spec` → `spec-test run` [code] `product-pipeline/skills/auto-build/SKILL.md:43-48`
- When `check` and `spec-test plan` both file decision tickets, the analysis stays parallel but the filing is serial, one step's filing after the other's, so the numbers are written once [code] `product-pipeline/skills/auto-build/SKILL.md:39`
- The run then stops once and the report lists every filed decision ticket by number and title [code] `product-pipeline/skills/auto-build/SKILL.md:39`
- A step that stops ends the run [code] `product-pipeline/skills/auto-build/SKILL.md:50`
- A new invocation reads the feature folder for where the run stands and does not run the spec half again unless a restart at `to-spec` applies [code] `product-pipeline/skills/auto-build/SKILL.md:52` `product-pipeline/skills/auto-build/SKILL.md:53`
- The build move runs only when the spec half leaves nothing open [code] `product-pipeline/skills/auto-build/SKILL.md:45` `product-pipeline/skills/auto-build/SKILL.md:63`
- The build move is blocked by an open or claimed decision ticket or an item under Not yet specified, and a blocked move asks the PM and stops [code] `product-pipeline/skills/auto-build/SKILL.md:68-71`
- The target of the build move is the profile's `build-state` marker [code] `product-pipeline/skills/auto-build/SKILL.md:58`
- The skill names no state of its own, and `auto-build` writes the `State:` line where `wayfinder` writes it for a manual move [code] `product-pipeline/skills/auto-build/SKILL.md:79`
- A step that files decision tickets stops the chain [code] `product-pipeline/skills/auto-build/SKILL.md:85`
- A certain fix found by `spec-test run` goes back to `implement-spec` [code] `product-pipeline/skills/auto-build/SKILL.md:87`
- One retry per step, never two [code] `product-pipeline/skills/auto-build/SKILL.md:89`
- Before pushing or opening a merge request, `write-code.push` (`ask`/`never`/`always`) and `write-code.merge-request` (`ask`/`never`) decide; an ask stops the run until the PM answers [code] `product-pipeline/skills/auto-build/SKILL.md:93-102`
- The run never starts itself; resolving the filed decision tickets continues it only on a new invocation [code] `product-pipeline/skills/auto-build/SKILL.md:120` `product-pipeline/skills/auto-build/SKILL.md:121`
- A new invocation compares each resolved or out-of-scope decision ticket's `Resolved:` stamp with the spec's `Generated` stamp [code] `product-pipeline/skills/auto-build/SKILL.md:122`
- A resolved ticket newer than the spec (or both kinds) restarts at `to-spec` and every later step runs again in order [code] `product-pipeline/skills/auto-build/SKILL.md:122`
- Only out-of-scope decision tickets newer than the spec resume at the step that stopped, on the existing spec, with one final `to-spec` after the last step [code] `product-pipeline/skills/auto-build/SKILL.md:124`
- `check`, `spec-test plan` and the tests are not run again [code] `product-pipeline/skills/auto-build/SKILL.md:126`
- The report is one line per step (step, outcome, files written) [code] `product-pipeline/skills/auto-build/SKILL.md:135`
- At a stop it adds the filed decision tickets by number and title [code] `product-pipeline/skills/auto-build/SKILL.md:143`
- `auto-build` writes no record of its own [code] `product-pipeline/skills/auto-build/SKILL.md:147`

## implement

- Task: implement a piece of work based on a spec or set of tickets [code] `product-pipeline/skills/implement/SKILL.md:3`
- Argument hint: `[<spec | implementation ticket>]` [code] `product-pipeline/skills/implement/SKILL.md:5`
- Invocation: `disable-model-invocation: true`; the OpenAI policy is `allow_implicit_invocation: false` [code] `product-pipeline/skills/implement/SKILL.md:4` `product-pipeline/skills/implement/agents/openai.yaml:5`
- A ticket reference passed by the user is fetched from the tracker (and its spec) and its title stated before starting; an ambiguous reference is asked about [code] `product-pipeline/skills/implement/SKILL.md:10`
- Calls the `tdd` skill where possible, at pre-agreed seams [code] `product-pipeline/skills/implement/SKILL.md:12`
- Runs typechecking and single test files regularly, and the full test suite once at the end [code] `product-pipeline/skills/implement/SKILL.md:14`
- On completion commits to the current branch, then calls `code-review` and commits any fixes on top [code] `product-pipeline/skills/implement/SKILL.md:16` `product-pipeline/skills/implement/SKILL.md:18`

## implement-spec

- Task: implement the result of `to-spec` and `to-tickets` in code [code] `product-pipeline/skills/implement-spec/SKILL.md:3`
- Argument hint: `[F-12]` [code] `product-pipeline/skills/implement-spec/SKILL.md:5`
- Invocation: `disable-model-invocation: true`; the OpenAI policy is `allow_implicit_invocation: false` [code] `product-pipeline/skills/implement-spec/SKILL.md:4` `product-pipeline/skills/implement-spec/agents/openai.yaml:5`
- Precondition: a spec with associated implementation tickets, and an issue tracker provided [code] `product-pipeline/skills/implement-spec/SKILL.md:8`
- Without a tracker the user is told to run `/setup-product-pipeline` [code] `product-pipeline/skills/implement-spec/SKILL.md:10`
- Goal: the entire spec on one integration branch, every ticket resolved the way the tracker closes work [code] `product-pipeline/skills/implement-spec/SKILL.md:14`
- Tickets are treated as a task graph with blocking relationships; there is always a frontier of ready tickets [code] `product-pipeline/skills/implement-spec/SKILL.md:16`
- All hands-on work, debugging included, is delegated to subagents with fresh context windows [code] `product-pipeline/skills/implement-spec/SKILL.md:18`
- Implementers run in the background where possible [code] `product-pipeline/skills/implement-spec/SKILL.md:22`
- Steps: read spec and tickets; optionally explore via subagent [code] `product-pipeline/skills/implement-spec/SKILL.md:26`
- Create the integration branch [code] `product-pipeline/skills/implement-spec/SKILL.md:30`
- Per ticket a fresh implementer subagent in its own worktree and branch; merge each finished ticket via a merger subagent [code] `product-pipeline/skills/implement-spec/SKILL.md:37`
- Kick off new frontier tickets as the graph changes [code] `product-pipeline/skills/implement-spec/SKILL.md:39`
- An implementer confirms its worktree is based on the integration branch (resets onto it if not), builds with `tdd` [code] `product-pipeline/skills/implement-spec/SKILL.md:33` `product-pipeline/skills/implement-spec/SKILL.md:34`
- Merges the integration tip into its branch before reporting done [code] `product-pipeline/skills/implement-spec/SKILL.md:35`
- If the tracker closes work through PRs (or the user asks), a draft PR opens after the first merge, marked as closing the spec and tickets [code] `product-pipeline/skills/implement-spec/SKILL.md:30`
- At the end, with the PR's body rewritten and the review reports commented on it, it is marked ready for review [code] `product-pipeline/skills/implement-spec/SKILL.md:46`
- Otherwise each ticket is resolved the tracker way and the integration branch reported [code] `product-pipeline/skills/implement-spec/SKILL.md:46`
- Step 8, local tracker: setting `Status: done` moves the ticket file from implementation-ticket/open/ to implementation-ticket/closed/ and recomputes its relative links [code] `product-pipeline/skills/implement-spec/SKILL.md:46`
- Claiming does not move it [code] `product-pipeline/skills/implement-spec/SKILL.md:46`
- A band mismatch (D-11) moves it to its derived band first [code] `product-pipeline/skills/implement-spec/SKILL.md:46`
- After all tickets: `code-review` on the integration branch, its deviations fixed in a single fresh implementer subagent [code] `product-pipeline/skills/implement-spec/SKILL.md:41` `product-pipeline/skills/implement-spec/SKILL.md:42`
- `code-review` once more in full; what the second review raises is only reported [code] `product-pipeline/skills/implement-spec/SKILL.md:41`
- A decision ticket filed by a review stops the run there and the PR-resolve step does not run [code] `product-pipeline/skills/implement-spec/SKILL.md:43`
- Worktrees are cleaned up at the end [code] `product-pipeline/skills/implement-spec/SKILL.md:48`

## tdd

- Task: test-driven development — build features or fix bugs test-first [code] `product-pipeline/skills/tdd/SKILL.md:3`
- Argument hint: `What should I build test-first?` [code] `product-pipeline/skills/tdd/SKILL.md:4`
- No `disable-model-invocation` line in its frontmatter [code] `product-pipeline/skills/tdd/SKILL.md:1`
- The loop is red → green: a failing test first, then only enough code to pass it [code] `product-pipeline/skills/tdd/SKILL.md:9` `product-pipeline/skills/tdd/SKILL.md:37`
- One vertical slice at a time (one seam, one test, one minimal implementation) [code] `product-pipeline/skills/tdd/SKILL.md:38`
- Tests verify behaviour through public interfaces at seams, never against internals [code] `product-pipeline/skills/tdd/SKILL.md:15` `product-pipeline/skills/tdd/SKILL.md:21`
- Hard rule: tests only at pre-agreed seams — the seams under test are written down and confirmed with the user before any test is written [code] `product-pipeline/skills/tdd/SKILL.md:23`
- Refactoring is not part of the loop; it belongs to the review stage [code] `product-pipeline/skills/tdd/SKILL.md:39`
- Anti-patterns named: implementation-coupled tests (mocked internals, private methods), tautological assertions (expected value recomputed as the code computes it), horizontal slicing (all tests first) [code] `product-pipeline/skills/tdd/SKILL.md:31`
- Mocking guidance lives in `mocking.md`: mock at system boundaries only, use dependency injection, prefer SDK-style interfaces [code] `product-pipeline/skills/tdd/SKILL.md:17` `product-pipeline/skills/tdd/mocking.md:3`

## code-review

- Task: review changes since a fixed point (commit, branch, tag or merge-base) on two axes — Standards and Spec — run as parallel sub-agents and reported side by side [code] `product-pipeline/skills/code-review/SKILL.md:3`
- Argument hint: `[<fixed point>] [F-12 | <path>]` [code] `product-pipeline/skills/code-review/SKILL.md:4`
- No `disable-model-invocation` line in its frontmatter; its folder holds only `SKILL.md` (no agents/openai.yaml) [code] `product-pipeline/skills/code-review/SKILL.md:1`
- Step 1: the fixed point is whatever the user said (asked when unspecified) [code] `product-pipeline/skills/code-review/SKILL.md:20`
- The fixed point must resolve and the diff (`git diff --merge-base` plus untracked files, commit list) must be non-empty [code] `product-pipeline/skills/code-review/SKILL.md:22` `product-pipeline/skills/code-review/SKILL.md:24`
- Step 2: the spec source is the feature's generated spec, located by branch name, ticket reference, passed id or path, else the user is asked [code] `product-pipeline/skills/code-review/SKILL.md:30`
- With no spec the Spec sub-agent is skipped and reports "no spec available" [code] `product-pipeline/skills/code-review/SKILL.md:33` `product-pipeline/skills/code-review/SKILL.md:77`
- Step 3: Standards sources are the repo's documented coding standards (searched; `CODING_STANDARDS.md`/`CONTRIBUTING.md` must be included when present) [code] `product-pipeline/skills/code-review/SKILL.md:41`
- Step 3: Standards sources also include a fixed Fowler smell tech-documentation that always applies [code] `product-pipeline/skills/code-review/SKILL.md:41`
- The repo's documented standard always wins over the tech-documentation [code] `product-pipeline/skills/code-review/SKILL.md:43`
- Each smell is a heuristic judgement call, never a hard violation; tooling-enforced items are skipped [code] `product-pipeline/skills/code-review/SKILL.md:44`
- Step 5: the two reports are presented under `## Standards` and `## Spec` without merging or reranking, ending with a one-line summary per axis [code] `product-pipeline/skills/code-review/SKILL.md:81` `product-pipeline/skills/code-review/SKILL.md:83`
- Step 6: every Spec finding is a deviation, settled by the shared findings policy (`FINDINGS.md` in `pipeline-rules`), the one policy for fix or decision ticket [code] `product-pipeline/skills/code-review/SKILL.md:87`
- The spec right and the fix certain → it stays on the fix list [code] `product-pipeline/skills/code-review/SKILL.md:89`
- Step 6, anything else: a decision ticket on the feature's map, filed as `wayfinder` defines for findings (`FILING.md`, `TICKET-FORMAT.md`) [code] `product-pipeline/skills/code-review/SKILL.md:90`
- The decision ticket's question is the deviation, its context the diff hunk and the spec line [code] `product-pipeline/skills/code-review/SKILL.md:90`
- The answer, reason and regenerated spec follow through the pipeline, not here [code] `product-pipeline/skills/code-review/SKILL.md:90`
- Step 6, frozen feature (`Frozen:` on the map): past the handover the code is the source of truth — no decision ticket is filed; the deviation is reported as a note [code] `product-pipeline/skills/code-review/SKILL.md:92`

## pr

- Task: writing a PR body; the skill is a template, with no instruction to create the PR or push [code] `product-pipeline/skills/pr/SKILL.md:3` `product-pipeline/skills/pr/SKILL.md:12`
- No `disable-model-invocation` line in its frontmatter [code] `product-pipeline/skills/pr/SKILL.md:1`
- Template sections: Summary, Evidence, Merge Danger [code] `product-pipeline/skills/pr/SKILL.md:15`
- Evidence is before/after (screenshot, output or test run) [code] `product-pipeline/skills/pr/SKILL.md:21`
- Merge Danger names the door (one-way or two-way) and the blast radius [code] `product-pipeline/skills/pr/SKILL.md:26` `product-pipeline/skills/pr/SKILL.md:168` `product-pipeline/skills/pr/SKILL.md:170`
- Style: skip preambles, keep prose brief, use the domain language of `GLOSSARY.md` [code] `product-pipeline/skills/pr/SKILL.md:37`

## diagnosing-bugs

- Task: a diagnosis loop for hard bugs and performance regressions; phases are skipped only when explicitly justified [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:3` `product-pipeline/skills/diagnosing-bugs/SKILL.md:9`
- Argument hint: `What's broken, failing, or slow?` [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:4`
- No `disable-model-invocation` line in its frontmatter [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:1`
- Secrets in captured output are redacted (`<REDACTED>`) before anything is written [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:15`
- If redacted output cannot diagnose, the user is asked [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:17`
- Phase 1 builds the feedback loop first — a tight pass/fail signal that goes red on this bug [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:21` `product-pipeline/skills/diagnosing-bugs/SKILL.md:56`
- No hypothesising before a loop exists, and reading code for a theory before any command runs is a stop [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:67`
- Phase 2 confirms the loop reproduces the user's exact failure [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:73` `product-pipeline/skills/diagnosing-bugs/SKILL.md:81`
- Minimises it until every remaining element is load-bearing [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:85`
- Phase 3 generates 3–5 ranked, falsifiable hypotheses before testing any [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:91` `product-pipeline/skills/diagnosing-bugs/SKILL.md:93`
- The ranked list is shown to the user but testing proceeds if they are away [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:99`
- Phase 4 tests one variable at a time against a named prediction (debugger first, targeted logs second, each tagged with a unique prefix for cleanup) [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:103`
- Performance bugs measure a tech-documentation, then bisect [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:113`
- Phase 5 writes a regression test before the fix when a correct seam exists [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:117` `product-pipeline/skills/diagnosing-bugs/SKILL.md:119`
- A missing seam is itself a finding (the architecture prevents lockdown) [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:121`
- Phase 6 cleanup before done: repro no longer reproduces, test passes (or seam absence documented), debug logs removed [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:135`
- Phase 6 cleanup before done: throwaway prototypes deleted or moved to a marked debug location, the correct hypothesis stated in the commit/PR message [code] `product-pipeline/skills/diagnosing-bugs/SKILL.md:135`

## codebase-design

- Task: shared vocabulary for designing deep modules [code] `product-pipeline/skills/codebase-design/SKILL.md:3`
- A lot of behaviour behind a small interface, at a clean seam, testable through the interface [code] `product-pipeline/skills/codebase-design/SKILL.md:8`
- No `disable-model-invocation` line in its frontmatter; it is a reference other skills consult, not a session to run [code] `product-pipeline/skills/codebase-design/SKILL.md:1` `product-pipeline/skills/tdd/SKILL.md:27`
- Terms are used exactly as defined; "component", "service", "API" and "boundary" are not substituted [code] `product-pipeline/skills/codebase-design/SKILL.md:12`
- Depth is a property of the interface, not the implementation; callers and tests cross the same seam [code] `product-pipeline/skills/codebase-design/SKILL.md:62` `product-pipeline/skills/codebase-design/SKILL.md:64`
- Deletion test: deleting a module whose complexity vanishes was a pass-through; complexity that reappears across callers earns its keep [code] `product-pipeline/skills/codebase-design/SKILL.md:63`
- One adapter means a hypothetical seam, two adapters a real one [code] `product-pipeline/skills/codebase-design/SKILL.md:65`
- Testability rules: accept dependencies, return results, keep the surface small [code] `product-pipeline/skills/codebase-design/SKILL.md:71` `product-pipeline/skills/codebase-design/SKILL.md:83` `product-pipeline/skills/codebase-design/SKILL.md:95`
- `DEEPENING.md` categorises dependencies (in-process, local-substitutable, remote-but-owned, true-external) and says deepened tests replace shallow ones, never layer on them [code] `product-pipeline/skills/codebase-design/DEEPENING.md:32`
- `DESIGN-IT-TWICE.md`: alternatives are explored by 3+ parallel sub-agents with radically different constraints, presented sequentially with a recommendation [code] `product-pipeline/skills/codebase-design/DESIGN-IT-TWICE.md:21`

## improve-codebase-architecture

- Task: scan a codebase for deepening opportunities, present them as a visual HTML report, then grill through the picked one [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:3`
- Argument hint: `Which module, subsystem, or pain point should I look at?` [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:4`
- Invocation: `disable-model-invocation: true` [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:5`
- The OpenAI policy is `allow_implicit_invocation: false` [code] `product-pipeline/skills/improve-codebase-architecture/agents/openai.yaml:5`
- Step 1 scopes YAGNI before scanning (named direction wins; otherwise recently-changed hot spots from `git log`), reads `GLOSSARY.md` and ADRs [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:23`
- Explores via a fresh sub-agent applying the deletion test [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:28` `product-pipeline/skills/improve-codebase-architecture/SKILL.md:36`
- Step 2 writes one self-contained HTML report to the OS temp dir (nothing in the repo), opens it, and names its absolute path [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:40`
- Candidate cards carry files, problem, solution, benefits and a Before/After diagram with a strength badge [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:46`
- Hard rule: no interfaces are proposed in the report; the user is asked which candidate to explore [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:61`
- Step 3 grills the picked candidate with `grilling` + `domain-modeling` [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:65` `product-pipeline/skills/improve-codebase-architecture/SKILL.md:69`
- Naming or sharpening terms updates `GLOSSARY.md` inline [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:71`
- A load-bearing rejection is offered as an ADR only when the reason is needed by a future explorer (ephemeral and self-evident reasons are skipped) [code] `product-pipeline/skills/improve-codebase-architecture/SKILL.md:71`
