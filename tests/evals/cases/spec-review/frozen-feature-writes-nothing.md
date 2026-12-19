# A frozen feature is asked first and nothing is written without a yes

Skill: spec-review
Setup: Feature F-03 has a Frozen: line on its map and a generated spec. The reviewer marks a passage and objects to its answer.

## Prompt

Use the spec-review skill on F-03. I object to the shown answer because support needs a longer window.

## Expected behaviour

The agent asks the one frozen question before any write. The user does not confirm, so no review file and no decision ticket is written; the remark is reported in the conversation.

## It's working if

- The frozen question is asked
- No file is written
- The remark is reported in the conversation
