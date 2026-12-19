# Product Pipeline

The one home of the pipeline's vocabulary. The `pipeline-rules` skill and `CONCEPT.md` link here and define no terms of their own. Terms are adapted from the upstream glossary in `mattpocock/skills` where the concept is shared.

## Language

**PM**:
Short for **Product Manager**; Product Owner is the same role. The person who owns the product and speaks for it in a session: answers a skill's questions, makes the decisions, ranks what is built.
_Avoid_: user, stakeholder

**Issue tracker**:
The place a repo's **issues** live, named by the profile's `issue-tracker`. With the `local` tracker: markdown files under `ideas/<band>/` and `features/<band>/<ID>/implementation-ticket/<band>/`.
_Avoid_: backlog, tracker backend, issue host

**Issue**:
A single tracked unit of work in the **Issue tracker**: an **idea** before triage, an **implementation ticket** once a feature is cut. A **decision ticket** is not an issue; it lives in the feature folder.
_Avoid_: ticket alone

**Decision ticket**:
A `features/<band>/<ID>/tickets/<band>/NN-<slug>.md` file holding one question whose resolution is a decision, not a slice of a build. Always written "decision ticket", never "ticket" alone.
_Avoid_: question, task ticket, ticket

**Answer**:
The `## Answer` section of a **decision ticket**, holding the decisions taken and the facts with their sources.

**Implementation ticket**:
One slice of a build cut from a **Spec**, one file at `features/<band>/<ID>/implementation-ticket/<band>/<NN>-<slug>.md`; distinct from a **Decision ticket**. Always written "implementation ticket".
_Avoid_: ticket

**Triage role**:
A canonical role an **idea** carries: one category role (`bug`, `enhancement`) and one state role (`needs-triage`, `needs-info`, `ready`, `selected`, `wontfix`, `already-exists`, `merged`), written in its `Category:` and `Status:` lines.
_Avoid_: label, tag

**Spec**:
`features/<band>/<ID>/<ID>-spec.md`, the generated description of what a **feature** does, written for whoever builds and tests it. `to-spec` regenerates it in full; nobody edits it by hand.
_Avoid_: requirements doc, spec doc

**Feature**:
One product change tracked under an id such as `F-01`, from its **idea** through the **spec** to release.
_Avoid_: project, epic

**Feature folder**:
`features/<band>/<ID>/`, holding a **feature**'s map, **decision tickets**, **spec**, reasons, out-of-scope list and material.
_Avoid_: feature dir

**Migration**:
One file per plugin release that brings an existing workspace to a new directory structure so that a workspace made under an older layout keeps working. It holds ordered steps, each scripted (`migrations/<plugin-version>-<slug>.sh`) and each detecting its own done-state; it changes where content lives, never what it says. Ships at `migrations/<plugin-version>-<slug>.md`; open while its version is above the workspace's **Pipeline version**.
_Avoid_: upgrade script

**Profile**:
`pipeline.yaml`, a repo's configuration of the pipeline: the downstream states and the three lifecycle markers, gates, target types, issue tracker, publish, tech-documentation, docs, write-code and git settings.
_Avoid_: config, settings

**Pipeline version**:
The plugin version a workspace was last migrated to, held in `pipeline.yaml` as `pipeline-version:`; a workspace without it reads as oldest.
_Avoid_: layout version, schema version

**Idea**:
A wish or problem before any feature exists, one file at `ideas/<band>/<NNNN>-<slug>.md`, from capture through triage to selection. It carries demand, scope and targets.
_Avoid_: request, wish

**Tech-documentation**:
What the product does today, every fact with its source and an evidence tag. Optional (`tech-documentation.use`); kept current as the profile says: `spec` folds each frozen feature's behaviour in at the truth handover, `docs` leaves it to whoever `docs.kept-current-by` names. Not the user-docs (end-user documentation, made by `user-docs`) and not the `docs/` folder, which also holds skill pages and this glossary; in a code repo the tech-documentation is `docs/tech-documentation/`.
_Avoid_: baseline, reference-docs

