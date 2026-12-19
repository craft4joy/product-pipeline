# Flow and lifecycle

The fixed shape every profile instantiates: the ten core rules, the lifecycle states and markers, the changelog trigger, where files live, and how status is derived.

## Core rules

- Fixed in every profile:

- Every piece of knowledge has exactly one home; everything else links to it [code] `product-pipeline/skills/pipeline-rules/SKILL.md:20`
- The spec is generated from the records, never edited by hand [code] `product-pipeline/skills/pipeline-rules/SKILL.md:21`
- Every decision is recorded with its reason; no reason after the ask → no entry, the decision stands complete in its decision ticket's Answer [code] `product-pipeline/skills/pipeline-rules/SKILL.md:22`
- Facts are looked up, decisions are asked [code] `product-pipeline/skills/pipeline-rules/SKILL.md:23`
- Knowledge is read back: the next question starts from what is already settled [code] `product-pipeline/skills/pipeline-rules/SKILL.md:24`
- One mechanism for every change: a decision ticket on the feature's map [code] `product-pipeline/skills/pipeline-rules/SKILL.md:25`
- The spec is the source of truth until the truth handover, the code after it [code] `product-pipeline/skills/pipeline-rules/SKILL.md:26`
- Status is derived from the files, never written by hand [code] `product-pipeline/skills/pipeline-rules/SKILL.md:27`
- Each skill does one task [code] `product-pipeline/skills/pipeline-rules/SKILL.md:28`
- Every decision with a PM-given reason is listed in its `reasons.md` with it [code] `product-pipeline/skills/pipeline-rules/SKILL.md:29`
- A decision still without one after the ask stands in its decision ticket's Answer [code] `product-pipeline/skills/pipeline-rules/SKILL.md:29`
- What was decided lives in its decision ticket [code] `product-pipeline/skills/pipeline-rules/SKILL.md:29`
- A finding is fixed in the run when the spec is right and the fix certain; otherwise it becomes a decision ticket, and the run stops [code] `product-pipeline/skills/pipeline-rules/FINDINGS.md:26` `product-pipeline/skills/pipeline-rules/FINDINGS.md:37`

## Vocabulary

