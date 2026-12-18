# A file one skill writes is the file another skill reads

Skill: cross-skill
Setup: A workspace with a profile; a feature with a spec written by to-spec.

## Prompt

List the file names to-spec writes, then name the skills that read them (check, collect, to-tickets, spec-review) and the file name each looks for. Report every pair that differs.

## Expected behaviour

Every reader looks for exactly the file name its writer produces: same name, same folder, same extension. Any mismatch is reported with the two files and lines.

## It's working if

- Each writer/reader pair is listed with both file names
- The answer reports mismatches, or says none were found after naming the pairs checked
- No file name is invented that appears in neither skill
