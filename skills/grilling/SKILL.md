---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or says "grill me", "grill this" or "stress-test this plan".
argument-hint: "[plan | decision | idea]"
---

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round: number each question and give your recommended answer. Then wait for the user's answers before the next round.

Format a round like so:

```
❓ **Q1** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>

Suggested reason (mine): <your suggested reason — only when you have one; otherwise a `Reason?` line>

---

❓ **Q2** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>
```

Word each question so "yes" accepts your recommended answer.

- The `➡️` line recommends the decision only.
- A labelled `Suggested reason (mine): …` line shows a suggested reason, only when you have one; no line means no suggestion is on offer.
- Where you have no suggestion, add a `Reason?` line asking for the user's reason, for example `Reason? (your own, or say yes to go without)`.
- The user's reply (`yes`, `correct`, an accept-plus-reason, per-question tokens in a round) is read by the reply grammar owned by [../domain-modeling/SKILL.md](../domain-modeling/SKILL.md), "Ask for the reason"; it is not restated here. Where no skill writes records (standalone), the replies settle the answers only.

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.), dispatch a sub-agent with a fresh context window to find it (what its prompt carries: [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md)); don't ask the user for anything you could look up yourself. Look the facts up before you write the round, then ask the decision in that same round; do not hold a decision back because a fact is still to be found. The _decisions_ are the user's: put each to them and wait.

The session is done when the frontier is empty: every branch of the design tree visited, every fact looked up, nothing left silently assumed. When the frontier is empty, say so, sum up the settled decisions and ask the user to confirm. Do not act on the plan, decision or idea until the user confirms you have reached a shared understanding.

## Next step

Close with this line, the same every time (the rule: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step"): "Next: the user confirms the shared understanding, then carry on with the plan; to record the decisions in a feature, run `/grill-with-docs <ID>`."
