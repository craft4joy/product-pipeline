# Out of scope

Applies to every step that plans a feature, to a round of changes after the build and to the release. `out-of-scope.md` in the feature folder is the one place for everything the feature leaves out.

## The list

```md
# Out of scope

- **<what is left out>** — not done — <reason, when there is one>
- **<what is left out>** — deferred, I-12 — <reason, when there is one>
```

- `not done`: simply left out. What you leave out yourself is `not done`
- `deferred, I-<n>`: the PM wants to keep it for later, as the idea with this ID
- A point stands in the list once
- The deferred points of the build are small findings in the code and do not belong here. The PM can note one as an idea

## When it is written

- **Broad step:** what the PM ruled out, once the PM confirms the document
- **Capability map, module session, answers after an AI review, answers to gaps in the plan step:** right away
- **After the build:** leaving something out and taking an entry back wait for the PM's yes that starts the round of changes, like every other change to what gets built

Read the list before you suggest something: what stands on it is not suggested again. A change of the list alone does not generate the spec again and does not touch its approval; the list itself is always the current one.

## Defer

Only when the PM says so, for example "defer that". It never waits for the PM's yes that starts a round of changes.

1. Note the idea right away, as "Note an idea" in [the idea backlog](idea-backlog.md) says: with the entry's text and reason, under "Added by the AI" where you wrote them; it names this feature
2. The entry becomes `deferred, I-<n>`

When that idea is deleted later, the entry stays as it is.

## Take back

What the PM takes back into the feature becomes a decision in a module file, and its entry leaves the list. It was `deferred`: delete its idea with `delete`; when the idea is gone already, go on.

## A feature without the list

Its broad step ran before there was one. The first step that needs it makes it from "Not Doing" in `one-pager.md`, the out-of-scope line of `intent.md` or the non-goals in `design.md`, each point as `not done`. Those documents stay as they are.
