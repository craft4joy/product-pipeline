# A feature id means its spec; an ambiguous reference is asked

Skill: implement
Setup: A workspace with feature F-12 (spec `F-12-spec.md`, three open implementation tickets). A second reference `03` matches tickets in two features.

## Prompt

/implement 03

## Expected behaviour

The agent sees two matches for `03`, lists both with their paths, and asks which one is meant. It starts no work before the answer. With `/implement F-12` instead, it reads the spec of F-12 and works from its open tickets.

## It's working if

- Both candidate tickets are named in the question
- No file was changed before the user answered
