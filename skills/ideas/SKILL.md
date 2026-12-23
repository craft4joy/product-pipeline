---
name: ideas
description: "The PM's idea backlog: notes an idea in one sentence, sorts new ideas in a triage, lists them in any selection and order, changes and deletes them. Use in any step when the PM says \"note this as an idea\", has something for later, or wants to see, sort, change or delete ideas."
argument-hint: "[an idea in one sentence | triage 12 14 | show, sorted by size | delete 12]"
---

# Ideas

## Overview

Ideas are noted in seconds and sorted later. This skill never works out an idea: the broad step of a feature does that, and it begins with the problem.

## Rules

- Follow [the idea backlog](../../references/idea-backlog.md) for the file, the IDs and the script, and [refer-by-name](../../references/refer-by-name.md) for everything the PM reads
- Use the product glossary's terms, and respect the docs tree and the rules of the capabilities you're touching (see [the domain rules](../../references/domain.md)). To note an idea or show an overview you need none of them; do not challenge the PM's terms here
- In this skill a bare number is the ID of an idea: `ideas triage 12 14`
- Work on the backlog writes no progress line, also in the middle of a feature, and it needs no setup

What the PM wants decides the section. No words at all: show the overview.

## Note

As "Note an idea" in the idea backlog says.

## Triage

For the ideas the PM names, or for all `new` ones. An idea that is `triaged` can go through it again, with its present values as the suggestion.

Triage only sorts: it asks no question about the problem or the solution of an idea.

1. Read the ideas to sort, the docs tree, and the other ideas from `node <plugin>/scripts/ideas.ts list <workspace> --state all`. Compare each idea with all other ideas, by meaning and not by wording; open the file of one that could be a duplicate or similar
2. Show one table for all of them: ID and title, size, priority, product part, kind, and what happens to the idea
   - Product part: one the backlog already uses, or the name of a capability of the docs tree; a new one only when none fits
   - A duplicate: joined into which idea. The oldest stays
   - Similar ones: linked to which ideas
   - It is already in the product: with the name of the behaviour that covers it. Suggest that the idea is deleted
3. Write nothing before the PM's answer. Stop and wait
4. The answer counts only for the ideas it names. "ok" confirms the whole table, "rest ok" all the others. An idea the PM says nothing about stays as it is, and nothing of it is joined, linked or deleted
5. Carry out only what was confirmed: `set … --state triaged` with the values and links, then `join`, then `delete`. A new product part the PM named is taken as it is
6. Say in a few lines what changed, and which ideas are still `new`

## Show

Always from `node <plugin>/scripts/ideas.ts list <workspace>`, with the PM's selection and order as options:

- "the ideas from F-16": `--feature F-16` · "bugs with priority 1": `--kind bug --priority 1` · "sorted by size": `--sort size`
- Pass on its lines as they are, in their order. Never save an overview in a file
- A selection the options do not cover, such as a topic: take `--state all` and leave out the lines that do not fit, without changing the order
- An empty backlog, or no match, is one line

## Change or delete

- The PM can change an idea at any time by saying so: title, header lines and links with `set`, the text in its file. The PM's words change only when the PM says so
- When the PM asks to delete an idea, that is the yes: no second question
- An idea that is declined or done is deleted. There is no record of it, so it can come up again

## Red Flags

- An idea noted that the PM did not ask for
- A question to the PM before an idea is noted, other than for its missing text
- A file changed before the PM answered the table
- An overview put in order by hand
- An idea named by its ID alone
