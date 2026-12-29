# Self-review

Applies after a module session (on the module file) and at the start of `spec-ai-review` (on the full spec). Translated from superpowers `writing-plans` Self-Review: the spec is checked against the module files and the broad-step result.

Check, then fix what you find in the module file (never in the spec; the spec is generated again):

1. **Coverage:** every decision of the module files, and the direction of the broad-step result, unless its spec template leaves it out, is in the spec, and nothing in it stands on the out-of-scope list; list the gaps. A decision that changes no behaviour stays in its module file and is no gap. On a single module file: every question of the session ended as a decision or an open question.
2. **Behaviour scan:** every behaviour says exactly one thing; no behaviour that decides nothing; no implementation detail.
3. **Consistency:** glossary terms are used the same way throughout; nothing contradicts the constitution or the unchanged docs tree.
4. **Review Focus:** for each input class or failure mode the behaviours imply, the behavioural edge case is stated. Put the five uncovered ones most likely to bite a user under "Review Focus"; an empty list means "checked, none found".
5. **Proportion:** the spec has not grown into a description of the implementation.
6. **Testability:** every acceptance criterion can be tested.
7. **Template:** with a spec template, the spec has its sections, their order and its language, and each section whose condition applies to this feature, as "With a spec template" in `spec-generate` says. One that was confirmed or merged only after the spec was generated does not count for it. On a single module file: what the template asks for this module, and in the last one for the whole feature, is a decision or an open question.
