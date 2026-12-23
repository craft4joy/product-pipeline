## Agent skills

### Repos
Code repos and external sources, with their roles: see `pipeline.yaml`. You may change this workspace's own files and every repo with the role code-writing.

### Domain docs
Product glossary, docs tree and rules: `repos/<docs home>/docs/`. How to read them: `docs/agents/domain.md`.

### Commands
- <code-writing repo>: `<command that runs the tests>`

### Boundaries
- Always: work on a feature branch in a code repo; run the tests before every commit; use the glossary's terms
- Ask first: every push; every merge request; reading an external source. One yes of the PM after a build covers its push and its merge request
- Never: change a repo in `repos/` whose role is read-only or external-source
