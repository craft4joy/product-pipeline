# What checking costs

`checks/costs.md` in the workspace says for all features what each run of a check cost and what it brought, so that the PM can decide later whether a step is worth it.

`node <plugin>/scripts/check-costs.ts start <workspace> "<step>" [--feature <ID>]` before the step's first agent or file, and after its last:

`node <plugin>/scripts/check-costs.ts end <workspace> "<step>" [--feature <ID>] [--spec <version>] [--capability "<name>"] --changed <n> --questions <n>`

- **Steps,** in these words: `spec generation`, `AI review`, `check of a build`, `check in the build`, `missing tests`, `existing tests checked again`
- **`--changed`:** how many findings or gaps changed a module file, the spec, a test or the code
- **`--questions`:** how many questions go to the PM
- It prints `not logged:`: go on as if nothing had happened
- No message names the file. When the PM asks what something cost, answer from the file, over all features; there is none yet: say that nothing was logged so far. `not measured` stays that; never estimate
