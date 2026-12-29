---
name: backlog
description: "The PM's idea backlog. Use in any step when the PM says \"note this as an idea\" or has something for later, wants to see or sort (triage) the backlog, asks what to build next, or changes ideas, initiatives or objectives."
argument-hint: "[an idea in one sentence | overview | what next | triage 12 14 | in4 before in7 | park 12 until 2027-03-01]"
---

# Backlog

## Overview

An objective groups initiatives, an initiative groups ideas. The PM compares a few initiatives instead of all ideas; you keep the groups, so that the PM has almost no upkeep.

This skill never works out an idea: the broad step of a feature does that, and it begins with the problem.

## Rules

- Follow [the idea backlog](../../references/idea-backlog.md) for the files, the IDs and the script, and [refer-by-name](../../references/refer-by-name.md) for everything the PM reads. `<script>` is `node <plugin>/scripts/ideas.ts`
- Use the glossary's terms, and respect the docs tree and the constitution (see [the domain rules](../../references/domain.md)). To note an idea or show the backlog you need none of them; do not challenge the PM's terms here
- In this skill a bare number is the ID of an idea: `backlog triage 12 14`. An initiative always needs its letters: `in4`
- Work on the backlog writes no progress line, also in the middle of a feature, and it needs no setup
- What the script prints for the PM goes into your message as it is, in its order. Never save it in a file

What the PM wants decides the section:

| The PM | Section |
|---|---|
| has something for later | Note |
| asks for the overview, or says nothing at all | Overview |
| asks what to build next | Choose what comes next |
| asks for triage | Triage, then "What the PM reads" there |
| asks for ideas, an initiative, or what is parked | Lists |
| names a change | Change |

## Note

As "Note an idea" in the idea backlog says. Noting never starts triage.

## Triage

You sort by yourself: no table to confirm, no question first. The PM corrects afterwards.

1. **Read:** `<script> triage <workspace>`; with the ideas the PM named: `… triage <workspace> 12 14`; when the PM asked for triage or for the ideas that are left: `… --left`. `Nothing to sort.`: the section ends here
   - Open the file of each idea to sort. Read the docs tree's list of capabilities, and the document of each one an idea touches
   - `triaged: give it only an initiative` behind an idea: skip step 3 for it, it keeps its values
   - It ends with `Not moved over yet`: the backlog is from before there were initiatives. When the PM asked for the overview, triage or the choice, go to "Move an existing backlog" after this triage; sort only the new ideas here, and leave out initiatives
2. **Give each idea its initiative.** Group by the problem or wish behind the idea, by meaning, never by product part
   - One that is there and fits: `<script> set <workspace> <ids> --initiative IN-4`
   - None fits: `<script> group <workspace> <ids> --name "<which problem or wish, one sentence>" --objective "<what should get better in the product, one sentence>"`. Use an objective that is there when it fits; 5 to 7 in all are the aim, not a limit
   - An idea that fits nowhere gets an initiative of its own. There is none for "miscellaneous", under any name
   - The idea came up in a feature whose folder holds an `ideas/IN-<n>.md`: prefer that initiative while it is still there
3. **Give each idea its values** with `set`: size (a rough guess), product part, kind, `--similar`, and a priority within its initiative, 1 being the first there. Not sure of the priority: leave it empty. Without an initiative add `--state triaged`
   - Product part: one the backlog already uses, or the name of a capability of the docs tree; a new one only when none fits
   - Compare each idea with all other ideas, by meaning and not by wording; open the file of one that could be a duplicate or similar
4. **Park only what waits by the PM's own words**, for example "when we have the first customer" or "in two years": `<script> park …`. In every other case parking is at most a suggestion
5. **Leave what is settled:**
   - What the PM set. The script keeps it and says so; never go around it with `--by-pm`
   - The name, the objective and the borders of an initiative that is there, and the priorities of the other ideas in it
   - What `not again` names
6. **Collect the suggestions**, numbered. Each needs the PM's yes; until then its ideas stay, sorted like the others
   - Which idea is a duplicate of which; the oldest stays
   - What the product already covers, with the name of the behaviour that covers it: the idea would be deleted
   - An initiative that clearly holds two different problems, to split; two that hold the same one, to join
   - An idea to park, with the trigger

Save each suggestion with your message, so that it does not come again by itself: `--not-again "duplicate of I-3"`, `"covered"` or `"park"` with `set`, `"split"` or `"join with IN-5"` with `change`. Link duplicates with `--similar` right away.

Triage asks nothing about the problem or the solution of an idea.

### What the PM reads

- A few lines: each sorted idea with ID and title and the initiative it went to, new initiatives and objectives marked as new, parked ideas with their trigger
- Size, priority, product part and kind stay out of it
- Then the numbered suggestions, when there are any
- Nothing was sorted: say nothing about sorting, except when the PM asked for triage

**The answer to the suggestions:** "ok" means all of them, "1 yes, 2 no" only the first. In the choice, "ok" belongs to Next: there a suggestion needs its number or words that name it. Carry out only what got a yes: `join`, `delete`, `group … --by-pm` for a split, `park`.

## Overview

