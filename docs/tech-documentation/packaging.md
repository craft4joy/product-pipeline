# Packaging and guards

One shared `skills/` tree packaged twice — a Claude Code marketplace and an OpenCode plugin — plus the two guards, the migration carrier and the upstream record. No workspace-scope guard exists: it was added in 0.3.4 and removed in 0.3.6.

## Marketplace

- The marketplace is `product-pipeline` (version 0.3.6): one marketplace, two plugins — the planning pipeline and the optional write-code skills [code] `product-pipeline/.claude-plugin/marketplace.json:2`
- Plugin `product-pipeline` ("Planning pipeline: ideas, grilling, specs, review, handover, publication, documentation and setup. No code is written.") is version 0.3.6 [code] `product-pipeline/.claude-plugin/marketplace.json:13`
- Plugin `product-pipeline` lists 26 skills, from `ask-matt` to `writing-for-agents` [code] `product-pipeline/.claude-plugin/marketplace.json:13`
- Only the planning plugin wires hooks, exactly two, both from `${CLAUDE_PLUGIN_ROOT}/hooks/` [code] `product-pipeline/.claude-plugin/marketplace.json:43`
- The hook `block-dangerous-git.sh` runs on `Bash`; the hook `protect-secrets.sh` runs on `Bash|Read|Edit|Write|MultiEdit|NotebookEdit` [code] `product-pipeline/.claude-plugin/marketplace.json:43`
- Plugin `product-pipeline-write-code` (version 0.3.3, "Needs the Product Pipeline plugin") depends on `product-pipeline` [code] `product-pipeline/.claude-plugin/marketplace.json:67`
- Plugin `product-pipeline-write-code` lists exactly the nine write-code skills, from `auto-build` to `tdd`; declares no hooks [code] `product-pipeline/.claude-plugin/marketplace.json:67`

## OpenCode package

- `package.json` is `product-pipeline-opencode-plugin` (0.3.6, MIT): it registers the shared planning and write-code skills and guards git and secret access [code] `product-pipeline/package.json:2` `product-pipeline/package.json:3`
- `exports` maps `.` to ./src/index.ts and `files` ships exactly `src`, `skills`, `migrations` [code] `product-pipeline/package.json:11` `product-pipeline/package.json:14`
- Two scripts: `typecheck: tsc --noEmit` and `test: node --test tests/` [code] `product-pipeline/package.json:19` `product-pipeline/package.json:20` `product-pipeline/package.json:21`
- Registration enumerates every directory under `skills/` with a readable `SKILL.md` at load time — no code list holds a skill name — and skips other entries silently; a registration failure only warns [code] `product-pipeline/src/index.ts:99`
- Frontmatter parsing: `name` falls back to the folder id, `description` defaults empty [code] `product-pipeline/src/index.ts:86` `product-pipeline/src/index.ts:87`
- `autoinvoke` is false exactly when `disable-model-invocation: true` [code] `product-pipeline/src/index.ts:94`
- The file skills/index.json is a catalog (`skills`: entries of `name`, integer-as-string `version`, `files` within the skill folder), 35 entries [code] `product-pipeline/src/index.ts:99`
- No code in this repo reads skills/index.json; src/index.ts enumerates directories [code] `product-pipeline/src/index.ts:99`

## Guards