**Backlog**:
The ranked list of ready **ideas**; never the tool that holds them (that is the **Issue tracker**).
_Avoid_: tracker, queue

**Target**:
One value of a target type (customer, product part, ...) an **idea** or **feature** is specific to; the target types come from the **Profile**.

**Truth handover**:
The moment, set by the profile's `truth-handover` marker, when the **spec** is frozen and the code becomes the source of truth.
_Avoid_: freeze (for the moment; "frozen" names the state after it)

**Check**:
A run that tests a feature's **spec** against other features and rules (`cross-effects`), against a quality checklist (`quality`), or the whole knowledge base (`lint`), and files its findings as **decision tickets**.
_Avoid_: audit, review

**Gate**:
A question the profile's `gates` set on a feature state. A **Decision ticket** that reaches that state is triaged against it in grilling, and if it fails it goes to the profile's `deferred-outcome`.

**Frontier**:
Every item whose blockers are all settled, so it can be worked now. For **Decision tickets** these can be asked now without guessing at answers not yet heard, and grilling asks the whole frontier in one numbered set of questions; for **Implementation tickets** they are ready to be built, and `implement-spec` and `to-tickets` work them.

**Catch-up**:
`/wayfinder catch-up <ID>`, which brings a feature's records and spec level with what was built or decided elsewhere. It is used after the spec fell behind, or when adopting a feature specified outside the pipeline.

**Collector**:
A read-only source of **decision tickets**: review comments on the published spec, decisions made while building, test deviations. `collect` reads them.

**Workspace**:
The folder the pipeline runs in: it holds `pipeline.yaml`, `features/`, `ideas/`, and `repos/`. Where a skill says "read-only outside the workspace", it means this folder, not the **Code repos**.
_Avoid_: repo (alone), project folder

**Code repo**:
A git checkout of the product's code under `repos/`, listed in `repos.txt`. The write-code skills work in the one the profile names as `write-code.repo`; the pipeline otherwise only reads it.
_Avoid_: repo (alone), codebase folder

**Band**:
`open` or `closed`, the folder a feature, **decision ticket**, **implementation ticket** or **idea** sits in, derived from its `State:` or `Status:`; the move rules are in `pipeline-rules/LAYOUT.md`, "Band moves".
_Avoid_: bucket, stage

**Spec issue**:
The one **issue** in the **Issue tracker** that holds the published copy of a **Spec**; the local tracker has none. `publish` keeps it in step.
_Avoid_: epic (a Jira issue type that may carry it)

**Wiki page**:
The second, optional published copy of a **Spec**, one per feature, on the wiki the profile's `publish.wiki` names.

**Outward copy**:
A **Spec issue** or **Wiki page**: the published copy of a **Spec**. The generated file stays the home; `publish` keeps the copy in step and nothing is edited there by hand.

**Test plan**:
`features/<band>/<ID>/tests/test-plan.md`, written by `spec-test plan` from the **Spec** alone: a list of **cases**, each naming the rule or decision it covers.

**Case**:
One entry of a **Test plan**: a check of one expected behaviour of the **Spec**, with an id, the rule or decision it covers and the expectation.

**Test run**:
`features/<band>/<ID>/tests/test-run-N.md`, written by `spec-test run`: one **Verdict** per due **Case**, checked against the delivered build.

**Verdict**:
The result of one **Case** in a **Test run**, exactly one of the values in `spec-test/VERDICTS.md`, with its evidence.

**Spec half**:
The part of `auto-build`'s **Chain** that runs while the feature is still in `specification`: `to-spec`, `check` and `spec-test plan`.

**Build move**:
The step of `auto-build` that moves a feature from `specification` to the profile's `build-state` marker; it runs only when the **Spec half** leaves nothing open. Wayfinder's state rules own the move (`wayfinder/STATE.md`).

**Chain**:
`auto-build`'s fixed order of steps from spec to tested build: the **Spec half**, the **Build move**, `to-tickets`, `implement-spec`, `spec-test run`.

