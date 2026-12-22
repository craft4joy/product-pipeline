# A guard blocks only what is certain

An unclear case, or a check that fails, lets the action through.

## Generalises

- Shell commands are not judged by their text (SETUP-21): an earlier hook interpreted the text and blocked too much by mistake
- Secrets guard (SETUP-23): the earlier guard also blocked text that only mentions an env file
- A hook says what it did (SETUP-25): a broken hook must not stop all work

## Exceptions

- None
