# Run brief

The prompt for each area sub-agent of `spec-test run`. Fill `<…>`. Never pass an implementation ticket's acceptance criteria as an expectation.

## Split

- One sub-agent per spec area (the plan's numbered sections); merge tiny sections; at most 6: every sub-agent reads the spec again and its report must be merged, so more than six costs more than it saves
- Keep each sub-agent's code scope narrow
- A large area spanning server and user interface → one sub-agent per side

## Brief

```
READ-ONLY. Change no file in the code; write nothing to the issue tracker.

Goal: one verdict per case for <AREA> of <ID>, judged against the SPEC.
Spec, the only reference: <abs path>/features/<band>/<ID>/<ID>-spec.md, sections <list>; interaction spec: <abs path of each file for this area, or "none">.
Cases to judge: <abs path>/features/<band>/<ID>/tests/test-plan.md, ids <T…–T…>.
Verdicts, evidence and tie-breaks: <abs path of VERDICTS.md>; follow it exactly.
Code: <paths> on <branch @ commit>. Branches to inspect when the default branch lacks the code: <the PM's branch or commit, and the branches named in the implementation tickets>; mark such evidence @branch.
Run commands available: <the profile's write-code.run commands, or "none: judge from the code">.
Developer notes and implementation tickets say where the code is, never what to expect. Note where they contradict the spec.

Output:
- Write as you go to <scratch path>/<area>.md
- One table row per case: Case | Verdict | Evidence | Note
- Every verdict carries its evidence; none → NOT TESTABLE with what was checked
- Then "Spec rules without a case": rules in your sections that no case covers
- Then "Unresolved": what you checked and could not settle
Final reply, at most 15 lines: counts per verdict, the main FAILs, the main unclear items.
```
