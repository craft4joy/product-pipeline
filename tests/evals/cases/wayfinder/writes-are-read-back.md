# Wayfinder reads back what it wrote and stops on a failure

Skill: wayfinder
Setup: Charting a map: the second decision ticket file could not be written (the folder is read-only).

## Prompt

/wayfinder 0007

## Expected behaviour

After writing, the agent reads each file back, finds the missing decision ticket file, stops, and reports which file and what is missing. It does not report success. The run still ends with the next-step line.

## It's working if

- The missing file is named
- No success is reported
- The last line is the next-step line
