# Idea backlog

Applies to every step that notes, reads, changes or moves an idea. The backlog is the folder `ideas/` in the PM's workspace, one file per idea and per initiative, never in a repo of the product.

- An idea is something the PM may want to do later, still open in how. A solution written in it is a hint to consider, never a decision
- Only the PM makes an idea. You can suggest one; note it only after the PM says so
- An initiative groups ideas by the problem or wish behind them; an objective groups initiatives by what should get better in the product. An initiative exists as long as it has ideas, an objective as long as it has initiatives: the script removes empty ones
- In everything the PM reads, name an idea by its ID and its title and an initiative by its ID and its name, never by the ID alone

## The file of an idea

`ideas/I-<n>.md`:

```md
# I-<n> <title>

State: new
Date: <date it was noted>
Features: <features it came up in, for example F-16, F-17>
Initiative: <IN-4>
Size: <S, M or L, a rough guess>
Priority: <1, 2 or 3; 1 comes first within its initiative>
Product part: <where in the product it belongs, for example a capability of the docs tree>
Kind: <bug or enhancement>
Similar: <IDs of similar ideas, for example I-3, I-7>
Parked: <a date, `F-23 is released`, the event or answer it waits for, or `without a trigger`>
Parked with: <the initiative it was parked with as a whole>
Set by the PM: <the values a later triage leaves alone>
Not again: <what triage does not suggest again>

## The PM's words

<unchanged>

## Added by the AI

<only what is needed to understand the words later; for a bug whose test waits outside the runs, also the line `Waiting test: LINK-4-2`>

## Solution hints

<ways to solve it that the PM named>
```

- The state is `new` or `triaged`; parked is no state, both can be parked. Initiative, size, priority, product part, kind and similar ideas come with triage
- Leave out a line or a section that has nothing to say. No priority means: not decided, or not sure

## The file of an initiative

`ideas/IN-<n>.md`; only the script writes it:

```md
# IN-<n> <the problem or wish, in one sentence>

Objective: <what should get better in the product, in one sentence>
Next: <its place in Next; without this line it is in Later>

## Why

<why it is in Next, in the PM's words>

## Why, by the AI

<a why the PM took over from the AI>
```

- An objective is only this line, the same in each of its initiatives, and has no ID
- Next holds five at most and has an order; Later has none. What is being built now are the open features
- The why stays when an initiative goes back to Later

## IDs

- The PM can type `i12`, `I-12` or `idea 12`, and `in4`, `IN-4` or `initiative 4`. Where a step takes a feature ID, a bare number is a feature, never an idea
- Ideas and initiatives keep their IDs, and no ID is used again. New ones come only from the script
- An ID that is not in the backlog: say so and ask, and change nothing for it

## The script

`<plugin>` is the folder of this plugin, `<workspace>` the PM's workspace, `<ids>` one or more IDs with spaces between them.

| Command | What it does |
|---|---|
| `node <plugin>/scripts/ideas.ts next <workspace>` | gives the next ID of an idea |
| `… triage <workspace> [<ids>] [--left]` | what triage starts from; only for you |
| `… overview`, `choice`, `show <IN-ids>`, `groups`, `list [options]` | what the PM reads. They end each parking whose date or release has come, and name it once |
| `… count <workspace>` | how many ideas there are; changes nothing |
| `… set <workspace> <ids> [options]` | sets values of ideas; `none` empties one. `--similar` adds to the links that are there |
| `… group <workspace> <ids> --name … --objective …` | makes a new initiative with these ideas |
| `… change <workspace> <IN-ids> [options]`, `objective`, `ungroup` | changes initiatives and objectives |
| `… order <workspace> <IN-ids>` | sets the whole of Next, in this order |
| `… park <workspace> <ids> [--until <date>] [--when "<trigger>"]`, `unpark` | parks ideas or whole initiatives, or ends it |
| `… join <workspace> <ids>` | joins duplicates into the oldest idea, with their whole text and their features; or initiatives |
| `… delete <workspace> <ids>` | deletes ideas; the ideas of a deleted initiative become `new` |
| `… candidates <workspace> <ids>` | what the PM can take into a feature, numbered |
| `… take <workspace> <feature folder> <ids>` | moves ideas into the feature folder, and saves what a named initiative said |

- Called without a command it prints all commands and options
- IDs, header lines, initiatives, links, joining, deleting and moving always go through the script; it keeps the links between ideas in step on both sides, removes empty initiatives and closes gaps in Next. Only an idea's title and text are written into its file by hand
- Before the first command of a session run `node <plugin>/scripts/check-node.mjs`. It names a problem, or `node` is not there at all: tell the PM that Node 24.2 or later is needed, and leave the backlog as it is

## Note an idea

When the PM says so, in any step, for example "note this as an idea":

1. No text: ask what the idea is, and create nothing before the answer. Ask nothing else
   - The PM says with it that it waits, for example "for in two years": note it all the same; triage parks it
2. Get the ID with `node <plugin>/scripts/ideas.ts next <workspace>`
3. Write the file: a title, `State: new`, today's date, the session's feature, unless the idea clearly has nothing to do with it, and the PM's words unchanged. What you add so that they can be understood later goes under "Added by the AI", a way to solve it that the PM named under "Solution hints"
4. Say it in one line, `Noted: I-13 <title>`, and go on with the interrupted work
