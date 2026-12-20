# Concept

What Product Pipeline is, independent of any team's tools or process. A team's own names and tools go into a profile; nothing here depends on them.

## Who it is for

A product manager who does not build the feature themselves.

- The PM decides what the feature does and writes that down so others can build it
- Peers review the spec before it is handed over
- Other people, with their own tools, build it
- While they build, the spec must stay true: what they decide has to come back, and what they deliver has to be checked against it

Three hand-overs follow from that, and the pipeline is built around them:

| Hand-over | From → to | What makes it safe |
|---|---|---|
| Review | PM → peer PMs, stakeholders | remarks anchored in the spec, answered from the recorded decisions first; open ones become decision tickets |
| Build | PM → whoever builds | a finished spec, implementation tickets cut from it, tracked changes with a changelog from then on |
| Truth | spec → code | the truth handover: the spec is frozen, the code is the source of truth, the tech-documentation describes it |

## The promise

Until a feature is built, anyone can answer three questions without asking around:

1. **How does it behave?** → the spec
2. **What is the reason it behaves that way?** → `reasons.md` for a decision with a PM-given reason; a decision without one stands in its Answer with its no-reason marker (see Core rules below)
3. **What changed when?** → the feature's changelog, each change linked to where it was decided

After the feature is built, the code answers the first question, and the tech-documentation describes it.

## Two layers

```mermaid
flowchart LR
    C["Concept<br/>primitives + skills"] --> P["Profile<br/>states, markers, target types, tools"]
    P --> I["A team's running pipeline"]
```

- **Concept**: the primitives below and the skills that work with them
- **Profile**: `pipeline.yaml`, one team's instance; see [skills/pipeline-rules/PROFILE.md](skills/pipeline-rules/PROFILE.md)

## The pipeline

```mermaid
flowchart LR
    I["Idea"] --> T["triage"]
    T --> B["Backlog"]
    T -->|declined, durable reason| OOS[".out-of-scope/"]
    B -->|selected| MAP["wayfinder<br/>map + decision tickets"]
    MAP --> G["grill-with-docs"]
    G --> S["to-spec"]
    S --> C["check · spec-review"]
    C -->|findings as decision tickets| MAP
    S --> F["finished"]
    F --> TT["to-tickets"]
    TT --> D["downstream<br/>built by others, or by the write-code skills"]
    D -->|dev decisions · deviations · requests| MAP
    D --> H["truth handover<br/>spec frozen"]
```

## Primitives

Definitions live in [docs/GLOSSARY.md](docs/GLOSSARY.md); the table says only what rule each primitive carries.

| Primitive | Rule |
|---|---|
| Idea | one file; carries demand, scope and targets |
| Backlog | ranked; holds ready ideas only |
| Scope and target | an idea or feature is general, or specific to targets; target types (customer, product part, ...) come from the profile |
| Feature | the unit of work; one folder; files in git |
| Map | the feature's index: destination, notes, decisions so far, what is not yet specified |
| Decision ticket | one open question on the map; resolved, it holds what was decided and what was rejected |
| Reasons | one list per feature: decisions with a PM-given reason, with status; superseded entries stay; a decision without a PM-given reason has no entry and stands in its Answer with its no-reason marker (see Core rules below) |
| Out of scope | one list per feature of what was ruled out, with reasons; one folder per repo of declined ideas |
| Spec | generated from the records; never edited by hand |
| Rank | must, should, could on every rule; won't is the out-of-scope list. The best solution is specified, and the ranks say what is left out first when resources are short |
| Changelog | written from the tracking threshold on |
| Lifecycle | fixed states up to `finished`; after it one downstream phase whose states come from the profile |
| Markers | `tracking-from`, `build-state`, `truth-handover`: three points the profile places on the lifecycle |
| Truth handover | the spec is the source of truth until here; the code from here on |
| Implementation ticket | cut from the finished spec |
| Collector | a read-only source of decision tickets: review comments, decisions made while building, test deviations |
| Product rule | a reason that holds across features, promoted from decisions |
| Tech-documentation | optional; every fact has its source |
| Context lookup | what is read before any question is asked: glossary, rules, this feature, its ideas, related features, tech-documentation |
| Status | derived from the files; never written by hand |

## Core rules

The nine core rules live in one home — [skills/pipeline-rules/SKILL.md](skills/pipeline-rules/SKILL.md) — and are linked there, not restated here.

## How one change travels

```mermaid
flowchart LR
    C["Change<br/>PM · idea · review · check · dev decision · test deviation"] --> T["decision tickets<br/>stamped with their state"]
    T --> G["grill-with-docs<br/>context first, reason asked"]
    G --> A["Answer in the decision ticket<br/>reasons entry or no-reason marker"]
    A --> S["to-spec regenerates"]
    S --> Q{"changelog always for this kind,<br/>or at / past tracking-from?"}
    Q -->|yes| L["changelog entry"]
    Q -->|no| N["no entry"]
```

## Source of truth

| Phase | Truth | A deviation is settled by |
|---|---|---|
| before `finished` | the records; the spec renders them | a decision ticket |
| `finished` up to the handover | the spec; the build is tested against it | spec is right → fix the build; build is right → decision ticket |
| after the handover | the code; the tech-documentation describes it | a new idea linked to the frozen feature |

- Reason for the handover: one feature's spec cannot stay true once other features change the same behaviour; only the code can

## How knowledge grows

```mermaid
flowchart LR
    G["grilling, feature N"] --> D["reasons.md<br/>reason + topics + targets"]
    D -->|holds generally| R["rules/"]
    D -->|truth handover| BL["tech-documentation/"]
    R --> LK["context lookup"]
    D --> LK
    BL --> LK
    LK --> G2["grilling, feature N+1"]
    G2 -->|exception recorded, or rule changed| R
```

## Writing code

- The pipeline is made for the case where others build; it reads code (to check the build against the spec) and does not write it
- So that the same harness also serves a project where one person specifies and builds (a solo or private project), writing code is a profile choice, `write-code`, off by default; on lets the write-code skills run
- One skill, `auto-build`, can drive the chain from spec to tested build: the spec half first, then the moves to finished and build (each with its checks), tickets, implementation and the spec test
- Its spec half is the one named exception to write-code skills running only in the build state
- In both modes the spec stays the source of truth until the handover, and a build never changes behaviour without a decision record

## Permanent knowledge

- What outlives a feature (tech-documentation or product spec, product rules, glossary, coding standards, the concept) is permanent; feature specs and tickets are temporary ([LAYOUT.md](skills/pipeline-rules/LAYOUT.md))
- The profile key `docs` says where permanent knowledge lives (`docs/` of the code repo, or the workspace) and who keeps it current (the builder or the PM)

## Where the skills come from

- Grilling, the map, triage and most of the other skills come from [mattpocock/skills](https://github.com/mattpocock/skills), copied in verbatim or adapted: [UPSTREAM.md](UPSTREAM.md)
- The spec that stays true, reasons, checks, collectors and the tech-documentation come from a product team's own harness
