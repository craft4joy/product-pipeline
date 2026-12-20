# Release

Version bumps, migrations, and where the record of a change lives. The plugin repo ships a maintainer script (`scripts/release-check.py`) and a plugin `CHANGELOG.md`; it has no CI (removed 2026-12-20).

## Version bumps

- One bump per release, not per change: the version files are bumped once against `main`, the release baseline, before the release is handed over
  - Source: F-11 D-28
  - Since: 2026-12-20
- `scripts/release-check.py --base main` in `repos/product-pipeline` is the one owner of "ready to release"; `./scripts/versions.sh --check` in this workspace only calls it, and `./scripts/versions.sh` bumps the files against `main`
  - Source: F-11 D-27
  - Since: 2026-12-20
- The bump covers, on any shipped change since `main`:
  - `.claude-plugin/marketplace.json` → `version` on the marketplace and on every changed plugin entry
  - `package.json` → `version`
  - `skills/index.json` → bump `version` for each changed skill entry; keep the file in sync when skills or files are added or removed
  - Source: F-01 D-04 (carried over from the deleted `maintain` skill, implement step 6), baseline per F-11 D-28
  - Since: 2026-12-14
- The maintainer checks (`five-checks`, the release verdict) are in this workspace's `scripts/maintainer-checks.py`, not in the shipped `status.py`
  - Source: F-11 D-29
  - Since: 2026-12-20

## The record of a change

- A plugin `CHANGELOG.md` in the plugin repo lists what each release changes for users (F-11 ticket 72, 2026-12-20; overtakes F-01 D-09, which had none)
- The record is:
  - the commit history of `repos/product-pipeline`, where each change lands whole
  - this workspace's feature spec and `CHANGELOG.md` for the feature (from `finished` on, per the profile's `tracking-from`)
  - Source: F-01 D-09
  - Since: 2026-12-14

## Migrations

Migrations bring an existing workspace to a new directory structure so it keeps working with the new plugin. They ship with the plugin so a consuming workspace can upgrade.

### Carrier and naming

- Migration files live at `migrations/<plugin-version>-<slug>.md` in the plugin repo (`repos/product-pipeline/migrations/`), one file per plugin release, its steps inside
  - A change with two parts is one file with two ordered steps
  - Source: F-01 D-22 (supersedes D-01's layout numbering; D-01's carrier and shipping parts stay)
  - Since: 2026-12-14
- The published package includes the `migrations/` folder (`files` in `package.json` gains `migrations`)
  - Source: F-01 D-01, restated in F-01 D-22
  - Since: 2026-12-14
- Example: `migrations/0.4.0-drop-legacy-hooks.md`

### The trigger: `pipeline-version`

- `pipeline.yaml` holds `pipeline-version: <x.y.z>` — the plugin version the workspace was last migrated to
  - Setup writes it on a fresh setup; `upgrade` rewrites it after applying
  - Source: F-01 D-22
  - Since: 2026-12-14
- The version is the `product-pipeline` plugin's, not the write-code plugin's and not the marketplace's
  - Source: F-01 D-22
  - Since: 2026-12-14
- A migration is open when its version is above the workspace's `pipeline-version`
- A workspace without `pipeline-version` reads as oldest: every migration is open
- `/setup-product-pipeline upgrade` is the runner:
  - lists every open migration with what each does, and writes nothing before the PM's yes
  - applies the open migrations in order, then writes the installed plugin version to `pipeline-version`
  - applying a migration twice changes nothing the second time; every step detects its own done-state
  - Source: F-01 D-22, F-01 D-21
  - Since: 2026-12-14
- `ask-matt status` and `/setup-product-pipeline check` name the open migrations; the line stays until the workspace is migrated
  - Source: F-01 D-22
  - Since: 2026-12-14
- A fresh setup writes the installed plugin version and offers no migration
  - Source: F-01 D-22
  - Since: 2026-12-14
- No feature folder carries `.layout-version`, and `pipeline-rules/LAYOUT.md` holds no such line
  - Source: F-01 D-22 (supersedes D-02 in full)
  - Since: 2026-12-14
- `pipeline-rules/PROFILE.md` documents `pipeline-version` among the profile keys
  - Source: F-01 D-22
  - Since: 2026-12-14

### Authoring a migration

Write one when a pipeline change alters a file or folder convention that existing workspaces depend on. It is part of the change, in the same change that updates `pipeline-rules/LAYOUT.md`.

```markdown
# <plugin-version> <what changes>

Plugin version: <x.y.z>
Date: <YYYY-MM-DD>

## What changed
## Who is affected
<which workspaces: all, or those with …>

## Steps
1. If <detectable state>, then <action>
2. …

## Done when
<how the PM confirms it>
```

- Every step detects its own done-state ("if `x.md` does not exist yet, create it from …"), so running twice is safe
- Every migration step is scripted: a script of the same name next to the file, `migrations/<plugin-version>-<slug>.sh`, named in Steps; there are no prose-only steps
  - Reason: same result for everyone and no interpretation of skill with non deterministic ai
  - Source: F-03 D-14
  - Since: 2026-12-14
- A migration changes where content lives, never what it says: no decision, reason or spec text is rewritten
  - It may also change header lines and sections of a record, never a decision, a reason, spec text or a changelog entry
  - Source: F-10 D-18
- A frozen feature is left exactly as written; an open feature changes in layout and header lines, never in content (F-10 D-17)
- One file per plugin release: a release with two directory changes is one file with two ordered steps
