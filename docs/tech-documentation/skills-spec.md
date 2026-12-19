# Spec and handover skills

From records to a generated spec, its checks, its tests, its tickets, its outward copies and its harvests. Expectations always come from the spec alone.

## to-spec

- Task: regenerate a feature's spec from the records — no interview, the conversation is not a source; something said but not recorded is not in the spec [code] `product-pipeline/skills/to-spec/SKILL.md:3` `product-pipeline/skills/to-spec/SKILL.md:8`
- Argument hint: `[F-12]` [code] `product-pipeline/skills/to-spec/SKILL.md:5`
- Invocation: `disable-model-invocation: true`, invoked with a feature id [code] `product-pipeline/skills/to-spec/SKILL.md:4` `product-pipeline/skills/to-spec/SKILL.md:10`
- Reads: the profile and map [code] `product-pipeline/skills/to-spec/SKILL.md:24` `product-pipeline/skills/to-spec/SKILL.md:30`
- Active `reasons.md` entries (superseded only to name what was replaced) [code] `product-pipeline/skills/to-spec/SKILL.md:32`
- Resolved tickets' active Answer parts, reasonless unsuperseded parts and `### Facts` (a `Corrects <NN>:` fact in its newest form) [code] `product-pipeline/skills/to-spec/SKILL.md:33`
- An out-of-scope ticket's active part as a known gap tagged `· known gap` [code] `product-pipeline/skills/to-spec/SKILL.md:34` `product-pipeline/skills/to-spec/SKILL.md:36`
- Every `out-of-scope.md` entry; `GLOSSARY.md`, the decisions' topic rule files, and rules/spec.md when present (read every run) [code] `product-pipeline/skills/to-spec/SKILL.md:37`
- Never sources: open or claimed tickets, Not yet specified, `material/`, the previous spec (kept only for changelog comparison) [code] `product-pipeline/skills/to-spec/SKILL.md:38` `product-pipeline/skills/to-spec/SKILL.md:57`
- Refusals: no map → `/wayfinder` charts one, stop [code] `product-pipeline/skills/to-spec/SKILL.md:25`
- `Frozen:` with the frozen header already everywhere → refuse (spec is history, code is truth, a wish is a new idea) [code] `product-pipeline/skills/to-spec/SKILL.md:26`
- `Frozen:` with the header missing → one last run renders it and writes no changelog [code] `product-pipeline/skills/to-spec/SKILL.md:27`
- Cross-checks settle nothing here: contradicting active decisions, a decision against a rule without `Deviates:`, a term against the glossary [code] `product-pipeline/skills/to-spec/SKILL.md:40`
- Cross-checks settle nothing here: a reasonless decision (rendered all the same), a team rule asking for unheld content, interaction mismatches [code] `product-pipeline/skills/to-spec/SKILL.md:40`
- Each cross-check is named in the report and settled by a decision ticket via `/wayfinder` [code] `product-pipeline/skills/to-spec/SKILL.md:40`
- Writes the whole spec file every run (never a patch, by this skill or by hand), header carrying the run's timestamp [code] `product-pipeline/skills/to-spec/SKILL.md:49` `product-pipeline/skills/to-spec/SKILL.md:50`
- Decisions become Behaviour rules, facts appear under Assumptions only [code] `product-pipeline/skills/to-spec/SKILL.md:51`
- Spec weight from the map: `full` is the default (every template section) [code] `product-pipeline/skills/to-spec/SPEC-RULES.md:88` `product-pipeline/skills/to-spec/SPEC-RULES.md:91`
- `light` is allowed only for a build-first feature, holds a reduced section set with no user stories/flows/prototypes/interaction spec [code] `product-pipeline/skills/to-spec/SPEC-RULES.md:92`
- Is always upgraded to `full` (cause named) for money, permissions, data-migration or relied-on behaviour [code] `product-pipeline/skills/to-spec/SPEC-RULES.md:100`
- Ranking is MoSCoW: best solution specified whole, `must` unlabelled default, `should`/`could` labelled before the decision id on every rendering, `won't` only in Out of Scope [code] `product-pipeline/skills/to-spec/SPEC-RULES.md:26`
- Only the PM ranks, a must never depends on a lower rank, leaving a rank out is a decision [code] `product-pipeline/skills/to-spec/SPEC-RULES.md:38` `product-pipeline/skills/to-spec/SPEC-RULES.md:42` `product-pipeline/skills/to-spec/SPEC-RULES.md:44`
- Functional boundary: only what a user or outside system observes (capabilities, rules, limits, defaults, permissions, shown texts/numbers/states, noticed timing) [code] `product-pipeline/skills/to-spec/SPEC-RULES.md:53`
- No data model, code, architecture or internal computation — technical limits are written as the behaviour they cause [code] `product-pipeline/skills/to-spec/SPEC-RULES.md:60`
- Rendering: current state only, no history, round ids or decision ticket numbers [code] `product-pipeline/skills/to-spec/SPEC-RULES.md:10` `product-pipeline/skills/to-spec/SPEC-RULES.md:11`
- Decision ids stay as plain `(D-23)` tags, reasons are not restated; glossary terms verbatim; unfilled sections get `_(nothing on record yet)_`, never invented content [code] `product-pipeline/skills/to-spec/SPEC-RULES.md:12`
- Bullets one clause each, tables for cases, Mermaid for flows [code] `product-pipeline/skills/to-spec/SPEC-RULES.md:19`
- Interaction spec (when the map requires it and weight is `full`): a second view of the same decisions [code] `product-pipeline/skills/to-spec/SKILL.md:53` `product-pipeline/skills/to-spec/SKILL.md:54`
- Interaction spec content: navigation, screen states, click-through, shown-on-interaction; no visual design [code] `product-pipeline/skills/to-spec/INTERACTION-TEMPLATE.md:9`
- The interaction spec is generated in the same run with the same timestamp, never restating a rule (limits appear only as the behaviour rule's id) [code] `product-pipeline/skills/to-spec/INTERACTION-TEMPLATE.md:9`
- Files the map no longer calls for are deleted [code] `product-pipeline/skills/to-spec/SKILL.md:56`
- Changelog candidates are decision tickets with `Status: resolved` or `out-of-scope` whose `Resolved:` stamp is later than the `Generated` stamp of the previous spec, all of them when there is none [code] `product-pipeline/skills/to-spec/SKILL.md:61`
- Due is `State:` at or past `tracking-from` or a `Requested by:` line, not due means left out and never a candidate again [code] `product-pipeline/skills/to-spec/SKILL.md:62`
- The changelog file is created lazily under the heading `# Changelog — <ID>` [code] `product-pipeline/skills/to-spec/SKILL.md:68`
- Required-but-unrecorded `Consequences:` fields are the one question this skill asks the PM [code] `product-pipeline/skills/to-spec/SKILL.md:69` `product-pipeline/skills/to-spec/SKILL.md:70`

## check

- Task: check a feature's spec or the whole knowledge base and file findings as decision tickets — autonomous, no interview [code] `product-pipeline/skills/check/SKILL.md:3`
- Resolving is `grill-with-docs`' job [code] `product-pipeline/skills/check/SKILL.md:9`
- Argument hint: `[F-12] [cross-effects | quality | lint]` [code] `product-pipeline/skills/check/SKILL.md:4`
- Kinds: `cross-effects` (hidden effects on other features, rules and tech-documentation, reversed decisions), `quality` (gate over the generated spec) [code] `product-pipeline/skills/check/SKILL.md:3`
- Kinds: `lint` (contradictions, orphans and overtaken claims repo-wide); argument hint `[F-12] [cross-effects | quality | lint]` [code] `product-pipeline/skills/check/SKILL.md:3`
- No `disable-model-invocation` line in its frontmatter [code] `product-pipeline/skills/check/SKILL.md:1`
- Cross-effects/quality need a feature id and a generated spec (no spec → `to-spec` first, stop); lint takes no feature id and ignores one given [code] `product-pipeline/skills/check/SKILL.md:21` `product-pipeline/skills/check/SKILL.md:22`
- With no kind given: a kind is due when no run record exists or the spec changed since the newest (`Spec as of:` differs from the spec header) [code] `product-pipeline/skills/check/SKILL.md:28`
- With no kind given: one due runs it, both due runs cross-effects then quality, none due asks [code] `product-pipeline/skills/check/SKILL.md:28`
- Lint is never due on its own, only offered [code] `product-pipeline/skills/check/SKILL.md:30`
- Steps: read the profile (and map); run the kind's method; write the run record [code] `product-pipeline/skills/check/SKILL.md:41`
- File findings per FILING (origin `check`), except repo-wide lint and frozen-feature findings marked `reported only`; link each ticket into the record [code] `product-pipeline/skills/check/SKILL.md:44`
- Report counts, one line per finding, the filed decision tickets by number and title, files changed [code] `product-pipeline/skills/check/SKILL.md:46`
- Run records live at `features/<band>/<ID>/material/check-<kind>-N.md`, numbered per kind, never rewritten [code] `product-pipeline/skills/check/RUN-RECORD.md:3` `product-pipeline/skills/check/RUN-RECORD.md:24`
- Header copies the spec timestamp exactly and carries a `Tickets:` line with the numbers of the filed decision tickets or `none` [code] `product-pipeline/skills/check/RUN-RECORD.md:25`
- A run without findings still writes its record, says the spec is clean for this kind, and files no decision ticket; a lint run writes one record per feature it has findings for [code] `product-pipeline/skills/check/SKILL.md:48`
- Cross-effects: expected build work inside the feature's scope (new entries, implied logic, builder defects) is no finding [code] `product-pipeline/skills/check/CROSS-EFFECTS.md:34`
- Cross-effects: a finding is observable behaviour outside the scope changing as a side effect, or a reversal of an active decision elsewhere without `supersedes`/`Deviates:` [code] `product-pipeline/skills/check/CROSS-EFFECTS.md:34`
- Cross-effects reads other features in their own spec and reasons, frozen ones included [code] `product-pipeline/skills/check/CROSS-EFFECTS.md:34`
- Quality grades: BLOCKER (`B-n`, whoever builds/tests would guess), WARNING (`W-n`, likely question or wrong reading), INFO (`I-n`, worth a look); ids count per grade per run [code] `product-pipeline/skills/check/QUALITY-CHECKLIST.md:19`
- Every finding quotes its passage [code] `product-pipeline/skills/check/QUALITY-CHECKLIST.md:11`
- Quality categories run end to end before findings are written: statement of purpose, behaviour rules, traceability to active decisions, glossary conformance, scope line [code] `product-pipeline/skills/check/QUALITY-CHECKLIST.md:51`
- Quality categories: scenario coverage, rule/documentation agreement, known-gap and assumption honesty, interaction spec; SPEC-RULES/team-rule conformance [code] `product-pipeline/skills/check/QUALITY-CHECKLIST.md:51`
- Lint finding groups: contradictions (opposite active decisions, decision-vs-rule, rule-vs-tech-documentation) [code] `product-pipeline/skills/check/LINT.md:13`
- Lint finding groups: orphans (entry without ticket, resolved ticket without entry or map line, selected idea without feature, dangling links) [code] `product-pipeline/skills/check/LINT.md:13`
- Lint finding groups: overtaken claims (rule on superseded sources, retired rule sections, unused terms, same term with two meanings, maps out of step) [code] `product-pipeline/skills/check/LINT.md:13`

## spec-review

- Task: peer review of a spec by a second PM — passages are marked, the answer the records already hold is given, only what stays open becomes decision tickets [code] `product-pipeline/skills/spec-review/SKILL.md:3`
- `status` shows what earlier remarks became [code] `product-pipeline/skills/spec-review/SKILL.md:3`
- Argument hint: `[F-12] [status | section | remark]` [code] `product-pipeline/skills/spec-review/SKILL.md:4`
- Invocation: `disable-model-invocation: true`; local files only, handover between PMs by git [code] `product-pipeline/skills/spec-review/SKILL.md:5` `product-pipeline/skills/spec-review/SKILL.md:14`
- Reviewer identity is `git config user.name` kebab-cased, confirmed once, their file reused [code] `product-pipeline/skills/spec-review/SKILL.md:16`
- Answers come from records only — no record, say so, never guess [code] `product-pipeline/skills/spec-review/SKILL.md:17`
- Only the reviewer's accept closes a remark, and earlier exclusions never veto one [code] `product-pipeline/skills/spec-review/SKILL.md:18`
- The quote is the anchor (line numbers shift) [code] `product-pipeline/skills/spec-review/SKILL.md:42`
- Lookup covers this feature's active reasons, open tickets, out-of-scope, known gaps and changelog, plus the context lookup beyond it [code] `product-pipeline/skills/spec-review/SKILL.md:46` `product-pipeline/skills/spec-review/SKILL.md:47`
- Reviewer outcomes: accept → dropped, nothing written [code] `product-pipeline/skills/spec-review/SKILL.md:65`
- Object/change/re-raise → open remark with the reviewer's reason [code] `product-pipeline/skills/spec-review/SKILL.md:66`
- Nothing on record → `unanswered` [code] `product-pipeline/skills/spec-review/SKILL.md:67`
- Spec against a rule without `Deviates:` → `rule-conflict` [code] `product-pipeline/skills/spec-review/SKILL.md:69`
- Each open remark is appended to `material/review-<reviewer>.md` (append-only, never edited; kinds `unanswered`/`objection`/`change`/`rule-conflict`/`re-raise`) [code] `product-pipeline/skills/spec-review/REVIEW-FILE-FORMAT.md:3`
- Each open remark is filed per FILING with origin `review` [code] `product-pipeline/skills/spec-review/REVIEW-FILE-FORMAT.md:3`
- `status` derives each remark's fate from its ticket (open→waiting, claimed→in work, resolved→Answer and reasons, out-of-scope→entry with reason) [code] `product-pipeline/skills/spec-review/SKILL.md:93`
- `status` says "passage changed since the review" when the quote is gone from the current spec [code] `product-pipeline/skills/spec-review/SKILL.md:93`

## spec-test

- Task: a test plan from the spec alone, and a verdict per case against the delivered build or one change [code] `product-pipeline/skills/spec-test/SKILL.md:3`
- The build is judged against the spec, never against the implementation tickets [code] `product-pipeline/skills/spec-test/SKILL.md:10`
- Argument hint: `[plan | run | change <ref>] F-12` [code] `product-pipeline/skills/spec-test/SKILL.md:4`
- Invocation: `disable-model-invocation: true` [code] `product-pipeline/skills/spec-test/SKILL.md:5`
- Modes `plan`, `run`, `change <ref>`; no mode → plan when the plan is missing or older than the spec, else run [code] `product-pipeline/skills/spec-test/SKILL.md:33`
- Reference is the generated spec (plus interaction files and `GLOSSARY.md`) alone; tickets/MRs/notes only point at code [code] `product-pipeline/skills/spec-test/SKILL.md:16`
- Spec silent or self-contradicting → SPEC UNCLEAR, never filled from the build [code] `product-pipeline/skills/spec-test/SKILL.md:18`
- Code is read, never written [code] `product-pipeline/skills/spec-test/SKILL.md:19`
- Stops: a `Frozen:` map (spec is history) or no generated spec (`to-spec` first) [code] `product-pipeline/skills/spec-test/SKILL.md:25` `product-pipeline/skills/spec-test/SKILL.md:26`
- Plan derives one or more cases from every behaviour rule with its conditions, every scenario, every allowed/denied role, every default/boundary/combination [code] `product-pipeline/skills/spec-test/SKILL.md:40`
- Plan derives cases from every out-of-scope entry ("verify not built"), every interaction item, and every "Spec rules without a case" from the newest run [code] `product-pipeline/skills/spec-test/SKILL.md:40`
- Undefined expectations stay, marked unclear with the precise question [code] `product-pipeline/skills/spec-test/SKILL.md:47`
- An unclear case is filed as a decision ticket (origin `test`), the case carrying its `Decision ticket:` link [code] `product-pipeline/skills/spec-test/SKILL.md:52` `product-pipeline/skills/spec-test/SKILL.md:53`
- Case ids `T<section>.<n>` are stable while the rule is unchanged and never reused [code] `product-pipeline/skills/spec-test/TEST-PLAN-FORMAT.md:56`
- Every case names what it covers [code] `product-pipeline/skills/spec-test/TEST-PLAN-FORMAT.md:57`
- A plan whose `Spec as of:` differs from the spec header is rewritten before a run [code] `product-pipeline/skills/spec-test/TEST-PLAN-FORMAT.md:64`
- Run snapshots plan, spec and per-location branch+commit [code] `product-pipeline/skills/spec-test/SKILL.md:62`
- When implementation tickets are readable, a case whose tickets are all unfinished is `not due` (no verdict), otherwise due [code] `product-pipeline/skills/spec-test/SKILL.md:63`
- One read-only sub-agent per spec area in parallel, verdicts without evidence go back [code] `product-pipeline/skills/spec-test/SKILL.md:64` `product-pipeline/skills/spec-test/SKILL.md:65`
- Verdicts: PASS, FAIL (with `differs`/`partial`/`not built`), SPEC UNCLEAR, NOT TESTABLE — each with evidence (code `path:line` or named observation) [code] `product-pipeline/skills/spec-test/VERDICTS.md:12`
- A verdict without evidence is not written [code] `product-pipeline/skills/spec-test/VERDICTS.md:19`
- Build matching ticket but not spec is FAIL, stricter-than-spec is FAIL, added unmentioned behaviour is SPEC UNCLEAR [code] `product-pipeline/skills/spec-test/VERDICTS.md:23`
- Settling with the PM: FAIL + spec right → "For whoever builds" (plus a dated Test-deviations line in the covering local ticket) [code] `product-pipeline/skills/spec-test/SKILL.md:71-74`
- Settling with the PM: FAIL + build right or SPEC UNCLEAR → decision ticket (origin `test`); NOT TESTABLE → listed for manual confirmation [code] `product-pipeline/skills/spec-test/SKILL.md:71-74`
- A should/could FAIL may instead be left out by decision ticket — a must has no such pick [code] `product-pipeline/skills/spec-test/SKILL.md:80`
- Change mode verdicts one pinned change (fixed point, branch or PR/MR): touched rules are mapped first (no plan → plan first) [code] `product-pipeline/skills/spec-test/SKILL.md:92`
- Change mode names uncovered added behaviour SPEC UNCLEAR; the run is written with `Scope: change <ref>` and untouched cases left out [code] `product-pipeline/skills/spec-test/SKILL.md:92`

## to-tickets

- Task: break the finished spec into tracer-bullet implementation tickets, each declaring its blockers, the spec rules and interaction parts it delivers [code] `product-pipeline/skills/to-tickets/SKILL.md:3`
- The test-plan cases covering it, published to the profile's tracker [code] `product-pipeline/skills/to-tickets/SKILL.md:3`
- Argument hint: `[F-12]` [code] `product-pipeline/skills/to-tickets/SKILL.md:5`
- Invocation: `disable-model-invocation: true` [code] `product-pipeline/skills/to-tickets/SKILL.md:4`
- Stops: `State:` before `finished` (spec not final), a `Frozen:` map (code is truth, offer a linked idea), or open/claimed decision tickets (listed by name and asked about before cutting) [code] `product-pipeline/skills/to-tickets/SKILL.md:22`
- Reads the spec (the only input for what to build), interaction specs, active reasons, `GLOSSARY.md` [code] `product-pipeline/skills/to-tickets/SKILL.md:30`
- Reads the test plan when it exists (missing → suggest `/spec-test plan` first, continue only on the PM's word) [code] `product-pipeline/skills/to-tickets/SKILL.md:30`
- Existing implementation tickets (cut only for decisions they do not deliver; name ones a superseded decision made stale) [code] `product-pipeline/skills/to-tickets/SKILL.md:31`
- Slices are vertical (complete through every layer), demoable alone, sized to one fresh context window, prefactoring first [code] `product-pipeline/skills/to-tickets/SKILL.md:45` `product-pipeline/skills/to-tickets/SKILL.md:46`
- Wide refactors sequence as expand–migrate–contract instead, green promised only at the final integration when batches cannot stay green [code] `product-pipeline/skills/to-tickets/SKILL.md:68`
- Rank shapes the cut: one rank per slice where separable, must never bundled with could and never blocked by should/could; each ticket carries a `Rank:` (its highest rule rank) [code] `product-pipeline/skills/to-tickets/SKILL.md:54`
- The list is numbered must, should, could [code] `product-pipeline/skills/to-tickets/SKILL.md:57`
- Done when every active decision is delivered by a ticket, every interaction element/state is named, and every test-plan case is carried; leftovers are named and asked [code] `product-pipeline/skills/to-tickets/SKILL.md:66`
- The breakdown is quizzed (granularity, edges, merge/split; offer to hand it to whoever builds) and iterated until approved; only then published [code] `product-pipeline/skills/to-tickets/SKILL.md:83` `product-pipeline/skills/to-tickets/SKILL.md:87`
- Local tracker: one file per ticket at `features/<band>/<ID>/implementation-ticket/<band>/<NN>-<slug>.md`, numbered from 01 in dependency order [code] `product-pipeline/skills/to-tickets/SKILL.md:93`
- Real tracker: one issue per ticket in dependency order, native blocking where available, links collected in the map's `## Implementation tickets` [code] `product-pipeline/skills/to-tickets/SKILL.md:94`
- Real tracker: issues are parented to the spec issue when publishing is on and one exists (none yet → say so and offer `/publish` first) [code] `product-pipeline/skills/to-tickets/SKILL.md:94`
- The spec issue is never closed or modified [code] `product-pipeline/skills/to-tickets/SKILL.md:94`
- Acceptance criteria are the test-plan cases by id and title; own criteria only where no case covers a rule, and that is said in the quiz [code] `product-pipeline/skills/to-tickets/SKILL.md:130` `product-pipeline/skills/to-tickets/SKILL.md:120`
- Local-file tickets carry `Decisions during the build` and `Test deviations` sections [code] `product-pipeline/skills/to-tickets/SKILL.md:124`

## publish

- Task: keep the outward copy of the spec (spec issue and/or wiki page) in step after each regeneration [code] `product-pipeline/skills/publish/SKILL.md:3`
- The generated file stays home and is never edited to fit its copy [code] `product-pipeline/skills/publish/SKILL.md:85`
- Argument hint: `[F-12]` [code] `product-pipeline/skills/publish/SKILL.md:5`
- Invocation: `disable-model-invocation: true`; push-only — it never reads decisions, comments or states back (that is `collect`) [code] `product-pipeline/skills/publish/SKILL.md:4` `product-pipeline/skills/publish/SKILL.md:13`
- Preconditions stop with the failing one named: a target on [code] `product-pipeline/skills/publish/SKILL.md:34`
- Preconditions: the workflow file for each enabled target present (spec-issue: non-local tracker plus docs/agents/issue-tracker.md; wiki: docs/agents/publish.md) [code] `product-pipeline/skills/publish/SKILL.md:34`
- Preconditions also need access that works (wizard when a human must provide it), a spec at least as new as its newest resolved ticket, and interaction files sharing the spec's `Generated` string [code] `product-pipeline/skills/publish/SKILL.md:34`
- The composed body is the spec complete (interaction files complete below it, in map order), with one added first line pointing home ("comment here, edit there"); title `Spec <ID>: <feature title>` [code] `product-pipeline/skills/publish/SKILL.md:41`
- Relative links rewritten into the repo; a newer changelog entry is posted as a comment [code] `product-pipeline/skills/publish/SKILL.md:46`
- Hard stop before writing: show creates/old→new per changed section (a foreign edit is shown as about-to-be-overwritten, with `collect` offered first), ask once; equal copies say "already in step" [code] `product-pipeline/skills/publish/SKILL.md:54`
- Half-failed writes are safe to re-run [code] `product-pipeline/skills/publish/SKILL.md:80`
- Writes create-once then replace: spec issue (`Spec issue:` into the map header), wiki page (`Wiki page:` into the map), each via the workflow file's named operations [code] `product-pipeline/skills/publish/SKILL.md:65`
- Nothing else from the feature folder is ever published [code] `product-pipeline/skills/publish/SKILL.md:84`

## user-docs

- Task: user documentation per audience, written from the generated spec alone and organised by task; modes `create`, `update`, `status` [code] `product-pipeline/skills/user-docs/SKILL.md:3`
- Argument hint: `[create | update | status] F-12 [audience]` [code] `product-pipeline/skills/user-docs/SKILL.md:4`
- Invocation: `disable-model-invocation: true` [code] `product-pipeline/skills/user-docs/SKILL.md:5`
- Only `features/<band>/<ID>/user-docs/<audience>.md` is written — publishing a document is the PM's step [code] `product-pipeline/skills/user-docs/SKILL.md:30`
- Behaviour comes from the spec alone (plus glossary terms) [code] `product-pipeline/skills/user-docs/SKILL.md:25`
- Navigation paths, UI labels and shown-on-interaction come from the interaction spec when present, quoted exactly; conversation/build/prototype are not sources [code] `product-pipeline/skills/user-docs/SKILL.md:25`
- Spec silence is reported, never guessed — placeholders cover only screenshot/label/path/PM-supplied detail [code] `product-pipeline/skills/user-docs/SKILL.md:27`
- Create inventories every spec item into exactly one document place or a stated ground (stories→tasks, rules→steps/limits, scenarios→what-you-see/limits/questions, permissions→who-can-use) [code] `product-pipeline/skills/user-docs/SKILL.md:53`
- Create places out-of-scope→what-it-does-not-do when a reader would look for it, known gaps→internal notes only with `internal-notes: on` [code] `product-pipeline/skills/user-docs/SKILL.md:53`
- Create leaves out dependencies, assumptions, prototypes and unobservable content [code] `product-pipeline/skills/user-docs/SKILL.md:53`
- Update patches and never rewrites (PM-completed passages stay), is refused on a frozen feature [code] `product-pipeline/skills/user-docs/SKILL.md:82`
- Collects changes from changelog entries after the stamp, same-day entries not yet shown [code] `product-pipeline/skills/user-docs/SKILL.md:86`
- Trace-comment ids the spec dropped or gained [code] `product-pipeline/skills/user-docs/SKILL.md:87`
- Update mapping: `Removed:` removes the passage (adding a what-it-does-not-do line when readers would look), `Ruled out:` adds that line when a reader would look for it [code] `product-pipeline/skills/user-docs/SKILL.md:94`
- Update mapping: `Terms:` replaces every old term, `No change to the spec.` moves the stamp only [code] `product-pipeline/skills/user-docs/SKILL.md:94`
- `Spec as of:` moves only when every change is applied or knowingly dropped [code] `product-pipeline/skills/user-docs/SKILL.md:103`
- Status derives per audience (exists, `Status:`, current vs spec stamp, open placeholders by kind) [code] `product-pipeline/skills/user-docs/SKILL.md:120`
- The one write is marking a document `ready`, refused while placeholders are open or it is not current [code] `product-pipeline/skills/user-docs/SKILL.md:120`
- Audiences come from the profile's `user-docs` key (built-in `end-user`/`internal` defaults when absent; `reasons: on` without `internal-notes: on` is an error and stops) [code] `product-pipeline/skills/user-docs/AUDIENCES.md:45`
- Every document carries trace comments (`<!-- from: D-23 -->`) read by update, never shown rendered [code] `product-pipeline/skills/user-docs/DOC-TEMPLATE.md:145`
- Lifecycle: create is allowed as a marked draft before `finished` [code] `product-pipeline/skills/user-docs/SKILL.md:137`
- Update runs after every regeneration until the handover [code] `product-pipeline/skills/user-docs/SKILL.md:145`
- After it, update is refused (the sole exception: a later feature's superseded note on a frozen document) [code] `product-pipeline/skills/user-docs/SKILL.md:149`

## tech-documentation

- Task: create and keep the tech-documentation — what the product does today, every fact with its source and an evidence tag [code] `product-pipeline/skills/documentation/SKILL.md:3`
- Used to document shipped behaviour, repair after code changes, record answers, and fold frozen specs in [code] `product-pipeline/skills/documentation/SKILL.md:3`
- Argument hint: `[create | update | answer | fold] [<product> | F-12]` [code] `product-pipeline/skills/documentation/SKILL.md:4`
- No `disable-model-invocation` line in its frontmatter; a need not met (profile off, no code access) says what is missing and stops [code] `product-pipeline/skills/documentation/SKILL.md:1`
- `DOCUMENTATION-FORMAT.md` is read first every run [code] `product-pipeline/skills/documentation/SKILL.md:12` `product-pipeline/skills/documentation/SKILL.md:25`
- Sourced or absent — an unsourced statement is not written, unknowns go to `open-questions.md` [code] `product-pipeline/skills/documentation/SKILL.md:13`
- One home per fact [code] `product-pipeline/skills/documentation/SKILL.md:14`
- Today only (plans stay in `features/`, terms in `GLOSSARY.md`) [code] `product-pipeline/skills/documentation/SKILL.md:15`
- Run working files go to a scratch folder outside the repo [code] `product-pipeline/skills/documentation/SKILL.md:16`
- Create scopes with the PM in one round (product, surfaces, code location, observability, label language), records source commits, researches one background agent per area [code] `product-pipeline/skills/documentation/SKILL.md:39`
- Create observes a running system when available (no system → every fact is tagged as read in code only, said in `sources.md`), then writes topic files [code] `product-pipeline/skills/documentation/SKILL.md:39`
- Citation-checks to 0 problems and audits with two independent agents whose findings are verified in code [code] `product-pipeline/skills/documentation/SKILL.md:45`
- Update is repair on drift only: re-check every fact citing a changed watched file, judge unwatched changes [code] `product-pipeline/skills/documentation/SKILL.md:56`
- Update verifies spec-tagged facts in touched topic files in code (confirmed → code tag, contradicted → conflict tag) [code] `product-pipeline/skills/documentation/SKILL.md:56`
- Update re-checks citations, runs one audit agent, and refreshes `sources.md` [code] `product-pipeline/skills/documentation/SKILL.md:56`
- Answer records a person's answers to open questions (via `to-questionnaire`): code agrees → fact with a person tag (name and date) plus the citation; code silent → the person tag alone [code] `product-pipeline/skills/documentation/SKILL.md:70`
- Code disagrees → both sides under one `[conflict]`, item stays open [code] `product-pipeline/skills/documentation/SKILL.md:72`
- Fold (handover, `kept-current-by: spec` only) carries a frozen spec's behaviour rules into their topic-file homes tagged with the spec feature id and a spec link [code] `product-pipeline/skills/documentation/SKILL.md:82`
- Fold shows the change old→new to the PM before writing [code] `product-pipeline/skills/documentation/SKILL.md:82`
- Done when every rule is folded or listed as not folded with a reason [code] `product-pipeline/skills/documentation/SKILL.md:92`
- Evidence tags: `[seen]`/`[api]` (running product/API, code citation), `[code]`, `[person: name, date]`, `[conflict]` (both sides beneath, never resolved by the writer), `[spec: <ID>]` (frozen spec, not yet code-verified, links the spec) [code] `product-pipeline/skills/documentation/DOCUMENTATION-FORMAT.md:57`

## collect

- Task: read-only harvest from outside into decision tickets — review comments on the published spec and build behaviour decisions in tickets/MRs, each classified against the current spec [code] `product-pipeline/skills/collect/SKILL.md:3`
- Argument hint: `[F-12] [comments | build] [--all]` [code] `product-pipeline/skills/collect/SKILL.md:4`
- No `disable-model-invocation` line in its frontmatter; never writes outside the repo (no tracker/MR comments, labels or edits) [code] `product-pipeline/skills/collect/SKILL.md:1` `product-pipeline/skills/collect/SKILL.md:13`
- Access is checked before anything: local reads `## Decisions during the build`/`## Comments` in implementation tickets (none → nothing to harvest, stop) [code] `product-pipeline/skills/collect/SKILL.md:23`
- Access: non-local reads through the tracker workflow (missing/failing → say which, stop); a wiki needs its comment-reading workflow or is skipped [code] `product-pipeline/skills/collect/SKILL.md:23`
- Never fall back to guesses [code] `product-pipeline/skills/collect/SKILL.md:27`
- Sources: `comments` (spec issue/wiki page; local tracker without wiki has nothing), `build` (tickets and their MR/PR descriptions) [code] `product-pipeline/skills/collect/SKILL.md:33`
- No argument reads both when their needs are met [code] `product-pipeline/skills/collect/SKILL.md:34`
- Never the diff — that is `spec-test`'s job [code] `product-pipeline/skills/collect/SKILL.md:39`
- Harvest point is the newest `Harvested:` in material/collect-log.md (no log or `--all` → everything since the feature began) [code] `product-pipeline/skills/collect/SKILL.md:45`
- Already-logged items are skipped unless changed since [code] `product-pipeline/skills/collect/SKILL.md:47`
- Classes: `contradicts` and `new detail` become decision tickets (origin `collected`) [code] `product-pipeline/skills/collect/SKILL.md:64`
- `matches` and `tech only` do not; unsure between tech-only and new-detail files as new detail [code] `product-pipeline/skills/collect/SKILL.md:69`
- An item reopening an out-of-scope entry is `contradicts` [code] `product-pipeline/skills/collect/SKILL.md:75`
- A reason found in a source is quoted verbatim in the ticket's Context; none stated → "reason: not stated", never invented [code] `product-pipeline/skills/collect/SKILL.md:79`
- Every item lands in the log with its class and ticket link, and a run with nothing new still appends its `Harvested:` line [code] `product-pipeline/skills/collect/SKILL.md:83` `product-pipeline/skills/collect/SKILL.md:90`
