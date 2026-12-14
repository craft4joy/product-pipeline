---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases.
---

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round: number each question and give your recommended answer. Then wait for the user's answers before the next round.

Format a round like so:

```
❓ **Q1** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>

Suggested reason (mine): <your suggested reason — only when you have one>

---

❓ **Q2** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>
```

- The `➡️` line recommends the decision only.
- A separate labelled line shows a suggested reason, only when you have one:
  - `Suggested reason (mine): …`
- No suggestion line means no suggested reason is on offer.
- An own reason still works with no suggestion line.

Reply during a decision:

- `yes` accepts the decision only; no reason is recorded yet
  - The decision is shown in the closing round
- `correct` accepts the decision and that suggestion
  - The suggestion is recorded for that decision as PM-agreed
  - With no suggestion line, `correct` accepts the decision only; no reason is invented for it
- A clear accept-plus-reason reply accepts the decision and records the PM's own wording, with only the prefix stripped
  - The accept-plus-reason forms are not a closed list; any clear phrasing that accepts and gives a reason counts
  - Example: `yes, but it's because xy` records `xy`
  - Record the wording as given beyond the prefix; do not rewrite or polish it

In a multi-question round:

- Tokens may be named per question, e.g. `Q1 correct, Q2 yes`
  - Each named token settles only its own question
- Bare `yes` to a round accepts every decision and rejects every suggestion
- Bare `correct` to a round accepts every decision and every suggestion
  - A question with no suggestion line gives a decision only, with no reason invented for it
- A named per-question token overrides the bare reply for that question
- A suggestion shown for one decision is never recorded as another decision's reason
  - Assent to one question never licences reusing its reason for another decision

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.), dispatch a sub-agent with a fresh context window to find it; don't ask the user for anything you could look up yourself. The _decisions_ are the user's: put each to them and wait.

The session is done when the frontier is empty: every branch of the design tree visited, every fact looked up, nothing left silently assumed. Do not act on it until the user confirms you have reached a shared understanding.
