## Agent skills

### Repos
Code repos and external sources, with their roles: see `pipeline.yaml`. You may change this workspace's own files and every repo with the role code-writing.

### Domain docs
Product constitution with its glossary, and docs tree: `<folder of the docs home>/docs/`. Before you read or use them, read `docs/agents/domain.md`: it says how.

### Commands
- <code-writing repo>: `<command that runs the tests>`

### Boundaries
- Always: work on a feature branch in a code repo; run the tests before every commit; use the glossary's terms
- Ask first: every push; every merge request; opening a link. One yes of the PM after a build covers its push and its merge request
- Never: change a repo whose role is read-only or external-source
