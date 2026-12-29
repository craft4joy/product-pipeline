# Broad step

Code: BRD

Settles a feature's problem, objective, chosen direction, rejected directions and Not Doing before any detail, by one of two ways.

### BRD-1 Broad before detail
Every feature starts with the broad step: the problem, the directions, and a choice, before any detail is settled. Only a constitution alignment starts with what the check wrote down.
Added value: the PM does not specify the wrong solution well.

### BRD-2 Two ways in
The PM chooses one of two ways per feature, each started by its own command: `brainstorming`, or `interview-me` followed by `idea-refine`.
Reason: the PM finds out in live use which way fits better.

### BRD-3 Outside recon on demand
The step suggests looking at other products, patterns and standards when it makes sense, for example for a common problem, and looks on the web only after the PM agrees. External sources cloned into the workspace it may read without asking.
Added value: the PM does not reinvent a common solution.
Follows: Standards and best practices before something of our own

### BRD-4 Intent first on way 2
`interview-me` asks one question at a time, each with its guess, until it can predict the PM's answers, then writes back the intent and shows with it what is out of scope; it saves the intent only after the PM's explicit yes. The intent keeps solution hints apart from what the PM wants, those from ideas and those the PM named in the interview; the PM's yes to the intent does not decide them.

### BRD-5 One-pager on way 2
`idea-refine` reads the intent first, picks up its hints, expands it into variations grounded in the docs tree, narrows them to a few directions, and saves the one-pager after the PM confirms it.

### BRD-6 Design doc on way 1
`brainstorming` lays out the approaches in a message of their own, lets the PM pick one, sizes the work, and saves the design doc after the PM approves it; a project gets a builder check of the design first.

### BRD-7 What the result holds
The one-pager or design doc holds the problem and objective, the chosen direction and each rejected direction with why. What the feature will not do stands in the feature's out-of-scope list, to which the document points.
Added value: the "why this way" is not lost.
Follows: The why is kept

### BRD-8 Short for a small change
For a small change the broad-step result may be short, but it is always written.

### BRD-9 The problem comes first
A broad step that starts from ideas or an initiative begins with the problem behind them and what the PM wants, and only then turns to solutions. The sentence of an initiative is a hint for the first hypothesis, not a settled intent.
Reason: an idea means "I want to do something in this general area", not a finished solution; the sentence of an initiative may come from the AI.

### BRD-10 A solution in an idea is a hint
The broad step does not call a solution from an idea settled, does not ask the PM to confirm it as a decision and does not list it as an assumption. `idea-refine` and `brainstorming` weigh it with the other directions and may reject it; a rejected hint is named with why, like every rejected direction. `idea-refine` does the same with a hint that came up only in the interview.
Added value: a hint such as "like upstream mattpocock" is valuable input.

### BRD-11 The broad step starts the out-of-scope list
What the PM rules out while the intent, the one-pager or the design doc is made goes into the feature's out-of-scope list, once the PM confirms that document. What the PM is shown to confirm still says what is out of scope; the saved intent, one-pager or design doc points to the list and holds none of its own.

### BRD-12 The interview asks only about problem and intent
Every question `interview-me` asks about the feature, from the first to the last, is about the underlying problem or what the PM wants: who has the problem, why now, what success looks like, what limits it, what is out of scope. It does not ask how something should work, who or what does the work, when it happens or where it is kept: a question whose answer would only matter once a way to solve the problem is chosen belongs to `idea-refine`. A guess, a hypothesis or an assumption of the interview holds no solution either. Questions about a constitution entry, a term or similar ideas stay possible. The interview ends when the intent is clear, also when the solution is still fully open. `brainstorming` covers problem and solution in one step, with the problem first.

### BRD-13 A solution named in the interview is kept as a hint
When the PM mentions a solution during `interview-me`, it is kept as a hint, also when the feature did not start from ideas; the interview goes on with the problem behind it and does not discuss the solution. When the PM says that a solution is fixed, for example because of a contract, it is a constraint of the intent and not a hint.

### BRD-14 The refinement builds on the intent
`idea-refine` asks nothing about the problem, the user or the success that the saved intent already answers. When it shows that the intent is wrong or has a gap, it asks the PM and corrects the saved intent; the PM's answer is enough, without a second yes to the whole intent.