- The dangerous-git guard blocks force/mirror pushes, pushes naming main/master/trunk, `reset --hard`, `clean -f`, `branch -D`, `checkout .`, `restore .`; everything else passes [code] `product-pipeline/hooks/block-dangerous-git.sh:5-6`
- The guard works by command text, not effect; a bare push on the default branch is not seen (host branch protection covers it) [code] `product-pipeline/hooks/block-dangerous-git.sh:5-6`
- A match prints `BLOCKED: this command matches the guarded pattern …` to stderr and exits 2, telling the user to run it themselves if wanted [code] `product-pipeline/hooks/block-dangerous-git.sh:30-31`
- The secret guard blocks direct access to `.env` and every `.env.*` except `.example`/`.sample`/`.template` suffixes, over both the command text and the file path [code] `product-pipeline/hooks/protect-secrets.sh:25`
- Secrets are read from the environment instead [code] `product-pipeline/hooks/protect-secrets.sh:27`
- In OpenCode the same two guards run in the `execute.before` hook: the git guard checks bash/shell command text, the secret guard checks command plus path there [code] `product-pipeline/src/index.ts:143-145`
- Path alone on read/edit/write-class tools [code] `product-pipeline/src/index.ts:146-148`
- The plugin ships no workspace-scope guard: the boundary hook and `DirectoryAdded` recorder of 0.3.4 were removed in 0.3.6, so file access outside the opened folder is not blocked [code] `product-pipeline/.claude-plugin/marketplace.json:43`
- `write-code.repo` may be an absolute path or a path inside the workspace folder [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:87`
- Setup refuses a path outside it, and PROFILE.md still says "the scope boundary never carves it out" although no boundary exists [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:88`
- Setup writes the git, secrets and boundary hooks into the workspace; the plugin ships no hook and keeps only templates, tests and the case table [spec: F-11] [spec](../../../../../features/open/F-11/F-11-spec.md#hooks-and-guards)
- A re-run of setup refreshes the hooks in the workspace [spec: F-11] [spec](../../../../../features/open/F-11/F-11-spec.md#hooks-and-guards)

## Migrations carrier

- One file per plugin release at `migrations/<plugin-version>-<slug>.md`, shipped in the package [code] `product-pipeline/migrations/README.md:5`
- Every step is scripted by a same-name `.sh` script next to it, named in the file, with no prose-only steps [code] `product-pipeline/migrations/README.md:28`
- A migration changes where content lives, never what it says; no decision, reason or spec text is rewritten [code] `product-pipeline/migrations/README.md:29`
- `LAYOUT.md` changes in the same change that adds one [code] `product-pipeline/migrations/README.md:30`
- The shipped migration `0.3.1-remove-layout-version.md` removes the per-feature `.layout-version` marker (delete the file per feature folder; its content moves nowhere) [code] `product-pipeline/migrations/0.3.1-remove-layout-version.md:13`
- That migration puts the workspace `pipeline-version` in its place, which `upgrade` writes after applying [code] `product-pipeline/migrations/0.3.1-remove-layout-version.md:13`
- The shipped migration `0.3.2-banded-layout.md` gives every collection exactly two bands, `open/` and `closed/`, projected from the recorded status and never stored [code] `product-pipeline/migrations/0.3.2-banded-layout.md:8`
- The new code reads banded paths only, so flat files are invisible until it runs [code] `product-pipeline/migrations/0.3.2-banded-layout.md:18`
- The `0.3.2` migration's `.sh` script moves every idea, feature, decision ticket and implementation ticket to its derived band, renames `issues/` to `implementation-ticket/` [code] `product-pipeline/migrations/0.3.2-banded-layout.md:35`
- It recomputes every relative link and `source:` path (frozen features too, layout only) and drops empty band folders [code] `product-pipeline/migrations/0.3.2-banded-layout.md:35`
- It warns and leaves a file with no derivable band [code] `product-pipeline/migrations/0.3.2-banded-layout.md:35`
- Changes nothing on a second run [code] `product-pipeline/migrations/0.3.2-banded-layout.md:39`
- The shipped migration `0.3.4-workspace-scope.md` created or extended the workspace's `opencode.jsonc` with a `permissions` block (`external_directory` denied, the OS temp root allowed) [code] `product-pipeline/migrations/0.3.4-workspace-scope.md:21`
- That migration left an existing block untouched [code] `product-pipeline/migrations/0.3.4-workspace-scope.md:21`
- Changed nothing on a second run [code] `product-pipeline/migrations/0.3.4-workspace-scope.md:24`
- The shipped migration `0.3.5-remove-round-entity.md` removes `## Rounds` and `Catch-up:` from the map of every feature without `Frozen:` [code] `product-pipeline/migrations/0.3.5-remove-round-entity.md:23`
- That migration turns `Round: <id> · state: <state>` into `State: <state>` in its decision tickets [code] `product-pipeline/migrations/0.3.5-remove-round-entity.md:23`
- Rewrites `round-kinds` in `pipeline.yaml` as `gates`, one entry per state [code] `product-pipeline/migrations/0.3.5-remove-round-entity.md:27`
- The `0.3.5` migration prints what it cannot convert (`changelog: always`, `records: requester`, `fed-by`) [code] `product-pipeline/migrations/0.3.5-remove-round-entity.md:28`
- It keeps the first question where two kinds give different ones for a state, and leaves `pipeline-version` to the upgrade step [code] `product-pipeline/migrations/0.3.5-remove-round-entity.md:28`
- It has a test in the repo's tests folder [code] `product-pipeline/migrations/0.3.5-remove-round-entity.md:28`

## Upstream record

- `UPSTREAM.md`: upstream mattpocock/skills, synced commit `de544d8…`, synced and last checked 2026-12-10 [code] `product-pipeline/UPSTREAM.md:3` `product-pipeline/UPSTREAM.md:4` `product-pipeline/UPSTREAM.md:6` `product-pipeline/UPSTREAM.md:8`
- Skills are copied in (`skills/<name>/`; `core/`/`write-code/` prefixes only group them), nothing depends on the upstream plugin [code] `product-pipeline/UPSTREAM.md:9`
- Kinds: `verbatim` (folder byte-equals upstream at the synced commit, agents/openai.yaml included; repo wording rules do not apply) and `adapted` (started upstream, changed, changes listed per row) [code] `product-pipeline/UPSTREAM.md:16`
- A verbatim skill that needs a change becomes adapted [code] `product-pipeline/UPSTREAM.md:18`
- The upstream check runs in the maintainer workspace, on demand only, and never applies anything on its own [code] `product-pipeline/UPSTREAM.md:12`
