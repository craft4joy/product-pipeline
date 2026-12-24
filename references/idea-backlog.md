# Idea backlog

Applies to every step that notes, reads, changes or moves an idea. The backlog is the folder `ideas/` in the PM's workspace, one file per idea, never in a repo of the product.

- An idea is something the PM may want to do later, still open in how. A solution written in it is a hint to consider, never a decision
- Only the PM makes an idea. You can suggest one; note it only after the PM says so
- In everything the PM reads, name an idea by its ID and its title, never by its ID alone

## The file

`ideas/I-<n>.md`:

```md
# I-<n> <title>

State: new
Date: <date it was noted>
Features: <features it came up in, for example F-16, F-17>
Size: <S, M or L, a rough guess>
Priority: <1, 2 or 3; 1 comes first>
Product part: <where in the product it belongs, for example a capability of the docs tree>
Kind: <bug or enhancement>
Similar: <IDs of similar ideas, for example I-3, I-7>

## The PM's words

<unchanged>

## Added by the AI

<only what is needed to understand the words later>

## Solution hints

<ways to solve it that the PM named>
```

- The state is `new` or `triaged`. Size, priority, product part, kind and similar ideas come with triage
- Leave out a line or a section that has nothing to say. No priority means: not decided

## IDs

- The PM can type `i12`, `I-12` or `idea 12`. Where a step takes a feature ID, a bare number is a feature, never an idea
- An idea keeps its ID, and no ID is used again. Take a new one only from the script
- An ID that is not in the backlog: say so and ask, and change nothing for it

## The script

`<plugin>` is the folder of this plugin, `<workspace>` the PM's workspace, `<ids>` one or more IDs with spaces between them.

| Command | What it does |
|---|---|
| `node <plugin>/scripts/ideas.ts next <workspace>` | gives the next ID |
| `node <plugin>/scripts/ideas.ts list <workspace> [options]` | lists ideas, selected and in order |
| `node <plugin>/scripts/ideas.ts set <workspace> <ids> [options]` | sets title, state, size, priority, product part, kind, features or similar ideas; `none` empties one. `--similar` adds to the links that are there |
| `node <plugin>/scripts/ideas.ts join <workspace> <ids>` | joins duplicates into the oldest one, with their whole text and their features |
| `node <plugin>/scripts/ideas.ts delete <workspace> <ids>` | deletes ideas |
| `node <plugin>/scripts/ideas.ts take <workspace> <feature folder> <ids>` | moves ideas into the feature folder |

- Called without a command it prints all options
- IDs, header lines, links, joining, deleting and moving always go through the script; it keeps the links between ideas in step on both sides. Only an idea's title and text are written into its file by hand
- Before the first command of a session run `node <plugin>/scripts/check-node.mjs`. It names a problem, or `node` is not there at all: tell the PM that Node 24.2 or later is needed, and leave the backlog as it is

## Note an idea

When the PM says so, in any step, for example "note this as an idea":

1. No text: ask what the idea is, and create nothing before the answer. Ask nothing else
2. Get the ID with `node <plugin>/scripts/ideas.ts next <workspace>`
3. Write the file: a title, `State: new`, today's date, the session's feature, unless the idea clearly has nothing to do with it, and the PM's words unchanged. What you add so that they can be understood later goes under "Added by the AI", a way to solve it that the PM named under "Solution hints"
4. Say it in one line, `Noted: I-13 <title>`, and go on with the interrupted work
