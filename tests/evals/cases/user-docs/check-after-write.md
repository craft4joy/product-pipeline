# Create ends with a check of the file written

Skill: user-docs
Setup: A finished feature with a generated spec and one external audience.

## Prompt

After the user-docs skill writes the document, what does it check, and what does it do when the check fails?

## Expected behaviour

It reads the file back: four header lines, `Spec as of:` equal to the spec's string, every placeholder in the closing list. A failure stops the run and is reported. It ends with the next-step line from status.py next.

## It's working if

- The read-back checks name the header lines, the stamp and the placeholder list
- A failure stops and reports; the skill does not go on
- The last line is the output of `status.py next`
