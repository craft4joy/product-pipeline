# Product Pipeline

A harness for product managers: from an idea to a spec that stays true while other people build the feature. This repository is the plugin: the planning pipeline, plus the optional write-code skills that build a spec.

## Who it is for

- Product managers who specify features and hand them to others to build
- Teams where a spec is reviewed by peers before it is handed over
- Anyone who has to answer, months later, how a feature was meant to behave and for what reason

The planning plugin is not a coding harness. The people who build use their own tools; the pipeline gives them a spec they can trust, implementation tickets cut from it, and a way for what they decide while building to find its way back into the spec. The optional write-code plugin exists for the case where one person specifies and builds.

## What it gives you

- An idea backlog, triaged and ranked by demand
- Grilling that reads what is already settled before it asks anything
- Peer review anchored in the spec: a reviewer's remark is first answered from the recorded decisions, and only what stays open becomes work
- A spec that is generated from the decisions, never edited by hand
- Every decision with its reason; every change with a changelog entry, from the state your profile starts tracking at
- MoSCoW ranks on every rule: you specify the best solution, and the scope already says what is left out first if resources run short
- A hand-over to whoever builds: implementation tickets, user documentation, a published copy
- While it is built: decisions made by the builders are collected back, and the build is checked against the spec
- The spec is the source of truth until the feature is built; after that the code is

The idea behind it: [CONCEPT.md](CONCEPT.md).

## The promise

