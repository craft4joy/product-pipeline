# Product Pipeline

The terms of the Product Pipeline: how a **Feature** is planned from its **Broad step** to a **Spec**, and how the **Docs tree** keeps what the product does and why.

## Feature

**Feature**:
A change to the product, planned from its **Broad step** to a **Spec** in its own **Feature folder**.
_Avoid_: ticket, story, epic, idea

**Feature folder**:
The folder that holds everything a **Feature** is planned from and the **Spec** generated from it, under `features/open/` until it is closed, then under `features/closed/`.
_Avoid_: workspace, ticket folder

**Progress file**:
The file in a **Feature folder** to which each step appends one line when it finishes; the **Feature**'s **State** is read from it.
_Avoid_: ledger, status file, log

**State**:
Where a **Feature** stands, read from its **Progress file**, together with its **Phase**.
_Avoid_: status, stage

**Phase**:
The section of the lifecycle a **State** belongs to: Spec, Build or Ship.
_Avoid_: stage

## Broad step

**Broad step**:
The first step of a **Feature**, which settles its problem, objective, chosen direction, rejected alternatives and what it will not do, by one of two ways.
_Avoid_: ideation, discovery, shaping

**Intent**:
What the PM actually wants from a **Feature**, written down by `interview-me` before the **One-pager**.
_Avoid_: brief

**One-pager**:
The result of the **Broad step** made by `idea-refine`: problem, recommended direction, rejected directions with why, assumptions, MVP and Not Doing.
_Avoid_: direction doc, concept, idea file

**Design doc**:
The result of the **Broad step** made by `brainstorming`, holding the same sections as a **One-pager**.
_Avoid_: design spec, concept

**Recon**:
Reading what is already known before asking: inside recon reads the **Docs tree**, the **Rules** and the **Product glossary**; outside recon looks at other products, patterns and standards, and runs only after the PM agrees.
_Avoid_: research, discovery

## Spec

**Capability map**:
The list of a **Feature**'s **Modules**, with their dependencies and order, approved by the PM before the first **Module** session.
_Avoid_: parts list, breakdown

**Module**:
One row of a **Capability map**, settled in its own session and saved in its own **Module file**; it names the **Capability** or **Capabilities** it changes.
_Avoid_: part, round, ticket

**Module file**:
The file of one **Module**, holding its **Decisions** and **Open questions**.
_Avoid_: part file, grilling file, round file

**Decision**:
An answer the PM gave in a **Module** session, saved with its **Reason** and/or **Added value** when known.
_Avoid_: ruling, ticket

**Reason**:
Why a **Decision** or **Behaviour** is the way it is; optional and never guessed.
_Avoid_: rationale, justification

**Added value**:
What a **Decision** or **Behaviour** brings to the user or the business; optional and never guessed.
_Avoid_: benefit, business value

**Open question**:
A point a **Module** session or the **AI review** could not settle, saved in a **Module file** for the PM.
_Avoid_: ticket, issue, TODO

**Spec**:
The description of a **Feature**'s behaviour, generated from its **Broad step** result and all **Module files**, stored as a **Change** and shown as a **Rendered spec**; never edited by hand.
_Avoid_: PRD, requirements document, ticket

**Change**:
A **Spec** stored as one item per **Behaviour** — added, modified or removed by **Behaviour ID** — which is merged into the **Docs tree** at **Release**.
_Avoid_: delta spec, amendment

**Rendered spec**:
The full, readable form of a **Spec**, in which each changed **Behaviour** sits inside its **Capability** document, for devs and reviewers who do not know the **Docs tree**.
_Avoid_: spec document, PDF

## AI review

**AI review**:
The review of a **Spec** by AI: a self-review, then three reviewers in parallel, then one fix loop; not the review by humans.
_Avoid_: spec review, peer review, QA

**Builder check**:
The reviewer that plays a builder who has to build from the **Spec** without asking its author, and reports only the questions where a wrong guess would matter.
_Avoid_: dev review

**Finding**:
One point a reviewer reports, sorted into answered already, minor, for the PM, or dismissed.
_Avoid_: issue, comment, remark

**Correction**:
A change to a **Module file** made from a **Finding** that the inputs already answer, or that shows an unclear or missing point in the **Spec**, with its source in words.
_Avoid_: patch

## Solo build

**Plan**:
The technical file a **Feature** is built from, written from its approved **Spec** and split into tasks; approved by the PM before the build starts.
_Avoid_: implementation plan, roadmap, task list

## Docs tree and knowledge

**Docs tree**:
The layer above the code that describes what the product does and why, one document per **Capability**; the product's truth after a **Release**.
_Avoid_: wiki, baseline, tech documentation

**Capability**:
Something the product can do, described in one document of the **Docs tree** as a set of **Behaviours**.
_Avoid_: area, epic

**Behaviour**:
One thing the product does, inside a **Capability** document, with a stable **Behaviour ID** and an optional **Reason** and **Added value**.
_Avoid_: story, function

**Behaviour ID**:
The identifier of a **Behaviour**, the same for its whole life and never reused.
_Avoid_: key, number

**Rule**:
A generalisation of several similar **Reasons** or **Added values**, confirmed by the PM, that every step follows.
_Avoid_: guideline, policy, principle, convention

**Exception**:
A **Behaviour**'s agreed deviation from a **Rule**, recorded with that **Behaviour**.
_Avoid_: override, waiver

**Knowledge**:
The **Rules** and the past **Reasons** and **Added values**, read by every step before it suggests anything.
_Avoid_: memory, learnings

**Onboarding**:
Building the **Docs tree** from an existing product's code once, one document at a time, each confirmed by the PM.
_Avoid_: import, migration, baseline

## Release

**Release**:
The moment a **Feature** is shipped, recorded by `close-feature` in the **Progress file**; then the **Change** is merged and the **Feature folder** is closed.
_Avoid_: launch, deploy, handover

## Glossaries

**Product glossary**:
The terms of the product a PM manages, in `docs/GLOSSARY.md` of its code repo, read by every step that touches the domain.
_Avoid_: dictionary, vocabulary, domain model

**Plugin glossary**:
The Product Pipeline's own terms, used when a skill is written or changed and not read by skills at runtime; for this repo it is the same file as its **Product glossary**.
_Avoid_: pipeline vocabulary
