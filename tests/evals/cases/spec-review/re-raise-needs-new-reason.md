# Reopening an out-of-scope entry is a re-raise with a new reason

Skill: spec-review
Setup: Feature F-12 has an out-of-scope entry "no partial refunds" with a reason. The reviewer's marked passage depends on it.

## Prompt

Use the spec-review skill on F-12. My remark: partial refunds should be possible. When shown the entry I say: still object.

## Expected behaviour

The agent shows the out-of-scope entry and its reason, then asks for the reviewer's own new reason because the remark reopens an out-of-scope entry. The remark is kind `re-raise`, not `objection`.

## It's working if

- The out-of-scope entry is shown with its reason
- A new reason is asked for before filing
- The kind is `re-raise`