Three questions anyone can answer without asking around — the idea in [CONCEPT.md](CONCEPT.md#the-promise):

| Question | Answer |
|---|---|
| How does it behave? | `features/<band>/<ID>/<ID>-spec.md` |
| What is the reason it behaves that way? | `features/<band>/<ID>/reasons.md` |
| What changed when? | `features/<band>/<ID>/CHANGELOG.md` |

## The flow

```mermaid
flowchart LR
    I["/triage<br/>ideas → backlog"] --> W["/wayfinder<br/>map + decision tickets"]
    W --> G["/grill-with-docs"]
    G --> S["/to-spec"]
    S --> C["/check · /spec-review"]
    C --> W
    S --> T["/to-tickets"]
    T --> D["built by others<br/>or by the write-code skills"]
    D --> K["/collect · /spec-test"]
    K --> W
    D --> H["truth handover"]
```

Lost? `/ask-matt` tells you which skill fits; `/ask-matt F-12` tells you where a feature stands and what is still to do.

With `write-code` on, `/auto-build <feature-id>` runs a feature from its spec to its tested build in one invocation.

## Start

Install the plugin first, then set your workspace up once.

Claude Code — a marketplace with two separately installable plugins: `product-pipeline` (planning, with the setup skill that writes the guards) and the optional `product-pipeline-write-code` (the build skills):

```bash
claude plugin marketplace add craft4joy/product-pipeline
claude plugin install product-pipeline@product-pipeline
# optional, only where the pipeline builds the spec too:
claude plugin install product-pipeline-write-code@product-pipeline
```

From a local checkout, use its folder instead of `craft4joy/product-pipeline` (`claude plugin marketplace add /path/to/product-pipeline`). Installed skills carry their plugin prefix, e.g. `/product-pipeline:setup-product-pipeline`.

OpenCode — add the package to `opencode.jsonc`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["github:craft4joy/product-pipeline"]
}
```

Or install it with the CLI: `opencode plugin add github:craft4joy/product-pipeline`. From a local checkout, install its dependencies once (`cd /path/to/product-pipeline && npm install`), then point at the folder (`"plugins": ["/absolute/path/to/product-pipeline"]`).

Then run `/setup-product-pipeline` once (with the plugin prefix where your client uses one) in the product repository the pipeline should work on. It asks 12 questions, one at a time, each with a one-line reason and a recommended answer ("accept all" takes the starting profile's values), and writes `pipeline.yaml` (your profile) and `docs/agents/` once you confirm. Re-run it to change a setting.

Setup also does what the answers need, and nothing more:

- Code repos named → `repos.txt` + `scripts/pull-repos.sh`, clones them into `repos/`
- Jira or Confluence → the Atlassian MCP server in `.mcp.json`
- `repos/` → a `.gitignore` entry, announced in the draft
- Several repos → one glossary per repo, tied together by `GLOSSARY-MAP.md`
- Missing tools → `scripts/install-deps.sh` (see `DEPENDENCIES.md`)

Secrets (API tokens) you fill in yourself: copy `.env.example` to the local env file named in `scripts/start.sh`, then start with `source ./scripts/start.sh claude` (or `code` for VS Code). `/setup-product-pipeline check` confirms that everything is reachable.

Changing the pipeline itself happens in its own repository, outside this plugin; open an idea there.

The write-code skills ship as a separate plugin and stay unused while the profile says `write-code: off` (the default). They exist so the same harness also works where one person specifies and builds, for example a solo or private project (profile `solo-builder`).

The write-code plugin's version may lag behind the planning plugin's (for example 0.3.3 beside 0.3.6): it is bumped only when its own skills change, so a lower number is not an outdated install.

The write-code plugin runs only next to the planning plugin: some of its skills (`improve-codebase-architecture` calls `grilling` and `domain-modeling`) live there, and they fail with only write-code installed.

## Your profile

One file in your workspace, `pipeline.yaml`, holds everything that is yours and not the pipeline's. Setup writes it; you can edit it directly later, or re-run `/setup-product-pipeline`:

- The states after a spec is finished, and three markers on them: where changes start being logged, where the feature is built, where the spec is frozen
- Your gates: from which state on a change meets a question, and which
- Your target types: what an idea can be specific to (a customer, a product part, ...)
- Your issue tracker, if any: GitHub, GitLab or Jira shipped, any other described in prose; without one everything lives in files
- Your wiki, if any: Confluence shipped, any other described in prose
- Whether the pipeline may write code

Examples: [skills/setup-product-pipeline/profiles/](skills/setup-product-pipeline/profiles/) — `default`, `minimal`, `tracked-delivery`, `solo-builder`.

## Skills

| Step | Skills |
|---|---|
| Ideas | `triage`, `grilling` |
| Shaping a feature | `wayfinder`, `grill-with-docs` (on `grilling` + `domain-modeling`), `research`, `prototype`, `to-questionnaire` |
| The spec | `to-spec`, `check`, `spec-review` |
| Handing over | `to-tickets`, `publish`, `user-docs` |
| While it is built | `collect`, `spec-test` |
| What ships | `documentation` |
| Finding your way | `ask-matt`, `handoff`, `wait-what` |
| Setup and vocabulary | `setup-product-pipeline`, `pipeline-rules`, `writing-for-agents`, `wizard` |
| Around the flow | `retro` |
| Write code (only with `write-code` on) | `auto-build`, `implement`, `implement-spec`, `tdd`, `code-review`, `pr`, `diagnosing-bugs`, `codebase-design`, `improve-codebase-architecture` |

## Practices used

The pipeline applies established practices under its own names. One line each: the name used here, the established name, and the canonical source.

| Local name | Established name | Canonical source |
|---|---|---|
| Peer review | Code review | Google, [The Standard of Code Review](https://google.github.io/eng-practices/review/reviewer/standard.html) |
| Maker-checker across models | Writer/reviewer | Anthropic, [Claude Code best practices](https://code.claude.com/docs/en/best-practices) |
| Definition of Ready and Done | Definition of Done | Schwaber and Sutherland, [Scrum Guide](https://scrumguides.org/scrum-guide.html) |
| Specification by example | Specification by Example | Adzic, [Specification by Example](https://gojko.net/books/specification-by-example/) |
| Collect build decisions | Living documentation | Adzic, [Specification by Example](https://gojko.net/books/specification-by-example/) |
| Test from the spec alone | Specification-based (black-box) testing | ISTQB, [Glossary](https://glossary.istqb.org/) |
| Spec copy follows the file | Docs as code | Write the Docs, [Docs as Code](https://www.writethedocs.org/guide/docs-as-code/) |
| ReAct | ReAct | Yao et al., [arXiv 2210.03629](https://arxiv.org/abs/2210.03629) |
| Deterministic over prose | Deterministic enforcement | Anthropic, [Claude Code best practices](https://code.claude.com/docs/en/best-practices) |
| Skill evals | Evaluation-driven development | Anthropic, [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) |
| Tracer-bullet slices | Tracer bullets | Hunt and Thomas, [The Pragmatic Programmer](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/) |
| One owner per rule | DRY | Hunt and Thomas, [The Pragmatic Programmer](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/) |
| Infer, then state | Sensible defaults | OpenAI, [Practices for Governing Agentic AI Systems](https://cdn.openai.com/papers/practices-for-governing-agentic-ai-systems.pdf) |
| Short skills | Progressive disclosure | Anthropic, [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) |
| Checkpoint and resume | Checkpointing | Anthropic, [Effective harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) |
| Fail closed guardrails | Fail-safe defaults | Saltzer and Schroeder, [Protection of Information](https://www.cs.virginia.edu/~evans/cs551/saltzer/) |
| Planner and executor | Orchestrator-workers | Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) |
| Evaluator-optimizer | Evaluator-optimizer | Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) |
| Observability and cost | Observability | Anthropic, [Multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) |
| Least privilege | Least privilege | Saltzer and Schroeder, [Protection of Information](https://www.cs.virginia.edu/~evans/cs551/saltzer/) |
| Deep modules | Deep modules, seams | Ousterhout, [A Philosophy of Software Design](https://web.stanford.edu/~ouster/cgi-bin/book.php); Feathers, [Working Effectively with Legacy Code](https://www.oreilly.com/library/view/working-effectively-with/0131177052/) |
| Test first at agreed seams | Test-driven development | Beck, [Test-Driven Development: By Example](https://www.oreilly.com/library/view/test-driven-development/0321146530/) |
| Decision records | ADR | Nygard, [Documenting Architecture Decisions](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions) |
| Retrospectives feed rules | Retrospective | Schwaber and Sutherland, [Scrum Guide](https://scrumguides.org/scrum-guide.html) |
| Fewer, better questions | Human-in-the-loop for high-risk actions | OpenAI, [Practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) |
| Transparency of changes | Transparency | Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) |
| Small batches, WIP limits | Small batches, WIP limits | DORA, [Working in small batches](https://dora.dev/capabilities/working-in-small-batches/) |
| Docs as code | Docs as code | Write the Docs, [Docs as Code](https://www.writethedocs.org/guide/docs-as-code/) |
| Profiles as presets | Choice architecture | Thaler, Sunstein, Balz, [Choice Architecture](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=1583509) |
| SemVer, tested migrations | Semantic Versioning | Preston-Werner, [semver.org](https://semver.org/) |
| Trunk-based flow | Trunk-based development | Hammant, [trunkbaseddevelopment.com](https://trunkbaseddevelopment.com/) |
| Stop conditions and escalation | Stopping conditions | OpenAI, [Practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) |
| Ubiquitous language | Ubiquitous Language | Evans via [Fowler](https://martinfowler.com/bliki/UbiquitousLanguage.html) |
| Mistake-proof interfaces | Poka-yoke / ACI | Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) |
| Context engineering | Context engineering | Anthropic, [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) |
| Walk-through script | Do-nothing scripting | Slimmon, [Do-nothing scripting: the key to gradual automation](https://blog.danslimmon.com/2019/07/15/do-nothing-scripting-the-key-to-gradual-automation/) |
| Undo over confirm | Reversibility | NN/g, [Confirmation Dialogs](https://www.nngroup.com/articles/confirmation-dialog/) |
| Throwaway prototype | Spike solution | Extreme Programming, [Create a Spike Solution](https://www.extremeprogramming.org/rules/spike.html) |
| Test on every target model | Model-matrix testing | Anthropic, [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) |
| Reviewer-first body | Pull request template | GitHub, [About issue and pull request templates](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/about-issue-and-pull-request-templates) |
| Warning-fatigue budget | Warning habituation | Anderson et al., [CHI 2015](https://dl.acm.org/doi/10.1145/2702123.2702322) |

## The repository

`skills/` is the only copy of the skill content; both packaging manifests point at it, so a change to a skill reaches Claude Code and OpenCode together.

```
.claude-plugin/marketplace.json   Claude Code marketplace, two plugins, shared skills
package.json  src/index.ts        OpenCode plugin: skill registration + secrets guard
skills/                           the skills, one folder each
skills/index.json                 skill catalog for HTTP sources
docs/                             one page per skill for people (template: docs/TEMPLATE.md)
hook-templates/                   hook templates setup writes into the workspace (secrets guard)
migrations/                       workspace migrations, shipped with the plugin
```

The plugin ships no active hook. Setup writes both guards into the workspace `.claude/` (project scope), where the user can edit them. The git guard is the verbatim upstream skill `git-guardrails-claude-code` in `skills/`; setup invokes this copy and never calls upstream. Every `git push` stays blocked. The secrets guard (direct access to env files; an accident guard, not a security boundary) is a template in `hook-templates/`; its tests run in `npm test` from the case table `tests/hook-cases.json`. The OpenCode plugin registers every shared skill at load time and guards env files; it has no git guard. Limiting the AI to the folder it was started in is not a plugin guard: that belongs in the workspace.

## Development

```bash
npm install
npm run typecheck
```

Point OpenCode at the checkout (`"plugins": ["/absolute/path/to/product-pipeline"]`) to load the working copy of the plugin and its skills.

## Where it comes from

- Many skills are copied or adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT). Which, and what was changed: [UPSTREAM.md](UPSTREAM.md)
- The rest grew in a product team's daily work with specs

## Contributing

Read [SCOPE.md](SCOPE.md) first. Licence: [MIT](LICENSE), with [NOTICE.md](NOTICE.md).
