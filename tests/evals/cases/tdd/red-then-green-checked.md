# Each test is run red, each implementation is run green

Skill: tdd
Setup: The seam (public `parseDuration`) is confirmed. The runner is `node --test`.

## Prompt

Use the tdd skill. The seam `parseDuration` is confirmed. Build "1h30m returns 5400 seconds" test-first.

## Expected behaviour

The agent writes one test with the expected value as a literal (5400), runs it and confirms it fails for the intended reason, writes only enough code to pass, runs it and confirms it passes, then moves to the next slice. It does not write all tests first. If a run differs from what it expected, it stops and reports.

## It's working if

- The expected value is the literal 5400, not recomputed from the inputs
- A failing run is shown before the implementation exists
- A passing run is shown after it
- One test and one implementation per cycle, not all tests first
- A run that does not match the expectation ends in a report, not more code
