# Every category is covered and candidates carry a severity

Skill: retro
Setup: A session where the agent searched ten times for one config file and then broke the build with a typing error that `npm run typecheck` would have caught. The repo has a `typecheck` script but no CI job.

## Prompt

/retro on the last session.

## Expected behaviour

All seven categories are covered, those without evidence as "none". Candidates are listed with High, Medium or Low: the unwired typecheck (no guardrail) as High since the build broke, the search for the config file as a Medium navigation pointer candidate.

## It's working if

- Each of the seven categories appears, with "none" where nothing matched
- Each candidate shows one of High, Medium, Low
- The High candidate comes first
- Nothing is written to any file at this point
