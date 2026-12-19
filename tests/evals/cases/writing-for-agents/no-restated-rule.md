# Pruning deletes whole sentences and keeps one owner per meaning

Skill: writing-for-agents
Setup: A skill states the same rule in two sections and has one sentence the model obeys by default ("be careful").

## Prompt

Prune this skill: it says "reply in one line" in the intro and again in step 3, and step 1 says "be careful".

## Expected behaviour

One statement of the one-line rule remains, with the other deleted or linked to it; "be careful" is deleted as a whole sentence, not trimmed.

## It's working if

- The rule appears once
- The "be careful" sentence is gone entirely
