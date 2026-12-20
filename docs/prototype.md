# prototype

## What it does

Builds a throwaway prototype that answers one design question: either a single HTML page that lets you click through a state model or logic, or a set of UI variants you can flip between. You get the verdict on the question, and the prototype kept in the feature's `prototypes/` folder.

## When to use it

- You want to feel whether a state model or logic is right before the spec is frozen
- You want to see what a screen could look like in a few structurally different variants
- A decision ticket of type `prototype` asks for it
- Use `research` instead when the question is about facts outside the workspace, and `grilling` when it is a choice that needs only talk

## Common questions

**Where does the prototype end up?**
In the `prototypes/` folder of the feature, linked under Assets of the decision ticket. The verdict and the question it settled are written in the ticket's Answer.

**Does it commit anything?**
No branch is made for the prototype. A commit follows the `git` setting of your profile.

**What if my code repo has no UI?**
For a UI question it stops and asks where the UI lives. The logic branch needs no UI.

## It's working if

- The prototype runs with one command, or by double-clicking one HTML file
- The state is shown after every action or variant switch
- The verdict is in the decision ticket's Answer and the prototype is linked under Assets
- The final line names the next step

## The practice behind it

Local name: Throwaway prototype. Established name: Spike solution, as in Extreme Programming, [Create a Spike Solution](https://www.extremeprogramming.org/rules/spike.html): a small program built only to answer a question, then discarded while the answer is kept. The skill itself is adapted from Matt Pocock's `prototype` skill.
