# Cross-effects

What this feature's spec changes outside its own scope without anyone having decided it.

## What counts

- **Gap**: something that must be built for this feature to work. Not a finding.
- **Hidden cross-effect**: existing or planned behaviour outside this feature that changes as a side effect. A finding.
- **Reversal**: a decision here that contradicts an active decision elsewhere, without this feature's `reasons.md` recording it. A finding.

A finding is worth filing when both hold: a user of the other feature can observe the change (a screen, a calculation, a report, a notification, a permission), and neither the spec, `reasons.md` nor `out-of-scope.md` names it. That is the "would surprise a PM" test; when unsure, file it with `Confidence: low`.

Expected build work is no finding:

- Code that must change to support the new behaviour
- Lists, enumerations or texts that need a new entry
- New logic the spec already implies
- Any change inside the feature's own scope that the spec covers
- Defects the builders will meet and fix

## Method

Read first, in full: the generated spec, `map.md`, `reasons.md` (active entries), `out-of-scope.md`, earlier `material/check-cross-effects-*.md`.

- An **active** entry has the status `active` in its heading; a **topic** is a value of an entry's `topics:` ([../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md))
- **Repos are available** when the profile's code repo (`repo`, or the entries of `repos.txt`) is checked out under `repos/`

1. **Other features**
   - Every feature in the map's `Depends on:` line
   - Every idea an `out-of-scope.md` entry was deferred to, and the feature that picked it up; an entry with no idea link has nothing to follow: skip it
   - Every feature whose `Targets:` overlap this feature's, or whose `reasons.md` shares a topic with it
   - Read that feature's own spec and `reasons.md`; a mention of it elsewhere is no substitute
   - Frozen features count: their spec is the sharpest record of what was built
   - Look for a collision: a flow, calculation, permission or notification that behaves differently once both features hold
2. **Reversal check**
   - Run `../domain-modeling/CONTEXT-LOOKUP.md`, tiers 5 to 7, per topic of this feature's active decisions
   - A spec item contradicts an entry found, and this feature's `reasons.md` has neither `supersedes` nor `Deviates:` for it → finding "reverses F-7 D-4", linking the other entry so the PM can weigh its reason
3. **Product rules**
   - `rules/README.md`, then each rule file whose topic the spec touches
   - A spec item changes what a rule states for other features → finding
   - Plain conformance to a rule is the `quality` kind's job
4. **Tech-documentation**, when the profile uses one
   - Shipped behaviour the spec changes without saying so → finding
5. **Code**, when repos are available; never required
   - Only to settle a coupling question the records leave open
   - Read the files the question needs, nothing more
   - State in the finding's Confidence line what was read or observed

## Finding

- **What changes**: the behaviour that changes, for whom
- **Coupling**: what connects the two (shared data, shared screen, shared rule, an event, a reversed decision with its id)
- **Confidence**: `high`, `medium` or `low`, plus what it rests on; lower it when a coupling was inferred and not read
- **Decision ticket**: added by the run after filing, not by the reader; every line of a finding: [RUN-RECORD.md](RUN-RECORD.md), "Finding, per kind"

## Completion criterion

- Every feature from step 1 was read in its own files
- Every topic of this feature's active decisions went through the reversal check
- Every finding names the other side precisely: feature id and decision id, rule section, or tech-documentation fact