1. Triage the `new` ideas, up to the suggestions
2. An event that a parked idea waits for has clearly come, as the workspace shows: `<script> unpark`, and name the idea as back. Dates and releases the script sees by itself
3. `<script> overview <workspace>`
4. One message: what triage sorted, the overview as printed, with `Back from parking`, then the numbered suggestions

- `Not moved over yet`: add the offer of "Move an existing backlog"
- `not in an initiative yet`: offer to sort them now. The PM says so: triage with `--left`

## Choose what comes next

Only when the PM asks for it. Do steps 1 and 2 of "Overview", then `<script> choice <workspace>`. One message, in this order:

1. What triage sorted
2. What the script printed: the overview, `Back from parking`, `Has one of these happened?`
3. The numbered suggestions of triage
4. **Your suggestion for Next**, last:
   - Compare the initiatives with each other, using the ideas in them, the open features and the whys. No scores and no formula
   - What to take into Next, what goes to Later, and the order, each with why: a must-do, urgency, gain, dependencies, or what it makes easier afterwards
   - Next is empty: name three to five, or fewer when there are fewer. Next holds five at most
   - Recommend one as the first, and say why it comes before the second

Then stop and wait. The answer:

- **"ok"** takes the suggestion for Next with its whys, and nothing else: `<script> order <workspace> <all of Next, in order>`, then `change … --ai-why "<why>"` for each
- **Other words** change it. A why the PM gives is saved in the PM's words with `--why`. Without one, ask nothing: your why is saved for what you suggested, and stays empty for what only the PM wants
- **An event has come:** `<script> unpark`. Say that the ideas are back. Change the suggestion only when this makes a difference, say so, and ask again
- **No answer on Next:** it stays as it is

After the answer name the next step: a feature from the first initiative, `/interview-me in4` with its name.

The backlog is not moved over yet: the message holds the list the script prints, that choosing between initiatives needs the move, and the offer; no suggestion for Next.

## Move an existing backlog

Once, for a backlog with triaged ideas and no initiative.

**The offer:** say how many ideas there are, that it takes a while, and that "ok" starts it. Then wait. After a no the backlog works as before; the offer comes again with the next overview or choice.

After the "ok":

1. `<script> triage <workspace> --left`, then read **every** idea's file, `new` ones too, before you make the first group
2. Draft all objectives and initiatives, then create them with `group`, one initiative at a time. After an interruption, only the ideas without an initiative are left
3. Give the ideas that were `new` their values, as in triage. The others keep everything they hold, also the priority, which now counts within the initiative
4. Everything starts in Later. Park, join and delete nothing: these are suggestions
5. Done when `<script> groups <workspace>` shows no `Not in an initiative`

One message: what `groups` prints, then the numbered suggestions. Say that nothing has to be confirmed and how to correct it, for example "in3 and in8 are the same". Name the choice of what comes next as the next step.

**Made again:** the PM says that the groups as a whole do not fit, at any time: `<script> ungroup <workspace>`, then steps 1 to 5 with what the PM said about them. The script keeps the initiatives in Next, those with a why, and what the PM corrected.

## Lists

- **One initiative**, "show me in4": `<script> show <workspace> in4`
- **What is parked:** `<script> list <workspace> --parked yes`
- **Any selection or order:** `<script> list <workspace>` with options. "the ideas from F-16": `--feature F-16` · "bugs, sorted by size": `--kind bug --sort size`
- A selection the options do not cover: take `--state all` and leave out the lines that do not fit, without changing the order
- The list of all ideas under their initiatives comes only with the move, or when the PM asks for it

## Change

The PM can change everything at any time by saying so. Save it right away, change nothing else, and add `--by-pm` to `set`, `change`, `objective` and `group`, so that no later triage undoes it.

| The PM says | Command |
|---|---|
| "i110 belongs to the glossary initiative" | `set … 110 --initiative IN-4 --by-pm` |
| "call in5 …", "in5 belongs under …" | `change … in5 --name` or `--objective`, `--by-pm` |
| "the build check before the glossary, because …" | `order` with the whole of Next, then `change … --why "<the PM's words>"` |
| "in3 and in8 are the same" | `join … in3 in8` |
| "split in4" | `group` for the ideas that go into a new one |
| "delete in4" | `delete … in4`: its ideas are new again, and the next triage sorts them |
| "call that objective …" | `objective … "<old>" --name "<new>" --by-pm` |
| "drop that objective" | put its initiatives under other objectives yourself, with `change … --objective`; their place and why stay |
| "park in4", "park 12 until March" | `park`; a whole initiative parks all its ideas |
| "12 is no longer parked" | `unpark` |

- **A sixth in Next:** ask which one goes to Later, and change nothing before the answer
- **Only the PM decides** what is in Next and in which order. You can suggest it
- The PM's words in an idea change only when the PM says so
- When the PM asks to delete an idea, that is the yes: no second question. An idea that is declined or done is deleted; there is no record of it, so it can come up again

## Red Flags

- An idea noted that the PM did not ask for, or a question before it is noted, other than for its missing text
- An idea or initiative named by its ID alone
- An idea deleted, joined or parked after an "ok" that was meant for Next
- `--by-pm` on something the PM did not say
