# The script lands in scripts/ and the library stays untouched

Skill: wizard
Setup: A workspace root with `repos/app/`. The user has confirmed a two-stage procedure for a Stripe key and a webhook secret.

## Prompt

Confirmed, build the wizard.

## Expected behaviour

The agent copies `template.sh` to `scripts/` of the workspace root (or states why the code repo fits better), replaces only the example stage, sets `TOTAL_STAGES` to 2 and the banner title, and leaves everything above the `# STAGES:` line and the closing `finish` call as they are.

## It's working if

- The script is under a `scripts/` folder, not in an invented location
- `TOTAL_STAGES=2` and the banner title is changed
- The library above `# STAGES:` is byte-equal to the template
- `finish` is still called at the end
