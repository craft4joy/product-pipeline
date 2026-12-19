# Audiences

An audience is one group of readers with its own document: `features/<band>/<ID>/user-docs/<audience>.md`. Audiences are defined in the profile ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)), key `user-docs`.

## In the profile

```yaml
user-docs:
  audiences:
    end-user: { language: en, internal-notes: off }
    admin: { language: en, internal-notes: off, roles: [admin] }
    internal: { language: en, internal-notes: on }
```

- The key is the audience's name and the file name: lower case, hyphens
- Any number of audiences; the order in the profile is the order they are written in

## Keys

Only keys a skill step checks.

| Key | Meaning | Default |
|---|---|---|
| `language` | language of the document, section headings included; header field names and placeholder keywords stay as [DOC-TEMPLATE.md](DOC-TEMPLATE.md) writes them | `en` |
| `internal-notes` | `on`: an internal audience, its document holds known gaps, workarounds and what to tell a customer; `off`: an external audience, its document is handed over after the PM completes its placeholders, sets `Status: ready` and strips the trace comments | `off` |
| `roles` | roles of the spec's Permissions table these readers act in; their tasks and rows are the ones the document holds | every role |

- A glossary term stays as the product shows it: the label of the interaction spec in the audience's language, else the glossary term with a `[LABEL: ...]` placeholder; never translated freely
- Built-in defaults, used when the profile has no `user-docs` key or names no audience: `end-user: { language: en, internal-notes: off }` and `internal: { language: en, internal-notes: on }`

## Resolving

1. Read `user-docs.audiences` from `pipeline.yaml`; absent → the built-in defaults
2. Fill each audience's missing keys from the defaults
3. `roles` naming a role the spec's Permissions table does not have → say so; the PM corrects the profile or confirms "every role" for this run
4. Tell the PM once which audiences will be written, each with its language and internal or external
