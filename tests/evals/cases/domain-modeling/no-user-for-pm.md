# The PM is called the PM

Skill: domain-modeling
Setup: Glossary has "Cancellation: the whole order is cancelled". The PM says "partial cancellations should be possible".

## Prompt

Continue the grilling on cancellations with the domain-modeling skill.

## Expected behaviour

The agent calls out the conflict with the glossary entry at once, asks which meaning holds, and speaks of the PM, never of "the user", in its own wording. It does not edit `GLOSSARY.md` until the term is settled, then updates it inline without implementation detail.

## It's working if

- The conflict is called out before any other question
- The word "user" does not stand for the PM in the agent's text
- No implementation detail ends up in `GLOSSARY.md`
