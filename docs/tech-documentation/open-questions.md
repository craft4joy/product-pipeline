# Open questions — product-pipeline

## Unknown

### U1 Who enforces the write-code gate at runtime?
- Checked: all nine write-code `SKILL.md` files and their in-folder references — only `auto-build` names the phase rule (its spec half may run in `specification`); none states the `write-code` profile gate, which lives in `pipeline-rules/PROFILE.md`, `LIFECYCLE.md`, `ask-matt` and setup only
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: an idea through `/triage` if the gate should be stated in the write-code skills; the answer is recorded with `/documentation answer product-pipeline`

### U2 Does a draft PR from implement-spec violate `merge-request: never`?
- Checked: `implement-spec` opens a draft PR when the tracker closes through PRs, with no reference to `write-code.merge-request` or `write-code.push`; whether `never` prohibits that draft PR is ambiguous from the two texts together. `auto-build` does read both keys and stops on an ask, which makes the contrast sharper
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: `/to-questionnaire` with this item as the gap; the answer is recorded with `/documentation answer product-pipeline`

### U3 Who commits and pushes in pr and diagnosing-bugs?
- Checked: `pr` is a body template only (no create or push instruction); `diagnosing-bugs` requires the hypothesis in a commit or PR message but names no commit step; `code-review` step 6 now ends with the fix list or a decision ticket (the FINDINGS policy), which settles who fixes there
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: `/to-questionnaire` with this item as the gap; recorded with `/documentation answer product-pipeline`

### U4 What does invocation without `disable-model-invocation` mean?
- Checked: the key appears only as `true` in some skills; `grilling`, `domain-modeling`, `research`, `prototype`, `check`, `tech-documentation`, `collect` and others lack it, and no file defines the semantics of its absence (the OpenCode parser reads it as `autoinvoke: disabled !== "true"`)
- Asked: — (raised at creation, 2026-12-14)
- Owner: maintainer of the plugin repo (the PM)
- Answer path: the OpenCode parser and the Claude Code docs are the sources; once known, `/documentation update product-pipeline` writes the fact

### U5 Is `skills/index.json` consumed by anything, and what do its versions mean?
- Checked: `src/index.ts` enumerates `skills/` directories and never reads the catalog; no reader or version-meaning was found in the repo
- Asked: — (raised at creation, 2026-12-14)
- Owner: maintainer of the plugin repo (the PM)
- Answer path: search the repo and the consumer side; once known, `/documentation update product-pipeline` writes the fact

### U6 Why does `solo-builder.yaml` omit `write-code.repo`?
- Checked: the example's write-code map has no `repo:` key although PROFILE.md's template requires the concept; no file states the default when absent, or whether the omission is intentional
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: `/to-questionnaire` with this item as the gap; recorded with `/documentation answer product-pipeline`

### U7 How does publish know a changelog entry is newer than the last published one?
- Checked: `publish` §2 states the rule and §3 compares copy against composed body; no last-published marker or mechanism is named anywhere in the skill
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: `/to-questionnaire` with this item as the gap; recorded with `/documentation answer product-pipeline`

### U8 What happens with partially readable implementation tickets in a spec-test run?
- Checked: the due-case rule covers "when implementation tickets are readable" and "otherwise every case is due"; the partially readable case is unspecified
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: `/to-questionnaire` with this item as the gap; recorded with `/documentation answer product-pipeline`

### U9 Where does research save its findings when a feature ticket drives it?
- Checked: the skill says "where the repo already keeps such notes… if none, somewhere sensible and say where"; wayfinder says findings go to `material/`; whether that binds standalone research is unstated
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: `/to-questionnaire` with this item as the gap; recorded with `/documentation answer product-pipeline`

### U10 Do the two plugin versions stay in sync on a shared skills source?
- Checked: at the recorded commit the planning plugin is 0.3.6, the write-code plugin 0.3.3 and `package.json` 0.3.6, all built from the same `./` source; nothing in the repo documents how the three versions are kept consistent
- Asked: — (raised at update, 2026-12-15)
- Owner: PM
- Answer path: the release procedure of the plugin repo is the source; recorded with `/documentation answer product-pipeline`

### U11 Which blocks of status.py are documented?
- Checked: `status.py` gained superseded-trail, band-mismatch and tech-documentation-drift blocks; the flow-lifecycle topic covers the main status blocks, not each of these
- Asked: — (raised at update, 2026-12-15)
- Owner: builder of the next status change
- Answer path: `/documentation update product-pipeline` once the blocks are documented or judged

## Suspected bugs

## Contradictions

### C1 Where does a prototype live after it answers its question?
- Checked: `prototype` says commit it to a throwaway branch with a pointer on the implementation issue; `wayfinder` says save a prototype ticket's prototype under `prototypes/` and link it under Assets; neither reconciles which governs
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: `/triage` the contradiction as an idea; the settled rule is then recorded with `/documentation answer product-pipeline`

### C2 Where does a questionnaire document go?
- Checked: `to-questionnaire` writes `to-questionnaire-<slug>.md` in the current directory; `grill-with-docs` says the document goes to `material/`; no move/rename step is stated in either
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: `/triage` the contradiction as an idea; recorded with `/documentation answer product-pipeline`

### C3 What record does a wholly clean lint run write?
- Checked: `check` says a run without findings still writes its record; `RUN-RECORD.md` says a lint run writes one record per feature it has findings for and repo-wide findings are recorded nowhere
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: `/triage` the contradiction as an idea; recorded with `/documentation answer product-pipeline`

### C4 Does the citation-check fail-list match the citation checker?
- Checked: `DOCUMENTATION-FORMAT.md`'s fail list omits the missing-index/sources/open-questions failures the script implements, and the checker also reads any backticked `<word>/<word>` as a citation; the script's docstring says the rules checked are listed in `DOCUMENTATION-FORMAT.md`
- Asked: — (raised at creation, 2026-12-14)
- Owner: PM
- Answer path: the checker and its format file are both in the plugin repo: `/documentation update product-pipeline` after they agree
