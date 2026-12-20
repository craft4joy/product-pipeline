# Migrations

A migration brings an existing workspace to a new directory structure so it keeps working with the new plugin. Migrations ship with the plugin; `/setup-product-pipeline upgrade` runs them in a consuming workspace (see `skills/setup-product-pipeline/SKILL.md`).

- One file per plugin release: `migrations/<plugin-version>-<slug>.md`, the version being the `product-pipeline` plugin's version that carries it. A release with two directory changes is one file with two ordered steps.
- Which migrations are open for a workspace follows `pipeline-version` (see `skills/pipeline-rules/PROFILE.md`); each step no-ops where its layout already holds.
- Format per file:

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

- Every step detects its own done-state ("if `x.md` does not exist yet, create it from …"), so running a migration twice changes nothing the second time.
- Every step is scripted: a script of the same name next to the file, `migrations/<plugin-version>-<slug>.sh`, named in Steps. There are no prose-only migration steps (F-03 D-14; every migration, 0.3.1 included, has its script; the workspace `rules/release.md` as amended by F-03 is authoritative).
- A removed or renamed profile key or ticket header (`baseline:`, `default-order`, `Order:`) is ignored silently: no migration step writes it away and no `status` note names it (F-11 D-26, D-21). A migration may write a new key, never keep a dead one alive
- A migration changes where content lives, never what it says: no decision, reason or spec text is rewritten.
- `skills/pipeline-rules/LAYOUT.md` is changed in the same change that adds a migration.
