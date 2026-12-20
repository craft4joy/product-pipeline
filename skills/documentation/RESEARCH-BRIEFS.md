# Research and audit briefs

Prompt templates for the background agents of `documentation create` and `update`. Fill `<…>`. An agent knows only what its brief says.

## Split

One agent per area; narrow beats wide. An agent given "the whole client" stalls; one per client, or per module of a large client, delivers.

| Area | Typical sources |
|---|---|
| service | models, validation, permission checks, state changes, jobs, events, migrations, behaviour tests |
| each client surface | screens, navigation, forms, labels and their translations, what is shown to which role |
| settings and permissions | every option: where, who may change it, values, default, effect |
| notifications and integrations | every message sent (trigger, recipient, channel, text), data taken in, data given out |

## Output rules

Appended to every research brief.

```
Output rules (strict):
- Write findings to <absolute path given by the caller>/<area>.md as you go, not only at the end
- Every fact is one bullet with a citation `<repo>/<path>:<line>`. No citation → do not write it
- Never infer intent. Ambiguous or untraceable → a final "## Unresolved" section saying what you checked
- Read-only: change no file in any repo
Final reply: a summary of at most 15 lines and the top unresolved items.
```

## Service brief

```
Goal: a citation-backed fact base of the SERVICE behaviour of <product>, for documentation that must never invent a fact.
Source: <repo path> at commit <sha>. Existing docs and the glossary are orientation only: verify them against the code and list every claim the code contradicts.
Cover, per resource: fields (type, required, default, allowed values); validation rules and their error messages; who may read and who may do each write, per role; states and transitions; side effects (events, jobs, recalculations); switches that gate behaviour; clean-up of data.
Behaviour tests state behaviour: cite them.
<output rules>
```

## Client surface brief

```
Goal: a citation-backed fact base of <product> as shown in <client>. The facts will be checked in the running product, so be concrete about what appears on screen.
Source: <path> at commit <sha>. Stay inside this client.
Cover: every screen (layout, columns, filters, defaults, empty / loading / error states); every action and which role sees it; how every displayed number is computed; exact labels with their translation keys; strings present but referenced nowhere (mark: not visible).
End with "## Observation checklist": role, steps, expected result including the label.
<output rules>
```

## Settings and permissions brief

```
Goal: a citation-backed fact base of every setting and every permission rule of <product>.
Source: <repo paths> at commit <sha>.
Cover, per setting: where it is changed, who may change it, values, default, what it changes elsewhere. Per role: what it may read and write, and where the rule is enforced.
End with "## Observation checklist".
<output rules>
```

## Notifications and integrations brief

```
Goal: a citation-backed fact base of how <product> talks to people and to other systems.
Source: <repo paths> at commit <sha>.
Cover: (1) every message sent: condition, recipients, channel, language, text, opt-out; (2) data the product takes in and the effect of each; (3) who reads the product's data and what they do with it; (4) what gates access to the product (plan, licence, switch).
<output rules>
```

## Audit brief

Two agents, the topic files split between them. Give the files, not your reasoning.

```
You audit product documentation for factual accuracy against the source code. Read-only.
Files: <tech-documentation/<product>/ files to audit>. Format: <path to DOCUMENTATION-FORMAT.md>. Citations are `<repo>/<path>:<line>`; repos are listed in sources.md.
For every fact with a code citation, open the code and check that the statement is supported, not only that the line exists. Read beyond the cited lines when needed. For labels, check the exact strings. A [seen] or [api] fact that the code contradicts → CONFLICT. Aim for at least 80 facts per agent.
Flag: WRONG · UNSUPPORTED · OVERSTATED · CONFLICT · MISSING-CRITICAL. Do not flag style or confirmed facts.
Final reply: one item per finding: file:line, the statement, the verdict, the evidence (path:line and a quote), a suggested wording. Then "N facts checked, M findings".
```

## Audit brief for update

The audit brief, limited to the touched topic files, plus: "focus on facts whose cited code changed between <old sha> and HEAD".
