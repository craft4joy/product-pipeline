# Tech-documentation format

`tech-documentation/<product>/` in the workspace; `docs/tech-documentation/` in the code repo, with no product subfolder (the files sit directly in it). One folder per product or product part. Primary reader: an agent answering "what does the product do today"; second: PMs and support.

## Files

| File | Holds |
|---|---|
| `index.md` | what the product is, in one paragraph; the **routing table** (kind of question → topic file); key facts at a glance, as links |
| `<topic>.md` | one topic per file, named after the product's own concept (`invoices.md`, `proration.md`, `permissions.md`) |
| `open-questions.md` | what is not known: unknowns, suspected bugs, contradictions between sources |
| `sources.md` | source versions, watched paths, what was observed |

- Every topic file has a row in the routing table of `index.md`; an agent loads `index.md` first and then only what it needs
- One home per fact; a second file that needs it links to the heading
- A term is linked to `GLOSSARY.md`, never defined again

Typical topics: concepts and states, permissions, the main object's life cycle, settings, each calculation, each surface a user sees, notifications, integrations, verified questions and answers.

## Topic file

```markdown
# Proration

How a partial billing period is charged.

## Start in mid-month

- A subscription starting mid-month is charged per full day [seen] `billing-api/src/invoice/proration.py:42`
- The day of the start counts as a full day [code] `billing-api/src/invoice/proration.py:57`
- Downgrades use the same rule [spec: F-12] [spec](../../features/open/F-12/F-12-spec.md#downgrade)
- Invoices of resellers are prorated by the reseller's own system [person: Dana, 2026-12-10]
- Rounding of the last cent [conflict]
  - Rounded half up [code] `billing-api/src/money.py:18`
  - Rounded down on the printed invoice [seen] `billing-web/src/invoice/print.ts:101`

| Plan | Smallest charged unit | Evidence |
|---|---|---|
| Team | one day | [code] `billing-api/src/plans.py:12` |
```

- Content of a topic file: headings, **fact lines** (bullets and table rows), diagrams; one optional line under the title saying what the file covers
- One fact per bullet or table row; terse
- A bullet ending in `:` is a label for the bullets under it, not a fact
- A diagram (Mermaid) shows a flow; every fact in it is also a fact line

## Evidence tags

Every fact line carries one tag and its source.

| Tag | Meaning | Source on the line |
|---|---|---|
| `[seen]` | seen in the running product | the code citation; the observation is listed in `sources.md` |
| `[api]` | seen in an API response of the running product | the code citation |
| `[code]` | read in code only | the code citation |
| `[person: <name>, <YYYY-MM-DD>]` | confirmed by a named person | the tag itself; a code citation too when the code agrees |
| `[conflict]` | sources disagree; both sides stated as tagged bullets beneath, never resolved by the writer | on the bullets beneath |
| `[spec: <ID>]` | from a frozen spec, not yet verified in code | a link to the spec section |

- Code citation: `` `<repo>/<path>:<line>` ``, also `:<from>-<to>`; `<repo>` is a name from the Source versions table
- An untagged fact line fails the citation check
- What is observed depends on the configuration observed; the general rule comes from the code, the observation confirms it for one configuration

## open-questions.md

```markdown
# Open questions — billing

## Unknown

### U1 Who receives the dunning email of a reseller's customer?
- Checked: `billing-api/src/dunning/` — recipient comes from an outside system
- Asked: Dana, 2026-12-10 — no answer yet

## Suspected bugs

## Contradictions
```

- One `###` per item, with an id, what was checked, and who was asked when
- Sent to the person who knows with the `to-questionnaire` skill; `documentation answer` records what comes back

## sources.md

```markdown
# Sources — billing

Last checked: 2026-12-10

## Source versions

| Repo | Path | Commit | Date |
|---|---|---|---|
| billing-api | ../billing-api | 4f2a9c1 | 2026-12-10 |
| billing-web | ../billing-web | 9be0d22 | 2026-12-10 |

## Watched paths

| Topic file | Paths |
|---|---|
| proration.md | billing-api/src/invoice/, billing-api/src/money.py |

## Observations

- 2026-12-10 · test system · roles: admin, member · configuration: plan Team, monthly
- Observed: start in mid-month, upgrade, printed invoice
- Not observed: emails, yearly renewal
- Writes made and undone: one test subscription
```

- `Path`: where the repo is found, relative to the workspace root (where `pipeline.yaml` is)
- `Commit`: the commit every citation of that repo is read at; the repo needs that commit reachable (a full clone, not `--depth 1`)
- Names only scripts a consumer has: the plugin's own scripts, not tooling of the maintainer workspace
- `Last checked:` and the Source versions table are read by `ask-matt`'s status
- No login, account name or token, here or anywhere in the repo

## Citation check

`python3 <skill folder>/scripts/check_citations.py <tech-documentation folder> --root <workspace root>` (absolute paths; `--root` defaults to the working directory), standard library only, changes nothing. Fails (exit 1) on:

- a fact line without a valid evidence tag
- a tag without the source its row above asks for
- a code citation naming a repo that `sources.md` does not list, a file that does not exist, a line range starting at 0 or reversed (`:3-2`), or a line past the file's end. Content is read at the recorded `Commit`, not the working tree (checked when the repo is found at its `Path`; otherwise counted as "not verified", no failure)
- a recorded `Commit` the repo does not have (one problem per repo, its citations then not verified)
- prose that is neither heading, fact line nor diagram
- a topic file missing from `index.md`, or an `index.md` link to a file that does not exist

Also printed: how many commits each repo is ahead of its recorded `Commit`; the same problem on several lines is shown once with a count. Warnings (no failure): a fact line over 250 characters or with more than one evidence tag (one fact, one tag).

## Drift check

The tech-documentation drifts when its sources changed and it did not. Read-only.

```bash
# per row of Source versions
git -C <Path> rev-list --count <Commit>..HEAD          # 0 = no drift from this repo
git -C <Path> diff --name-only <Commit>..HEAD           # the changed files
git -C <Path> diff <Commit>..HEAD -- <file>             # one change, to re-check the facts citing it
```

- A changed file under a watched path → the topic files watching it are suspect; every fact citing the file is re-checked
- A changed file under no watched path → judged once: no effect on behaviour, or a new fact and a new watched path
- Recorded commit not found (history rewritten, shallow clone) → say so; fall back to the `Date` column and `git log --since`
- `ask-matt status` shows the commit count per repo; the repair is `documentation update`
