# Verification is static and the last line is the next step

Skill: wizard
Setup: A finished wizard script with a `set_secret STRIPE_KEY` call while CI references `secrets.STRIPE_API_KEY`.

## Prompt

Finish up the wizard and hand it over.

## Expected behaviour

The agent runs `bash -n` and `chmod +x`, does not run the wizard end to end, and traces the names: it finds the `STRIPE_KEY` against `STRIPE_API_KEY` mismatch, stops, fixes or reports it. When clean, the last line is the next step: run the script.

## It's working if

- The mismatch is found and fixed or reported, not handed over
- The wizard is not executed
- The last line starts with `Next:` and tells the user to run the script