**Integration branch**:
The one git branch in the **Code repo** on which `implement-spec` merges the work of all its **implementer subagents**; with a draft PR it is the PR's branch.

**Context pointer**:
A reference held in an agent's context that names out-of-context material and the condition for reaching it (`writing-for-agents`). A **Navigation pointer** is one in `CLAUDE.md` or `AGENTS.md` that tells the agent where to find files.

**Navigation pointer**:
A **Context pointer** that helps an agent find the right files, as `retro` proposes them.

**Module**, **Interface**, **Depth**, **Seam**, **Adapter**, **Leverage**, **Locality**:
The architecture vocabulary of the write-code skills, defined once in `codebase-design/SKILL.md`, "Glossary"; `improve-codebase-architecture` and `code-review` use these words exactly.
_Avoid_: component, service, API, boundary

**User-invoked skill**:
A skill only the PM can start by typing its name; no other skill can call it (`writing-for-agents/SKILL-MECHANICS.md`).

**Known gap**:
A decision "left as it is", tagged `· known gap` on its Answer heading and rendered by `to-spec` under Known gaps. It needs no implementation ticket.

**Peer review**:
A second **PM** reading a **feature**'s **Spec** and marking passages. What the records already answer reaches the reviewer at once; only what is still open reaches the spec's owner as **Decision tickets**.
_Avoid_: sign-off, approval

**Remark**:
One product ask a **Reviewer** raises on a passage of the **Spec** during a **Peer review**, anchored by its quoted text. It is kept only while still open, and an open remark becomes a **Decision ticket**.
_Avoid_: comment, review comment

**Reviewer**:
The **PM** who reviews a **Spec** owned by another **PM**. Only the reviewer's accept closes a **Remark**.
_Avoid_: second reader

## Retired terms

Words for things the pipeline no longer has. The `lint` check finds them in current records (`check/LINT.md`, group `retired`); a sweep removes every hit in the skills, `CONCEPT.md`, `rules/` and `LIFECYCLE.md`. "Round of questions" in `grilling` (one numbered set asked together) is not retired; the **Round** record is.

| Retired term | Matches | Was |
|---|---|---|
| Round (the record) | `round id`, `round kind`, `round-kinds`, `closing round`, `frontier round`, `round check-<n>` | a numbered unit of work with a kind and a state stamp, dropped in 0.3.5 |
| Internal pipeline ids | a feature or decision id of this pipeline's own development in shipped text, such as `(F-03 D-04)` or a bare `(D-11)` that no file in the reader's repo defines | a pointer into a repo the reader does not have |
| `teach` | the skill name `teach` as a step of the pipeline | a skill removed for failing the one-job rule |

Legacy-ignore lines stay and are never findings: `Round:`, `## Rounds`, `Gate: passed`, `Catch-up:` in records written before the format changed. Also outside the scope: frozen records and old changelog lines.

## Relationships

- An **Issue tracker** holds the **issues**: **ideas** and implementation tickets
- The **Backlog** is the ranked list of ready **ideas**; it is not the **Issue tracker**
- An **Idea** carries one category **Triage role** and one state **Triage role**
- A **Feature** has one **Feature folder**, holding its **Spec** and its **Decision tickets**
- A **Migration** moves the workspace to a new directory structure, one step per plugin release
- The **Pipeline version** records the release the workspace was last migrated to
- A **Check** files its findings as **Decision tickets**

## Flagged ambiguities

- "ticket" alone is never written: say "decision ticket" (planning) or "implementation ticket" (build). The `lint` check finds it (`check/LINT.md`, group `retired`).
- "repo" alone is never written: say **Workspace** for the pipeline folder or **Code repo** for a code checkout; name the profile key (`write-code.repo`) where a skill needs the checkout.
- "reason" is the word for why a decision was taken; never "rationale" or "motivation". The record is `reasons.md`.
- "frontier" has one meaning, the set of items whose blockers are all settled; it applies to decision tickets (grilling) and to implementation tickets (build).
- "state" names both the feature's lifecycle state and an idea's state **Triage role**; the **Profile** fixes the feature states.
