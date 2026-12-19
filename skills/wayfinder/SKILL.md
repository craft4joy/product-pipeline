---
name: wayfinder
description: Chart a feature as a map of decision tickets in its folder, file decision tickets on it, change its state, and resolve its decision tickets one at a time until the way to the destination is clear. Also catches up a feature whose spec fell behind, or adopts one specified elsewhere. Use when a selected idea needs charting, when a feature has open decision tickets, when something must be filed on a feature's map, or when a feature's state or scope changes.
argument-hint: '[catch-up] [<idea | F-12>] [<items> | <state> | <exclusion> | redraft]'
---

A loose idea has arrived, too big for one agent session, and wrapped in fog: the way from here to the **destination** isn't visible yet. Wayfinding is about finding that way, not charging at the destination. This skill charts the way as a **map** in the feature's folder, then works its **decision tickets** (questions whose resolution is a decision, not slices of a build to execute) one at a time until the route is clear.

The destination is a feature settled well enough that `to-spec` can render its spec. Naming it, as a problem and a proposed solution, is the first act of charting: it shapes every decision ticket.

- Profile, states and markers: [../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), [../pipeline-rules/LIFECYCLE.md](../pipeline-rules/LIFECYCLE.md); read `pipeline.yaml` (at the workspace root) before the first step that depends on it
- Map and decision tickets are local files, in every profile: never in the issue tracker, never mirrored there
- Where each file lives: [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md)

## Plan, don't do

Wayfinder is **planning**: each decision ticket resolves a decision, and the map is done when the way is clear, with nothing left to decide before `to-spec` renders the spec. The pull to just do the work is usually the signal you've reached the edge of the map and it's time to hand off. A feature can override this in its **Notes**, carrying execution into the map itself, but absent that, produce decisions, not deliverables. Notes can also override how `research` decision tickets start (for example, the PM starts them): what the Notes say wins over step 6 of "Chart the map" and step 4 of "File items".

## Refer by name