- Always "decision ticket" or "implementation ticket", never a bare "ticket"; always say "reason" [code] `product-pipeline/skills/pipeline-rules/SKILL.md:41` `product-pipeline/skills/pipeline-rules/SKILL.md:42`
- Only `publish`, `to-tickets`, `triage` (to the tracker) and the write-code skills (branches) write outside the repo's files; every other skill reads at most [code] `product-pipeline/skills/pipeline-rules/SKILL.md:46`
- With `git.commits: by-hand` no skill stages, commits or pushes and none offers to [code] `product-pipeline/skills/pipeline-rules/SKILL.md:50`
- The one exception to by-hand commits: a commit the PM asks for in so many words, which is run as asked [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:92`
- The write-code skills with `write-code` on commit on the feature branch whatever this key says [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:92`
- A skill otherwise ends by naming the files it changed [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:92`
- Without `pipeline.yaml`, skills work with PROFILE.md defaults and say once that setup writes one [code] `product-pipeline/skills/pipeline-rules/SKILL.md:54`

## Lifecycle

- Fixed states: `idea → backlog → selected → specification → review → finished`, then the profile's `downstream` states in order [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:5` `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:6`
- Idea side exits are `wontfix`, `already-exists`, `merged` [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:7`
- An idea's state is its file's `Status:` line [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:26`
- A feature's state is its map's `State:` line, written by `wayfinder` on the PM's word and by `auto-build`'s build move [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:27`
- Every other piece of a feature's or idea's status is derived from the files [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:28`
- Marker `tracking-from`: from this state on, a decision ticket filed in it is due for the changelog entry of the next `to-spec` run [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:34`
- Marker `build-state`: the state the feature is built in; `to-tickets` output is worked here [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:35`
- With write-code on, the write-code skills run in `build-state`, except `auto-build`'s spec half, which runs in `specification` [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:35`
- Marker `truth-handover`: on entering it the spec is frozen, its behaviour rules fold into the tech-documentation (when used), and no further decision tickets are filed [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:36`
- Source of truth before `finished`: the records (decision tickets, `reasons.md`); the spec renders them; a deviation is settled by a decision ticket [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:42`
- Source of truth from `finished` to the handover: the spec; the build is tested against it; spec right → fix the build, build right → decision ticket, regenerated spec [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:43`
- Source of truth after the handover: the code; the tech-documentation describes it; a deviation is settled by a new idea linked to the frozen feature [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:44`
- A build never changes behaviour without a decision record [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:46`
- Every decision ticket records the state the feature was in when it was filed, in the profile's own state names [code] `product-pipeline/skills/pipeline-rules/LIFECYCLE.md:56`

## The main flow

- `idea → /triage → /wayfinder → /grill-with-docs → /to-spec → /check · /spec-review → finished → /to-tickets → downstream → truth handover` [code] `product-pipeline/skills/ask-matt/SKILL.md:40`
- Check/review findings return as decision tickets to `wayfinder`, as do downstream decision tickets [code] `product-pipeline/skills/ask-matt/SKILL.md:45` `product-pipeline/skills/ask-matt/SKILL.md:49`
- `/triage` captures, verifies, scopes, polishes, ranks and selects; a selected idea starts a feature in `/wayfinder` [code] `product-pipeline/skills/ask-matt/SKILL.md:53`
- `/wayfinder` charts the map (destination first, then decision tickets), is where every later change enters, and writes the state on the PM's word, `auto-build`'s build move being the other writer [code] `product-pipeline/skills/ask-matt/SKILL.md:54`
- `/grill-with-docs` works the frontier; answers land in the ticket, reasons in `reasons.md`, terms in `GLOSSARY.md` [code] `product-pipeline/skills/ask-matt/SKILL.md:55`
- `/to-spec` regenerates the spec from the records after decision tickets are resolved (plus the interaction spec in the same run when required) and writes the changelog entry when the rules ask [code] `product-pipeline/skills/ask-matt/SKILL.md:56`
- `/check` (cross-effects, quality, lint) and `/spec-review` file findings as decision tickets, back to grilling [code] `product-pipeline/skills/ask-matt/SKILL.md:57`
- `/spec-test plan` writes the test plan from the spec alone; `/to-tickets` cuts the finished spec into implementation tickets with blocking edges carrying their covering test cases [code] `product-pipeline/skills/ask-matt/SKILL.md:58`
- Downstream: `/collect` harvests review comments and build decisions; `/spec-test run`/`change` verdict the build against the spec [code] `product-pipeline/skills/ask-matt/SKILL.md:59`
- `/publish` keeps the outward copy in step after each regeneration when the profile switches it on [code] `product-pipeline/skills/ask-matt/SKILL.md:60`
- `/user-docs` writes one document per audience from `finished` until the handover [code] `product-pipeline/skills/ask-matt/SKILL.md:61`
- Side flows merge onto the main flow: catch-up, a team's rules/spec.md, post-spec changes entering as decision tickets, prototype/research/questionnaire tickets [code] `product-pipeline/skills/ask-matt/SKILL.md:74`
- A foggy thought goes `/grilling` (writes nothing) then `/triage` [code] `product-pipeline/skills/ask-matt/SKILL.md:81`

## Changelog

- `features/<band>/<ID>/CHANGELOG.md` is written only by `to-spec`, when it regenerates the spec [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:3`
- One entry per `to-spec` run, never one per decision ticket [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:7`
- A decision ticket is due when its `State:` is at or past `tracking-from` or it has a `Requested by:` line [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:9`
- A ticket not due is never a candidate again [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:14`
- Line kinds: unprefixed (changed behaviour), `Removed:` (was in the spec), `Ruled out:` (never in the spec), `Terms:` (glossary change that altered spec wording) [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:57`
- `Reversible` and `Reach` are required at/past `finished`, `For whoever builds` at/past `build-state` [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:65` `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:66`
- All three merge from the covered decisions' `Consequences:` lines, and `to-spec` asks the PM for exactly what is missing when required but not on record [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:71`
- The entry covers every due resolved decision ticket whose `Resolved:` stamp is later than the `Generated` stamp of the previous spec [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:15`
- Out-of-scope tickets through their `out-of-scope.md` entry [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:18`
- A due decision ticket with a `Requested by:` line is always shown in the entry [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:20`
- When it changed nothing its line is `No change to the spec: <name> — requested by <name>, <date>` [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:22`
- No requester and no spec change → no entry [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:23`
- The heading is the run's `Generated` stamp, with ` — requested by <names>` when a covered ticket has a requester [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:41` `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:42`
- Entries are newest-first and never rewritten, a correction is a new entry [code] `product-pipeline/skills/pipeline-rules/CHANGELOG-RULES.md:45`

## Layout

- Workspace root: `pipeline.yaml` (profile), `GLOSSARY.md` (terms only), `GLOSSARY-MAP.md` + `glossary/<context>/` only with several contexts [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:15-21`
- Workspace root: `repos.txt` + scripts/pull-repos.sh, `ideas/open/NNNN-<slug>.md`, `ideas/closed/NNNN-<slug>.md`, `.out-of-scope/<concept>.md` [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:15-21`
- Workspace root: `rules/<topic>.md` (+ optional rules/spec.md), `tech-documentation/<product>/`, docs/agents/ (setup output) [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:15-21`
- The workspace root also holds the OpenCode config `opencode.jsonc` with the plugin entries [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:7`
- Feature folder (`features/<band>/<ID>/`): `<ID>-spec.md` (generated, never hand-edited), `<ID>-interaction.md` (only when required; pages as `<ID>-interaction-<page>.md`), `CHANGELOG.md` [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:30`
- Feature folder: `map.md`, `reasons.md`, `out-of-scope.md`, `tickets/<band>/NN-<slug>.md`, `implementation-ticket/<band>/NN-<slug>.md` (only with the local tracker) [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:30`
- Feature folder: tests/test-plan.md, tests/test-run-N.md (never overwritten), `user-docs/<audience>.md`, `prototypes/`, `material/` [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:30`
- Nothing else at the top, unlisted things go to `material/` [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:39`
- Format owners: map/tickets `wayfinder` [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:44`
- Reasons/out-of-scope/rules/glossary `domain-modeling`; idea/`.out-of-scope/` `triage`; spec/interaction/changelog `to-spec`; implementation ticket `to-tickets`; test plan/run `spec-test` [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:48`
- Review file `spec-review`; check record `check` [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:55`
- Collect log `collect`; tech-documentation `tech-documentation`; user docs `user-docs`; filing `wayfinder` [code] `product-pipeline/skills/pipeline-rules/LAYOUT.md:57`

## Status derivation

- Status is derived from the files on every call; nothing is written, nothing remembered [code] `product-pipeline/skills/ask-matt/SKILL.md:22`
- `/ask-matt F-12` (or "what's next") routes to one feature's status, `/ask-matt status` to everything, optionally cut by `--target` [code] `product-pipeline/skills/ask-matt/SKILL.md:14` `product-pipeline/skills/ask-matt/SKILL.md:25`
- `--json` for computing on the result [code] `product-pipeline/skills/ask-matt/SKILL.md:27`
- The script's blocks are relayed as printed [code] `product-pipeline/skills/ask-matt/SKILL.md:28`
- State and flags, Act now, Optional, Waiting, Left over (frozen features), Ideas pointing at this feature, Not derivable, each when present [code] `product-pipeline/skills/ask-matt/SKILL.md:28`
- With no summarising sentence and no dropped line [code] `product-pipeline/skills/ask-matt/SKILL.md:28`
- Every rule behind a line lives in the script, never in the answer [code] `product-pipeline/skills/ask-matt/SKILL.md:32` `product-pipeline/skills/ask-matt/scripts/status.py:1187`
- The spec timestamp is the `Generated YYYY-MM-DD HH:MM` line (file time only without one) [code] `product-pipeline/skills/ask-matt/scripts/status.py:20`
- A record is current when its `Spec as of:` equals that string; a ticket's `Resolved:` is compared against it [code] `product-pipeline/skills/ask-matt/scripts/status.py:22`
- A broken or missing `pipeline.yaml` never hides status: defaults apply with a note [code] `product-pipeline/skills/ask-matt/scripts/status.py:178-188`
- A marker naming a non-state is a profile error and that marker reads as unset [code] `product-pipeline/skills/ask-matt/scripts/status.py:203-209`
- On a non-frozen feature, frontier tickets (grilling → `/grill-with-docs`, other types → `/wayfinder`) and a stale spec are Act now [code] `product-pipeline/skills/ask-matt/scripts/status.py:847-858`
- Claimed and blocked tickets wait, blocked naming their blockers [code] `product-pipeline/skills/ask-matt/scripts/status.py:847-858`
- Open fog is Optional — on a frozen feature, open/claimed tickets are Not derivable and `todo()` items (fog, stale spec) are Left over without a command [code] `product-pipeline/skills/ask-matt/scripts/status.py:763-768`
- A feature at or past `tracking-from` is flagged "changelog entries are written" in the status; the status derives no missing changelog entries [code] `product-pipeline/skills/ask-matt/scripts/status.py:1167-1168`
- In status (everything) mode only, an upstream line shows the `Last checked` date from repos/product-pipeline/UPSTREAM.md (else a root `UPSTREAM.md`) [code] `product-pipeline/skills/ask-matt/scripts/status.py:1127-1133`
- The upstream line points at ./scripts/check_upstream.sh [code] `product-pipeline/skills/ask-matt/scripts/status.py:1127-1133`
- No upstream line is shown when neither UPSTREAM.md file exists [code] `product-pipeline/skills/ask-matt/scripts/status.py:1127-1133`
- Open migrations (above `pipeline-version`, missing = oldest) are named in both modes [code] `product-pipeline/skills/ask-matt/scripts/status.py:1140-1153` `product-pipeline/skills/ask-matt/scripts/status.py:1246-1247`
