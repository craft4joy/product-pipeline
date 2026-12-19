# Lifecycle

## States

- Idea states (in the idea's `Status:`, never in a feature's `State:`): `idea → backlog → selected`; a selected idea starts a feature
- Feature states, fixed: `specification → review → finished`
- After `finished`: the profile's `downstream` states, in order
- Side exits of an idea: `wontfix`, `already-exists`, `merged` (see `triage`)
- Skills in the states (order and detail: `ask-matt`):
  - `specification`, `review`: `wayfinder`, `grill-with-docs`, `to-spec`, `check`, `spec-review` (peer review: a check before `finished` when the profile's `peer-review` is `on`, [PROFILE.md](PROFILE.md), "Peer review")
  - `finished`: `spec-test plan`, `to-tickets`, `user-docs create`
  - `downstream`: `collect`, `spec-test run`, `publish`, `user-docs update`
  - At the handover: `wayfinder` freezes, `baseline fold` when the profile says so

```mermaid
stateDiagram-v2
    [*] --> idea
    idea --> backlog: triaged
    backlog --> selected
    selected --> specification: feature starts
    specification --> review
    review --> finished
    finished --> downstream
    downstream --> [*]: truth-handover state entered, spec frozen
```

## Where the state is

- An idea: `Status:` line of its file
- A feature: `State:` line at the top of its `map.md`; writers and the rule they follow: [../wayfinder/STATE.md](../wayfinder/STATE.md)
- Everything else (what is open, what is next) is derived, see `ask-matt`

## The three markers

| Marker | Effect |
|---|---|
| `tracking-from` | from this state on, a decision ticket filed in it is due for the changelog entry of the next `to-spec` run ([CHANGELOG-RULES.md](CHANGELOG-RULES.md) defines "due") |
| `build-state` | the state in which the feature is built; `to-tickets` output is worked here; with `write-code` on, the write-code skills run here; one named exception: `auto-build`'s spec half ([PROFILE.md](PROFILE.md), "write-code") |
| `truth-handover` | on entering it: spec frozen, its behaviour rules fold into the baseline when the fold condition below holds, no further decision tickets |

## Source of truth

| Phase | Truth | Deviation is settled by |
|---|---|---|
| before `finished` | the records (decision tickets, `reasons.md`); the spec renders them | a decision ticket |
| `finished` up to the handover | the spec; the build is tested against it | spec is right → fix the build; build is right → decision ticket, regenerated spec |
| after the handover | the code; the baseline describes it | a new idea linked to the frozen feature |

- A build never changes behaviour without a decision record
- A spec that fell behind what was built, or a feature specified outside the pipeline: `/wayfinder catch-up <ID>` (`../wayfinder/CATCH-UP.md`); after the handover the frozen question comes first
- At the handover, once:
  - `State:` set to the handover state, `Frozen: {date}` added to the map
  - One last `/to-spec` run renders the frozen header (`../to-spec/SPEC-TEMPLATE.md`) in the spec and in every interaction spec file; with that header present `to-spec` asks the frozen question
  - Fold condition, stated only here: `baseline.use: on` and `baseline.kept-current-by: spec`. Then the spec's behaviour rules fold into the baseline, tagged with the feature id (`/baseline fold`); otherwise nothing folds. `ask-matt`, `baseline` and `status.py` follow this line
- After the handover every skill asks "frozen; continue anyway?" before it writes on the feature, with a linked idea as the way back: [../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule"

## State stamp

Every decision ticket records the state the feature was in when it was filed, in the profile's own state names.
