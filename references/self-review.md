# Self-review

Applies after a module session (on the module file) and at the start of `spec-ai-review` (on the full spec). Translated from superpowers `writing-plans` Self-Review: the spec is checked against the module files and the broad-step result.

Check, then fix what you find in the module file (never in the spec; the spec is generated again):

1. **Coverage:** every decision of the module files, and the direction of the broad-step result, is in the spec, and nothing in it stands on the out-of-scope list; list the gaps. On a single module file: every question of the session ended as a decision or an open question.
2. **Behaviour scan:** every behaviour says exactly one thing; no behaviour that decides nothing; no implementation detail.
3. **Consistency:** glossary terms are used the same way throughout; nothing contradicts the rules or the unchanged docs tree.
4. **Review Focus:** for each input class or failure mode the behaviours imply, the behavioural edge case is stated. Put the five uncovered ones most likely to bite a user under "Review Focus"; an empty list means "checked, none found".
5. **Proportion:** the spec has not grown into a description of the implementation.
6. **Testability:** every acceptance criterion can be tested.
