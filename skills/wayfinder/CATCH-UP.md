# Catch-up

`/wayfinder catch-up <ID>`. Brings a feature's records and spec level with what was built or decided elsewhere. Once per feature. It only puts steps of existing skills in order; each skill keeps its own rules.

## Two starting situations

| | Situation | Sign |
|---|---|---|
| (a) Fell behind | a feature of this pipeline whose spec no longer says what was built or decided: decisions moved into implementation tickets, chats, code | `features/<band>/<ID>/map.md` exists (either band) |
| (b) Adoption | a feature specified outside the pipeline: a spec document, no map, no decision tickets, no reasons | no map |

```mermaid
flowchart TD
    S["1 snapshot or import<br/>→ material/"] --> Q{"map exists?"}
    Q -->|no: adoption| A["2 folder + map"]
    Q -->|yes: fell behind| R
    A --> R["3 one round"]
    R --> T["4 taken-over decision tickets"]
    R --> C["5 /collect --all"]
    R --> X["6 /spec-test run:<br/>the build is right"]
    T --> G["7 /grill-with-docs"]
    C --> G
    X --> G
    G --> TS["8 /to-spec"]
    TS --> P["PM decides: /publish"]
```

## Before the first step

- A `Frozen:` line on the map → refuse: [STATE.md](STATE.md), "A frozen feature"
- A `Catch-up:` line on the map → it ran before:
  - Its round is open → resume at the first step the files show as not done
  - Its round is resolved → say so and stop; a later change is an ordinary round ([ROUNDS.md](ROUNDS.md))
- Say which situation it is and list the steps; the PM agrees before step 1
- Steps 5 and 6 read outside the repo: each needs the PM's yes

## Steps

### 1. Snapshot

Kept as the "before"; read later only for comparison.

| Situation | What | Where |
|---|---|---|
| (a) | the generated spec, and every interaction spec file | `material/<file name>-before-catch-up-<YYYY-MM-DD>.md` |
| (b) | the outside spec, unchanged: the file, or the page or pasted text saved as markdown | `material/outside-spec-<YYYY-MM-DD>.<ext>` |

- Never overwritten: a snapshot that exists is kept, whatever its date
- (b): ask the PM for the document; more than one → one file each, a number before the date

### 2. Adopt (b only)

- Feature id: the one the PM names, else the next free one in the profile's `id-pattern`
- Create `features/<band>/<ID>/` in the band the `State:` asked below derives (`open/` before `released`, `closed/` at `released`) ([../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md)); the snapshot of step 1 is the first file in its `material/`
- Write the map ([MAP-FORMAT.md](MAP-FORMAT.md)):
  - `State:` ask which state the feature is in today; never inferred from the document
  - `Order:`, `Spec weight:`, `Interaction spec:` asked; `Depends on:` as named
  - Destination: problem and proposed solution drafted from the outside spec; the PM confirms each part
  - Not yet specified: what the outside spec leaves open
- What the outside spec excludes → entries in `out-of-scope.md` with `source: map (Destination)`; the reason is asked ([SKILL.md](SKILL.md), "Out of scope")
- Nothing else is taken from the outside spec here: no Answer, no `reasons.md` entry, no glossary term

### 3. Open the round

One round carries the whole catch-up.

- Kind: from the profile's `round-kinds`, a kind whose `fed-by` lists both `collected` and `test` and whose `opens-in` admits the map's `State:`
- One fits → take it; several, or none → ask the PM, offering the kinds that open in this state
- Open it per [ROUNDS.md](ROUNDS.md), steps 3 and 4
- Add `Catch-up: <round id> · <date>` to the map's header lines ([MAP-FORMAT.md](MAP-FORMAT.md)); from now on filing skills file into this round ([FILING.md](FILING.md), step 2)

### 4. Taken-over decision tickets

What is specified without a decision record enters the round as decision tickets marked `Taken over:` ([TICKET-FORMAT.md](TICKET-FORMAT.md)).

- (b): one decision ticket per area of the outside spec, by its headings or by the areas a reader would name; never one per sentence
- (a): one per resolved decision ticket whose Answer holds a decision without a `reasons.md` entry and without a no-reason marker (marker per [TICKET-FORMAT.md](TICKET-FORMAT.md), "Facts")
  - A decision without an entry but with a marker is settled: the context lookup honours the marker, it is not re-asked, and it gets no taken-over decision ticket
- Each: `Type: grilling`, `Origin: pm`, `Status: open`
- `## Question`: what holds for this area, and for which reason
- `## Context`: `Taken over: <link to the snapshot or to the earlier decision ticket>, "<heading>"`; a link, never a copy
- No Answer yet; `grill-with-docs` writes it, stating what the source specifies ([../grill-with-docs/SKILL.md](../grill-with-docs/SKILL.md), section 3)

### 5. Collect

- With the PM's yes: call the Skill tool with "collect", arguments `<ID> --all`: every source, no lower bound ([../collect/SKILL.md](../collect/SKILL.md))
- (b), before the first regeneration: `collect` classifies against the outside spec in `material/`, as its step 3 says
- Its access is missing → it says so and stops; go on with step 6 and say what was not read

### 6. Test against the build

`spec-test` is started by the PM; it needs a generated spec and read access to the code.

- (a): tell the PM to run `/spec-test run <ID>`; every FAIL where they pick "the build is right", and every SPEC UNCLEAR, lands in this round through [FILING.md](FILING.md)
- "The spec is right" stays out of the round: it goes to whoever builds, as `spec-test` says
- (b): there is no generated spec yet; this step comes after step 8, and what it files then opens a further round of the same kind
- No code access → skipped; say so in the report: the spec then follows what was written down, never what was built

### 7. Grill

- Tell the PM to run `/grill-with-docs <ID> <round id>`
- Every item gets one outcome and, where a decision is taken, its reason; "as built" alone is no reason ([../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md), "Entry")
- A `collected` or `test` item that contradicts a taken-over passage: both are shown together; one decision settles them

### 8. Regenerate

- Tell the PM to run `/to-spec <ID>`
- Compare the new spec with the snapshot and name in one list what changed, what is new, what is gone
- (b): now step 6

### 9. Publish

Never part of catch-up. The PM runs `/publish <ID>` when they decide the result goes out.

## What catch-up cannot recover

| Not recovered | How it shows in the result |
|---|---|
| A reason nobody remembers | the decision stands in its Answer with its id and has no `reasons.md` entry; on resolving it carries its no-reason marker (per [TICKET-FORMAT.md](TICKET-FORMAT.md), "Facts"), so it renders normally and is not asked or filed again |
| A behaviour decided in a chat or a call that left no trace | nowhere, unless step 6 finds it in the code as a deviation |
| What was built, without code access | nowhere; the report says step 6 was skipped |
| The options that were rejected back then | the Answer of a taken-over decision ticket lists none |

- A reason found later is added the ordinary way: a decision ticket, its Answer confirms the decision, the entry is written

## Completion criterion

- The snapshot is in `material/`
- The map carries the `Catch-up:` line and its round is `resolved`
- Every taken-over passage, collected item and "the build is right" deviation ended as one outcome
- The PM has the list of decisions without a reason and without a marker, and of steps that were skipped
