# wizard

## What it does

Writes an interactive bash script that walks a person through steps only they can do: opening each URL, saying what to click and copy, capturing the values, writing them to `.env` or GitHub secrets, and counting the stages left. You get a checked script and the command to run it.

## When to use it

- Provisioning infrastructure, setting up credentials or CI secrets, or walking an unfamiliar third-party dashboard
- A one-off migration or cutover with steps a human must take
- Do not use it for steps the agent can do itself; the agent does those directly

## Common questions

**Where is the script saved?**
In `scripts/` of the workspace root, or of the code repo when the procedure belongs to it; otherwise a scratch folder. It is deleted after the job unless you want a repeatable setup path, and a commit follows the `git` setting of your profile.

**Why does it not read my `.env`?**
The secrets guard blocks it. The wizard takes variable names from `.env.example` and the CI config and asks you for the rest.

**Does it run the script for you?**
No. It opens browsers and waits for you, so it only checks the syntax and traces the values, then tells you how to run it.

## It's working if

- `bash -n` passes and the script is executable
- Every captured value lands where the stage list said, and every secret name matches a CI reference
- The final line names the next step

## The practice behind it

Local name: Walk-through script. Established name: Do-nothing scripting, as in Dan Slimmon, [Do-nothing scripting: the key to gradual automation](https://blog.danslimmon.com/2019/07/15/do-nothing-scripting-the-key-to-gradual-automation/): a script that prints each manual step and waits, so the procedure is written down and can be automated step by step later. The skill itself is adapted from Matt Pocock's `wizard` skill.
