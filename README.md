# Product Pipeline plugins

The installable plugins for the Product Pipeline: a planning pipeline for product managers, plus the optional skills that build a spec.

One shared `skills/` tree is packaged twice:

- **Claude Code** — a marketplace with two separately installable plugins: `product-pipeline` (planning, with the guards) and `product-pipeline-write-code` (the build skills, depends on the first)
- **OpenCode** — one plugin package that registers every shared skill and the same guards

The planning plugin works on its own. Install the write-code plugin only where the pipeline should also write the feature.

## Claude Code

```bash
claude plugin marketplace add craft4joy/product-pipeline
claude plugin install product-pipeline@product-pipeline
# optional, only where the pipeline builds the spec too:
claude plugin install product-pipeline-write-code@product-pipeline
```

From a local checkout, use its folder instead of `craft4joy/product-pipeline`:

```bash
claude plugin marketplace add /path/to/product-pipeline
```

Installed skills carry their plugin prefix: `/product-pipeline:setup-product-pipeline`, `/product-pipeline:to-spec`, `/product-pipeline-write-code:implement`. Run `/product-pipeline:setup-product-pipeline` once in the product repository the pipeline should work on.

| Plugin | Skills |
|---|---|
| `product-pipeline` | 27 planning skills: ideas, grilling, specs, review, handover, publication, baseline and setup |
| `product-pipeline-write-code` | 8 build skills: `implement`, `implement-spec`, `tdd`, `code-review`, `pr`, `diagnosing-bugs`, `codebase-design`, `improve-codebase-architecture` |

The planning plugin wires the two guards from `hooks/`: risky git commands and direct access to env files with secrets.

## OpenCode

Add the package to `opencode.jsonc`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["github:craft4joy/product-pipeline"]
}
```

Or install it with the CLI:

```bash
opencode plugin add github:craft4joy/product-pipeline
```

From a local checkout, install its dependencies once, then point at the folder:

```bash
cd /path/to/product-pipeline && npm install
```

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["/absolute/path/to/product-pipeline"]
}
```

The plugin registers all 35 shared skills at load time and hides the ones marked `disable-model-invocation` from auto-invocation; they can still be loaded explicitly. It also installs the git and secret guards.

The profile still decides what may run: with `write-code: off` (the default), the build skills are not used.

## Shared layout

```
.claude-plugin/marketplace.json   Claude Code marketplace, two plugins, shared skills
package.json  src/index.ts        OpenCode plugin: skill registration + guards
skills/                           the 35 skills, one folder each
skills/index.json                 skill catalog for HTTP sources
hooks/                            guard scripts used by the Claude Code plugin
```

`skills/` is the only copy of the skill content. Both manifests point at it, so a change to a skill reaches Claude Code and OpenCode together.

## Scope

The plugins ship the pipeline itself: skills, guards and their references. They do not ship a product workspace, a feature example or a project profile; those live with the product team using the pipeline.

The planning plugin stops at a spec that other people can build. The write-code plugin is the optional exception, for teams where the same person specifies and builds.

## Development

```bash
npm install
npm run typecheck
```

Point OpenCode at the checkout (`"plugins": ["/absolute/path/to/product-pipeline"]`) to load the working copy of the plugin and its skills.

## Where it comes from

- Many skills are copied or adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT). Which, and what was changed: [UPSTREAM.md](UPSTREAM.md)
- The rest grew in a product team's daily work with specs

Licence: [MIT](LICENSE), with [NOTICE.md](NOTICE.md). Changes: [CHANGELOG.md](CHANGELOG.md).
