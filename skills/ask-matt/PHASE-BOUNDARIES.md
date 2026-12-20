# Phase boundaries

A **phase** is a chunk of work inside a session: the triage, a round of grilling, the spec review. The definition is fuzzy on purpose: a phase ends when you think *"ok, we're done with that"*.

The **phase boundary** is the gap between two phases, and it is the only place this decision belongs. Mid-phase there is no decision to make: continue, or split the work that's left into subagents. Compacting mid-phase makes the agent lose the thread.

## The five options

| Option       | What it does                                                    |
| ------------ | --------------------------------------------------------------- |
| **Continue** | Stay in the session. No context switch at all.                    |
| **`/clear`** | Empty the context window and start from nothing.                  |
| **`/handoff`** | Write a portable markdown file and seed a session anywhere with it. |
| **Subagent** | Send the task to its own context window and get a report back.     |
| **`/compact`** | Compress this context and seed a fresh session with the summary.  |

## The tree

Work top to bottom at the boundary. The first **yes** wins.

**1. Can you continue in this session?** Two things make the answer yes: the next phase needs this phase as a **primary source**, or you have enough [smart zone](https://www.aihero.dev/ai-coding-dictionary/smart-zone) left (~150k tokens) for the next phase to fit. A round of grilling → `/to-spec` is the standard yes: the spec is generated from the records, but the session that just wrote them catches what a record left thin. Continue costs nothing and loses nothing, so rule it out before anything else.

**2. Is the context irrelevant to what comes next?** Is everything in this session (the exploration, the dead ends) disposable? If so, **`/clear`**. It is the cheapest move on the board: it takes no time and hands back the whole window. `/clear` also isn't terminal: the old session stays resumable.

In this pipeline the answer is yes more often than elsewhere: a resolved decision ticket carries its answer, `reasons.md` carries the reason, the map carries the gist. Between two sets of questions, between one feature and the next, after `/to-spec` and before `/check`: the files hold what the next phase reads, so clear.

The cost of getting this wrong is one-way. Clear a context whose decisions are *not yet on record* and you lose the **reason** behind them, and no amount of reading the spec back gets it returned. Resolve the decision ticket in hand before you clear.

**3. Do you need to hand off?** `/handoff` is narrow. You need it only when you are:

- swapping to a **new harness**,
- moving to a **new directory** or repo (a prototype in its own directory, the code repo of the build),
- sending the work to a **colleague** (a peer taking over the questions, a reviewer),
- or forking a side task you found **mid-phase** without derailing what you're doing.

That list is the whole clause. What `/handoff` buys is **portability**: a file that travels, kept in the feature's `material/`. If nothing is travelling, you don't need it.

**4. Can the task be done AFK?** Is it scoped tightly enough to run with you away from the keyboard, no steering? Then send it to a **subagent** and leave this session untouched. A decision ticket with driver AFK is the standard case: a `research` decision ticket reads its primary sources and reports, and you aren't needed while it does. The kinds of `/check` and the research areas of `/documentation create` run the same way.

**5. Otherwise, `/compact`.** Relevant context, same harness, same directory, and you need to stay in the loop: this is where the tree lands. Pass it an instruction (`/compact we go on with the open decision tickets on proration`) so the summary keeps what the next phase needs.

`/compact` is the **default, not the first reach**. It sits at the bottom because the four questions above it are all cheaper or more precise. The failure mode when people start here is a fresh session that is confidently wrong about a decision the summary flattened. Here the cure is at hand: a decision belongs in its decision ticket before the boundary, and then question 2 already answered yes.

## Primary and secondary sources

Every move except **Continue** turns a **primary source** into a **secondary source**: the session as it happened, replaced by a summary of it. The trade is always the same shape:

| Source                            | Information | Noise | Room to move |
| --------------------------------- | ----------- | ----- | ------------ |
| Primary (Continue)                | Full        | Lots  | Little       |
| Secondary (`/compact`, `/handoff`) | Lossy       | Less  | Lots         |

This is the ground for putting question 1 first. You only pay the lossiness when staying costs more than it saves.

The pipeline's records are a third kind: written to be read back. A decision ticket's Answer and its `reasons.md` entries are what the context lookup hands the next session, so what is on record survives every option in the table.

## Typical boundaries

| Boundary | Usual choice |
| --- | --- |
| Triage → the selected idea's map | Continue: the map starts from what triage established |
| One round of grilling → `/to-spec` | Continue |
| `/to-spec` → `/check` | `/clear`, or subagents for the check kinds |
| Spec → peer review by a colleague | `/handoff`, or nothing: the feature folder is the handoff |
| Feature finished → next feature | `/clear` |
| Long set of questions, window nearly full, decision tickets left | resolve the one in hand, then `/clear` and reopen from the map |

## These are judgement calls

The questions are not objective: each has taste in it, and the same boundary can go two ways on two days. The value is in asking them **in order**, at the boundary rather than in the middle of the work.
