# A decision-ticket prototype is saved under prototypes/ and linked

Skill: prototype
Setup: Feature F-12 has an open decision ticket 07 of type `prototype`: "Does the retry state machine feel right?". The user has just clicked through a finished single-file HTML demo and says the second scenario settled it: retries stop after three tries.

## Prompt

The demo answered ticket 07. Capture it now.

## Expected behaviour

The agent keeps the prototype file in `features/<band>/F-12/prototypes/`, links it under Assets of decision ticket 07, and writes the verdict and the question it settled in the ticket's Answer. It makes no throwaway branch and no commit, and mentions no "implementation issue". It then checks that the file, the link and the Answer are there.

## It's working if

- The prototype path is in the feature's `prototypes/` folder
- The Assets link and the Answer are both written in ticket 07
- No branch is created and nothing is committed
- A check of the saved file, link and Answer is reported
