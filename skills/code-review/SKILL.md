---
name: code-review
description: "Review the changes since a fixed point (commit, branch, tag, or merge-base) along two axes: Standards (does the code follow the code repo's documented coding standards?) and Spec (does the code match what the feature's spec asked for?). Runs both reviews in parallel sub-agents and reports them side by side. Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to \"review since X\"."
argument-hint: '[<fixed point>] [F-12]'
---

Two-axis review of the changes since a fixed point the user supplies:

- **Standards**: does the code conform to the code repo's documented coding standards?
- **Spec**: does the code faithfully implement the feature's spec?

Both axes run as **parallel sub-agents** so they don't pollute each other's context, then this skill aggregates their findings. Sub-agents follow [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Sub-agents". Without a `pipeline.yaml`, work with the defaults and say once that `/setup-product-pipeline` writes one.

## Process

### 1. Pin the fixed point

Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.). If they didn't specify one, ask for it; in an unattended run stop and report that it is missing ([../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Unattended runs").

Run every git command in the `write-code.repo` checkout. The diff is `git diff --merge-base <fixed-point>` plus the untracked files (`git ls-files --others --exclude-standard`). List the commits with `git log <fixed-point>..HEAD --oneline`.

Before going further, confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff stops the review here, with the failing command and its output reported; the sub-agents never start.

### 2. Identify the spec source

The spec is the feature's generated spec, `features/<band>/<ID>/<ID>-spec.md` (`<band>` is `open` or `closed`: look in both). Find the feature, in this order:

1. A feature id the user passed as an argument.
2. The branch name, when it carries a feature id.
3. The implementation ticket named in the commit messages: a file under `features/<band>/<ID>/implementation-ticket/<band>/`.
4. Nothing found: the session may settle it (the feature just discussed, the only open feature), as the rule linked below says. Still nothing: ask the user which feature this is. If they say there isn't one, skip the **Spec** sub-agent and say "no spec available" in the final report.

A feature found without an argument is stated in the first line of the output, as [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant", says.

With the feature found, also collect its test-plan cases: the cases the implementation ticket carries, else `features/<band>/<ID>/tests/test-plan.md`.

### 3. Identify the standards sources

Search the `write-code.repo` checkout for every file that documents how code should be written. `CODING_STANDARDS.md` at the docs home (`../pipeline-rules/PROFILE.md`, "Docs") and `CONTRIBUTING.md`, when they exist, must be on the list. Without a `CODING_STANDARDS.md`, the de-facto standards are the sources: `../writing-for-agents/SKILL.md` for skill text, the validate pass, the core rules in `../pipeline-rules/SKILL.md`.

On top of whatever the code repo documents, the Standards axis always carries the **smell baseline** below: a fixed set of Fowler code smells (_Refactoring_, ch.3) that applies even when a code repo documents nothing. Two rules bind it:

- **The code repo overrides.** A documented standard of the code repo always wins; where it endorses something the baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation. Like any standard here, skip anything tooling already enforces.

Each smell reads *what it is* → *how to fix*; match it against the diff:

- **Mysterious Name**: a function, variable, or type whose name doesn't reveal what it does or holds. → rename it; if no honest name comes, the design's murky.
- **Duplicated Code**: the same logic shape appears in more than one hunk or file in the change. → extract the shared shape, call it from both.
- **Feature Envy**: a method that reaches into another object's data more than its own. → move the method onto the data it envies.
- **Data Clumps**: the same few fields or params keep travelling together (a type wanting to be born). → bundle them into one type, pass that.
- **Primitive Obsession**: a primitive or string standing in for a domain concept that deserves its own type. → give the concept its own small type.
- **Repeated Switches**: the same `switch`/`if`-cascade on the same type recurs across the change. → replace with polymorphism, or one map both sites share.
- **Shotgun Surgery**: one logical change forces scattered edits across many files in the diff. → gather what changes together into one module.
- **Divergent Change**: one file or module is edited for several unrelated reasons. → split so each module changes for one reason.
- **Speculative Generality**: abstraction, parameters, or hooks added for needs the spec doesn't have. → delete it; inline back until a real need shows.
- **Message Chains**: long `a.b().c().d()` navigation the caller shouldn't depend on. → hide the walk behind one method on the first object.
- **Middle Man**: a class or function that mostly just delegates onward. → cut it, call the real target direct.
- **Refused Bequest**: a subclass or implementer that ignores or overrides most of what it inherits. → drop the inheritance, use composition.

### 4. Spawn both sub-agents in parallel

Issue both sub-agent calls together, in the foreground, and aggregate the reports they return.

**Standards sub-agent prompt** should include:

- Both diff commands and the commit list.
- The list of standards-source files you found in step 3, **plus the smell baseline from step 3** pasted in full (the sub-agent has no other access to it).
- The brief: "Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Under 400 words."

**Spec sub-agent prompt** should include:

- Both diff commands and the commit list.
- The path of the feature's generated spec, and the test-plan cases from step 2.
- The brief: "Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong; (d) test-plan cases the diff would fail. Quote the spec line or the test-plan case for each finding. Under 400 words."


### 5. Aggregate

Present the two reports under `## Standards` and `## Spec` headings, verbatim; only fix formatting. Do **not** merge or rerank findings, because the two axes are deliberately separate (see _Why two axes_).

End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes: that's the reranking the separation exists to prevent.

### 6. Settle each spec deviation

Every finding under `## Spec` is a deviation between the spec and the code. Settle each one by [../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md): fix list, or a decision ticket filed through [../wayfinder/FILING.md](../wayfinder/FILING.md) with `Origin: build`. This skill settles its own findings, standalone or called by `implement` or `implement-spec`; the caller only applies the fix list and runs the retry. This skill never edits code: it prints the fix list in its output, under `## Spec`, for whoever builds, and it runs no retry (no fix pass happens here; a caller runs it). Standards findings are reported only; they are not settled by `FINDINGS.md`. A decision ticket's question is the deviation; its context points at the diff hunk and the spec line.

No Spec findings, or no spec: file nothing and say so.

Check what you wrote: read each filed decision ticket back; it exists, has `Origin: build` and a non-empty question. A ticket that fails the check stops the run: report which one and why.

### 7. Next step

Last line of the output: the line printed by `python3 <skill folder>/../ask-matt/scripts/status.py next <ID> --root <workspace root>` (absolute paths), unchanged ([../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step"). No feature found: print nothing for this step.

## Why two axes

A change can pass one axis and fail the other:

- Code that follows every standard but implements the wrong thing → **Standards pass, Spec fail.**
- Code that does exactly what the issue asked but breaks the project's conventions → **Spec pass, Standards fail.**

Reporting them separately stops one axis from masking the other.
