# Upstream check

What `maintain upstream` does with the report of `scripts/check_upstream.sh`. The record of what was copied is `UPSTREAM.md` at the repo root: upstream's address, the synced commit, the date of the last check, and one row per copied skill (skill, upstream path, `verbatim` or `adapted`, changes).

```mermaid
flowchart LR
    U["UPSTREAM.md"] --> S["check_upstream.sh"]
    UP["upstream, fetched read-only"] --> S
    S --> R["report per skill"]
    R --> P["PM picks, per change"]
    P --> A["apply what was picked"]
    A --> REC["UPSTREAM.md updated · CHANGELOG.md entry"]
```

## Running the script

```bash
scripts/check_upstream.sh                 # clone into a temp folder, removed afterwards
scripts/check_upstream.sh <scratch-dir>   # keep the clone; a later run fetches into it
scripts/check_upstream.sh -n <clone>      # no network: use an existing clone as it is
```

- The script could not run (no network, synced commit not in the clone) → relay its message and stop; nothing is judged from memory
- Keep the report at hand; show the PM its summary line first

## Per line of the report

| Report says | Do |
|---|---|
| `verbatim`, upstream unchanged, local equals | nothing |
| `verbatim`, upstream changed | show the commit subjects and the diff stat; offer the new version: the whole folder replaced by upstream's at head |
| `verbatim`, local drift | the copy was edited here: show the difference; the PM chooses: restore upstream's text, or mark the skill `adapted` and record the edit and its reason in its row |
| `adapted`, upstream changed | per upstream commit: show what it changed (`git -C <clone> show <sha> -- <path>`), say whether the changed passage still exists in the adapted text, and propose a port in this pipeline's terms; the PM decides per change: port, port differently, skip |
| path missing upstream | flag it: renamed (the script names the new path when it finds one) or removed. Renamed → propose the new path for the row and then treat as changed. Removed → the PM chooses: keep the copy as it is, now without an upstream, or retire the skill through Change mode |
- An upstream skill folder not in the table | a candidate. Read its SKILL.md; judge it against the plugin's scope in `README.md`; recommend take verbatim, take adapted, or leave, with the reason. One already named in `UPSTREAM.md` as looked at is mentioned only when it changed its status upstream |
| upstream `CHANGELOG.md` range | read it for intent behind the commits; cite it when proposing a port |

- A port that changes behaviour, a file convention or the flow is a change like any other: it goes through Change mode (plan file, validate, go), with the upstream commit as its source
- A skipped upstream change is recorded in the skill's row with the reason, so the next check does not offer it again

## Apply

Only what the PM picked; one skill at a time.

- `verbatim`: replace the folder with upstream's at head, byte-equal (`git -C <clone> archive <head> <path>`); nothing else in it is touched
- `adapted`: edit the adapted text; keep upstream's wording wherever the job is unchanged, so the next port stays cheap
- New skill taken: copy it in, add its row; adapted → list the changes against upstream in the row
- After applying, run the script again with `-n` on the same clone: every applied `verbatim` skill must read "local equals" once the synced commit is moved (below)

## Record

When everything picked is applied:

- `Synced commit:` → upstream's head from the report, but only when every changed skill was either applied or explicitly skipped with a recorded reason; otherwise the synced commit stays and the open skills are listed to the PM
- `Last checked:` → today, in every case, also when nothing was applied
- The table: changed `Kind`, changed paths, and the `Changes` cell of every adapted skill that gained a port or a skip
- One entry in the root `CHANGELOG.md`: which skills took which upstream changes, what was skipped ([PLAN-FORMAT.md](PLAN-FORMAT.md) → Changelog entry)
- End with the list of changed files

`ask-matt status` shows the date of the last check from `UPSTREAM.md`.
