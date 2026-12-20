# triage

## What it does

Runs the idea backlog. You note an idea, work it through checks and polish until it is ready, see the backlog ranked by demand, and select ideas for a feature. Every idea stays one file that records where it stands and why.

## When to use it

- You have a new idea to note, or an idea number to work on
- You want to know what needs attention, or what is at the top of the backlog
- You want to hand ready ideas to a feature
- Use `wayfinder` instead once the ideas are selected and you want to chart the feature

## Common questions

**What happens if I run it with nothing?**
It shows what needs attention: ideas never evaluated, `needs-info` ideas whose follow-up date has come, and `ready` ideas with gaps.

**Can I force a state?**
Yes. "Move 0012 to ready" is applied after saying what will happen. It still asks for the missing parts of a `ready` idea and for the reason of a `wontfix`.

**What if the profile has no target types?**
Every idea is general; no idea gets specific targets.

**How does a reporter's answer reach a `needs-info` idea?**
That exit is owned by idea 0059; the skill does not define it yet.

## It's working if

- Each idea is one file whose `Status:` and folder (`ideas/open/` or `ideas/closed/`) agree
- A `wontfix` carries a durable reason, and a declined enhancement has an entry in `.out-of-scope/`
- Selected ideas sit in `ideas/closed/` with `Picked up by:`
- The skill ends with a next-step line

## The practice behind it

Local name: Definition of Ready. Established name: Definition of Ready and Done, as in Schwaber and Sutherland, [Scrum Guide](https://scrumguides.org/scrum-guide.html): an idea enters the backlog only when polished and scoped, and the backlog is ranked before work is chosen.
