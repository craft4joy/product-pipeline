# collect

## What it does

Reads what happened outside the pipeline after a spec was written - review comments on the published spec, and decisions the builders made in implementation tickets and merge requests - and checks each against the current spec. Every item that contradicts the spec or adds behaviour it does not state becomes a decision ticket; the rest is only logged. It changes nothing in the issue tracker or on a merge request.

## When to use it

- The builders ask or you want to know what they decided while building
- You wonder whether the spec is still current with the build
- You want review comments on the spec pulled in
- Answers to a questionnaire came back and should become decision tickets (`/collect <ID> answers`)
- Before a feature is frozen, so late decisions are settled first
- To check the spec itself against the code, use `spec-test`; to push the spec out, use `publish`

## Common questions

**Why did it stop and say `to-spec` comes first?**
There is no generated spec to compare against. After an adoption, the outside spec saved in `material/` stands in.

**Why does `comments` read nothing?**
With the local tracker there is no spec issue; only a wiki page, when `publish.wiki` is on, has comments.

**Will it file the same item twice?**
No. Every run is appended to `material/collect-log.md`; an item already there is skipped unless it changed since.

## It's working if

- Each item since the last run is in `material/collect-log.md` with one class
- Every contradicting or new item has a decision ticket that names its source
- Nothing outside the workspace changed

## The practice behind it

Collect build decisions is living documentation: the spec stays true because what is learned while building flows back into it. Source: Adzic, [Specification by Example](https://gojko.net/books/specification-by-example/).
