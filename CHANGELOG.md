# Changelog

One entry per release of the `product-pipeline` plugin, newest first. Each entry names what a user of the plugin sees; the workspace steps of a release are in `migrations/<version>-*.md`. A release adds its entry in the same change that raises the version (`package.json`, marketplace entries); `scripts/release-check.py` checks the version, `scripts/lint-frontmatter.py` the skill files.

## 0.3.8 - 2026-12-19

- Hooks (git guard, secrets guard) leave the plugin; `/setup-product-pipeline` writes them into the workspace `.claude/` so the user can edit them. Re-running setup refreshes them.
- Git guard is the shipped `git-guardrails-claude-code` skill; it blocks every `git push`. The `write-code.push` profile key is dropped.
- Migration `0.3.8-hooks-in-workspace`.
- The baseline is renamed tech-documentation: the skill `/baseline` is `/documentation`, the profile key `baseline:` is `tech-documentation:` (same sub-keys), and a code repo keeps it in `docs/tech-documentation/` without a product subfolder. A `pipeline.yaml` that still has `baseline:` has the key ignored; there is no migration, so rename the key by hand.

## 0.3.7 - 2026-12-18

- Docs keys replace `baseline.kept-current-by`; permanent and temporary layout of the docs home.
- Migration `0.3.7-docs-keys`.

## 0.3.6 - 2026-12-18

- Upstream sync of the adapted skills; packaging fixes (`install-deps.sh` Linux managers, optional `jq`).
- No migration.

## 0.3.5 - 2026-12-17

- The Round entity is removed.
- Migration `0.3.5-remove-round-entity`.

## 0.3.4 - 2026-12-16

- Workspace-scope boundary.
- Migration `0.3.4-workspace-scope`.

## 0.3.2 - 2026-12-15

- Banded layout (`open` and `closed` bands).
- Migration `0.3.2-banded-layout`.

## 0.3.1 - 2026-12-14

- The per-feature layout version is removed.
- Migration `0.3.1-remove-layout-version`.