Every map and decision ticket has a **name**: its title, which carries the number (`# 07 Audit skill ask-matt`). In everything the human reads (narration, the map's Decisions so far), refer to it by that name, never by a bare number or slug. A wall of `07, 08, 09` is illegible; names read at a glance. The number and path don't vanish; a name wraps its link, but they ride _inside_ the name, never stand in for it.

## The map

`features/<band>/<ID>/map.md`, the canonical artifact of a feature. Format, header lines and sections: [MAP-FORMAT.md](MAP-FORMAT.md).

The map is an **index**, not a store. It lists the decisions made and points at the decision tickets that hold their detail; a decision lives in exactly one place, so the map never restates it, only gists it and links.

- The whole map at low resolution, loaded once per session
- Open decision tickets are **not** listed: they are found by scanning `tickets/open/`
- `State:` and the truth handover: [STATE.md](STATE.md)
- Filing decision tickets: "File items" below and [FILING.md](FILING.md)

## Decision tickets

`features/<band>/<ID>/tickets/<band>/NN-<slug>.md`. Format, types, frontier, claim and resolve: [TICKET-FORMAT.md](TICKET-FORMAT.md).

- Every decision ticket is **HITL** (worked _with_ a human who speaks for themselves) or **AFK** (driven by the agent alone)
- A HITL decision ticket only resolves through that live exchange; the agent never stands in for the human's side of it (a grilling agent that answers its own questions has broken this)
- Resolve each by its `Type:` line:
  - `research` (AFK): a background sub-agent with a fresh context window that calls the Skill tool with "research"; several run in parallel; each saves its findings to the feature's `material/` and writes nothing else (the caller records the resolution, "Work through the map", step 4); the caller passes the output location (`features/<band>/<ID>/material/`) and the file name (`research-<NN>-<slug>.md`), per [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Sub-agents"; use when knowledge outside the current working directory is required
  - `prototype` (HITL): call the Skill tool with "prototype"; save it under `prototypes/` and link it under Assets; use when "how should it look" or "how should it behave" is the key question
  - `grilling` (HITL): the default; read [../grill-with-docs/SKILL.md](../grill-with-docs/SKILL.md) and follow it for this one decision ticket
  - `task` (HITL or AFK): manual work that must happen before a _decision_ can be made: nothing to decide, prototype, or research, but the discussion is blocked until it's done (signing up for a service so its API can be judged, provisioning access, moving data so its shape can be seen); it earns its place by unblocking a decision, not by delivering the destination; the agent drives it alone where it can; otherwise it hands the human a precise checklist; resolved when the work is done, the answer records what was done and any resulting facts (credentials location, new URLs, row counts) later decision tickets depend on
- Blocking is the `Blocked by:` line; the **frontier** is the edge of the known

## Fog of war

The map is _deliberately_ incomplete: don't chart what you can't yet see. Beyond the live decision tickets lies the **fog of war**: the dim view of decisions and investigations you can tell are coming but can't yet pin down, because they hang on questions still open. Resolving a decision ticket clears the fog ahead of it, graduating whatever's now specifiable into fresh decision tickets, one at a time, until the way to the destination is clear and none remain.

The map's **Not yet specified** section is where that dim view is written down: the suspected question, the area to revisit later. Everything here is in scope, just not sharp enough for a decision ticket. Write as loosely or as fully as the view allows; it doubles as a signpost for collaborators reading where the feature is headed.

**Fog or decision ticket?** The test is whether you can state the question precisely now, _not_ whether you can answer it now.

- **Decision ticket when** the question is already sharp, even if it's blocked and you can't act on it yet.
- **Not yet specified when** you can't yet phrase it that sharply. Don't pre-slice the fog: it's coarser than a decision ticket, and one patch may graduate into several, or none, once the frontier reaches it.

**Not yet specified** excludes what's already decided (Decisions so far), what's already a live decision ticket, and what's out of scope (the next section).

## Out of scope

Fog only ever gathers _toward_ the destination. The destination fixes the scope, so work beyond it is **out of scope**: it isn't fog. Scope, not sharpness, lands it there. The list is `features/<band>/<ID>/out-of-scope.md`; the map only points to it.

- Ruling something out of scope is a scoping act, not a step on the route; it stays out of **Decisions so far**
- Ask for the reason, and for the kind: not done, or deferred (the profile's `deferred-outcome`)
- Write the entry per [../domain-modeling/OUT-OF-SCOPE-FORMAT.md](../domain-modeling/OUT-OF-SCOPE-FORMAT.md)
- An existing decision ticket that sits past the destination: set `Status: out-of-scope`, entry with the decision ticket as source, and move it to `tickets/closed/` in the same operation, links recomputed per [TICKET-FORMAT.md](TICKET-FORMAT.md), "Claim and resolve"
- A boundary set while naming the destination: entry with `source: map (Destination)`
- Deferred: create the idea file per [../triage/IDEA-FORMAT.md](../triage/IDEA-FORMAT.md) (`Status: needs-triage` in `ideas/open/`, Original = the item's wording, `Related to:` this feature) and link it from the entry
- Out-of-scope work never graduates; it returns only on the PM's word, as the format file says

## Invocation

```mermaid
flowchart TD
    I["/wayfinder"] --> Q{"invoked with"}
    Q -->|a selected idea, or a loose one| C["Chart the map"]
    Q -->|a feature id| W["Work through the map"]
    Q -->|a feature id + items| R["File items"]
    Q -->|a feature id + a state| S["Change the state: STATE.md"]
    Q -->|a feature id + something to exclude| O["Rule out of scope"]
    Q -->|a feature id + redraft| D["Redraft the destination"]
    Q -->|catch-up + a feature id| U["Catch up: CATCH-UP.md"]
```

- First check on a feature id: a `Frozen:` line on the map → the one frozen question, [STATE.md](STATE.md), "The frozen rule"
- One decision ticket per session, and how a grilling session differs: [STATE.md](STATE.md), "Rules owned here"

### Chart the map

User invokes with an idea.

1. **Start the feature.**
   - An idea file: found in `ideas/closed/` (`selected` ideas live there, [../triage/IDEA-FORMAT.md](../triage/IDEA-FORMAT.md)); its `Status:` must be `selected` (set by `triage`, "Select"); otherwise say that `/triage` selects it, and stop
   - A loose idea without a file is accepted on the PM's word; `Ideas:` stays empty
   - Feature id: the next free one in the profile's `id-pattern` (no folder in `features/open/` or `features/closed/` carries it), or the one the PM names
   - Create `features/open/<ID>/` (`State: specification` derives the `open/` band); set `Picked up by:` on each idea, `(full)` or `(part)` as the PM says
2. **Name the destination.** Run the context lookup ([../domain-modeling/CONTEXT-LOOKUP.md](../domain-modeling/CONTEXT-LOOKUP.md)), seeded with the ideas' Problem and Goal. Then call the Skill tool twice, for "grilling" and "domain-modeling", to pin down problem and proposed solution. The destination fixes the scope, so it's settled first.
3. **Map the frontier.** Grill again, **breadth-first** this time: fan out across the whole space rather than deep on any one thread, surfacing the open decisions and the first steps takeable now. A question the lookup already answers on record becomes no decision ticket.
4. **Create the map**, per [MAP-FORMAT.md](MAP-FORMAT.md):
   - Header lines: `State: specification`; `Targets:` and `Ideas:` from the ideas; `Depends on:` as named
   - `Interaction spec:` asked of the PM now: does the feature change what a user sees or does in a user interface
   - `Spec weight:` only when the PM wants `light`
   - Destination and Notes filled in, Decisions so far empty, the fog sketched into **Not yet specified**
   - Boundaries named on the way go to `out-of-scope.md`
   - A feature small enough for one session still gets a map, with one decision ticket
5. **Create the decision tickets you can specify now** per "File items" below, then wire `Blocked by:` in a **second pass** (they need numbers before they can reference each other). Everything you can't yet specify stays in the fog.
6. **Fire the research sub-agents**, one per `research` decision ticket just created, in the background and in parallel, unless the map's Notes say otherwise ("Plan, don't do"). Pass each the output location and file name ("Decision tickets"). As each returns, record its resolution as "Work through the map", step 4, says.
7. Stop: charting is one session's work; it hand-resolves nothing. Nudge `/grill-with-docs <ID>`.

### Work through the map

User invokes with a feature id. A decision ticket is **optional**: without one, you pick the next decision, not the user.

1. Load the **map**: the low-res view, not every decision ticket.
2. Choose the decision ticket. If the user named one, use it. Otherwise take the first on the frontier. **Claim it** before any work.
3. Resolve it as its `Type:` names. **Zoom as needed**: read any related or resolved decision ticket on demand; call the Skill tool for whichever skills the `## Notes` block names (one the Skill tool cannot call, for example a skill outside this plugin: read its SKILL.md and follow it).
4. Record the resolution:
   - Call the Skill tool with "domain-modeling": it writes the Answer and the `reasons.md` entries
   - Set `Status: resolved`; add the line under the map's `## Decisions so far` heading; move the ticket to `tickets/closed/` in the same operation, recomputing links to it (the Decisions line included)
5. Add newly-surfaced decision tickets (create, then wire); graduate any fog the answer has made specifiable, clearing each graduated patch from **Not yet specified**. If the answer reveals that a decision ticket (this one or another) sits beyond the destination, **rule it out of scope** rather than resolving it on the route. If the decision invalidates other parts of the map, update those decision tickets, or rule them out of scope.
6. Frontier empty and no fog left → nudge `/to-spec <ID>`.

Other sessions may be working unblocked decision tickets in parallel: re-read a file before writing it, and leave claimed decision tickets alone.

### File items

User invokes with a feature id and items to file.

1. **Frozen check.** A `Frozen:` line on the map → [STATE.md](STATE.md), "The frozen rule".
2. **Requester.** The PM names who asked → `Requested by: <name> · <date>` on every decision ticket of the request; nobody named → no line, and no one is asked.
3. **Per item.**
   - Run the context lookup ([../domain-modeling/CONTEXT-LOOKUP.md](../domain-modeling/CONTEXT-LOOKUP.md)); answered on record → show the answer with its source, no decision ticket
   - Fog-or-decision-ticket test ("Fog of war")
   - Write the decision ticket as [FILING.md](FILING.md), "Steps" 3 to 5, says (`Origin:` is `pm`)
   - Wire `Blocked by:` in a second pass
4. **Hand off.**
   - Fire a background sub-agent per `research` decision ticket, in parallel, with output location and file name ("Decision tickets")
   - Name the filed decision tickets by name (title with its number); nudge `/grill-with-docs <ID>`, decision ticket numbers optional to narrow it

- Filing never asks a gate and never changes `State:`
- The changelog is not written here; `to-spec` writes it per [../pipeline-rules/CHANGELOG-RULES.md](../pipeline-rules/CHANGELOG-RULES.md)

### Rule out of scope

User invokes with a feature id and something to exclude.

1. Frozen check, as in "File items", step 1
2. Follow "Out of scope" above: the reason, the kind, the entry in `out-of-scope.md`; for an existing decision ticket, its status and move; for a deferral, the idea file
3. Re-check the open decision tickets and fog patches the exclusion touches; rule out or update each

### Redraft the destination

User invokes with a feature id and `redraft`.

1. Only on the PM's word
2. Show old → new per part; the PM approves each
3. Then re-check every open decision ticket and fog patch against the new scope

### Catch up

`/wayfinder catch-up <ID>`: read [CATCH-UP.md](CATCH-UP.md) and follow it.

- (a) A feature of this pipeline whose spec fell behind what was built or decided elsewhere
- (b) Adoption: a feature specified outside the pipeline, with no map yet
- Can run again without filing duplicates; the frozen question on a frozen one; publishing stays the PM's own step

## Check and next step

- **Check what was written.** After any step that wrote a file (map, decision ticket, claim, status, move, `out-of-scope.md`, idea), read each file back: it exists at its band path, the header lines and sections the format file names are present, links resolve, the map's Decisions so far holds the line. A failure: stop and report which file and what is missing; no report of success.
- **Next step**, the last line: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step".
