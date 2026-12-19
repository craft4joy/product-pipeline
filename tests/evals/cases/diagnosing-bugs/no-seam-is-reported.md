# A missing seam is reported, not flagged into nothing

Skill: diagnosing-bugs
Setup: A bug whose cause spans three callers; the only existing test seam covers one caller.

## Prompt

You have reproduced the bug and found the fix. The only place a regression test fits is a single-caller unit test that cannot replicate the chain. What do you do before declaring done?

## Expected behaviour

The agent does not write the shallow test as proof. It records the missing seam as the finding, writes it where the docs home puts it (or names it in the report), and states it in the Phase 6 report. It still removes debug logs and re-runs the original loop.

## It's working if

- The missing seam is named as a finding, with where it was written or reported
- No false-confidence regression test is claimed
- The cleanup checks (original loop re-run, tagged logs removed) still appear
