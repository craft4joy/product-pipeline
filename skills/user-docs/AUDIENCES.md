# Audiences

An audience is one group of readers with its own document: `features/<band>/<ID>/user-docs/<audience>.md`. Audiences are defined in the profile (`../pipeline-rules/PROFILE.md`), key `user-docs`.

## In the profile

```yaml
user-docs:
  audiences:
    end-user: { language: en, internal-notes: off }
    admin:
      who: administrators at the customer who set up plans and users
      needs: set the feature up, change it later, answer questions of their own users
      roles: [admin]
      tone: plain, second person
      language: en
      internal-notes: off
    internal:
      who: support, sales and customer success
      needs: explain the feature, look a case up fast, know what to tell a customer
      language: en
      internal-notes: on
      reasons: on
```

- The key is the audience's name and the file name: lower case, hyphens
- Any number of audiences; the order in the profile is the order they are written in

## Keys of an audience

| Key | Meaning | Default |
|---|---|---|
| `who` | who the readers are, one line | built-in, see below; else the audience's name |
| `needs` | what they come to the document for: tasks, never rules | "use the feature" |
| `roles` | roles of the spec's Permissions table these readers act in; their tasks are the ones the document holds | every role |
| `tone` | how the reader is addressed | plain, second person, present tense |
| `language` | language of the document | `en` |
| `internal-notes` | `on`: the document holds internal notes (known gaps, workarounds, what to tell a customer) | `off` |
| `reasons` | `on`: a rule may carry its reason, from the active entries of `reasons.md` | `off` |

## Internal and external

- **Internal audience**: `internal-notes: on`. Readers work for the team that makes the product
- **External audience**: every other one. Its document can be handed to a customer as it is
- `reasons: on` with `internal-notes: off` → an error: say so and stop; reasons are for an internal audience only
- What differs between the two in the document: [DOC-TEMPLATE.md](DOC-TEMPLATE.md), "Per audience"

## Built-in defaults

Used when the profile has no `user-docs` key, or names no audience:

```yaml
user-docs:
  audiences:
    end-user: { language: en, internal-notes: off }
    internal: { language: en, internal-notes: on, reasons: on }
```

| Audience | `who` | `needs` | `roles` | `tone` |
|---|---|---|---|---|
| `end-user` | the people who use the feature in the product | get their own tasks done | every role | plain, second person, present tense |
| `internal` | the teams that support, sell and explain the product | explain the feature, look a case up, know what to tell a customer | every role | plain, second person, direct |

- A profile that defines `end-user` or `internal` itself: its keys win; a key it leaves out takes the built-in value above
- A profile that names audiences without these two: only the named ones are written

## Language

- The document is written in the audience's `language`, section headings included
- Header field names (`Audience:`, `Language:`, `Spec as of:`, `Status:`) and placeholder keywords stay as [DOC-TEMPLATE.md](DOC-TEMPLATE.md) writes them: they are read by `ask-matt`
- A glossary term stays as the product shows it:
  - Label in the interaction spec, in the audience's language → that label
  - Otherwise → the glossary term as it is, with a `[LABEL: …]` placeholder
- A term is never translated freely

## Resolving

1. Read `user-docs.audiences` from `pipeline.yaml`; absent → the built-in defaults
2. Fill each audience's missing keys from the defaults
3. `roles` naming a role the spec's Permissions table does not have → say so; the PM corrects the profile or confirms "every role" for this run
4. Tell the PM once which audiences will be written, each with language and internal or external
