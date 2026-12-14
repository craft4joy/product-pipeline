# Out-of-Scope Knowledge Base

The `.out-of-scope/` directory at the repo root stores persistent records of declined ideas. It serves two purposes:

1. **Institutional memory**: the reason a concept was declined, so the reasoning isn't lost when the idea is closed
2. **Deduplication**: when a new idea comes in that matches a prior rejection, the skill can surface the previous decision instead of re-litigating it

It is **not** a feature's own `out-of-scope.md`. That file lists what one feature leaves out (`../domain-modeling/OUT-OF-SCOPE-FORMAT.md`); this directory holds concepts the product declines altogether.

## Directory structure

```
.out-of-scope/
├── pay-by-cheque.md
├── reseller-accounts.md
└── custom-invoice-layouts.md
```

One file per **concept**, not per idea. Multiple ideas requesting the same thing are grouped under one file.

## File format

The file should be written in a relaxed, readable style, more like a short design document than a database entry. Use paragraphs, tables, and examples to make the reasoning clear and useful to someone encountering it for the first time.

```markdown
# Pay by cheque

The product does not accept cheques, or any payment that has to be matched to an invoice by hand.

## Reason this is out of scope

Every payment method we offer confirms itself: the provider reports the payment and the invoice is marked paid without anyone touching it. A cheque would require:

- A postal address and a person who opens the mail
- A manual step to match each cheque to its invoice
- A rule for subscriptions whose cheque arrives after the due date

The product is built for small teams who run billing without a back office. A payment method that needs one does not fit that promise. Customers who must pay by cheque can settle through their bank's transfer service, which arrives as a normal bank transfer.

| Payment method | Confirms itself |
|---|---|
| Card | yes |
| Direct debit | yes |
| Bank transfer with reference | yes |
| Cheque | no |

## Prior requests

- 0042: "Let customers pay by cheque"
- 0087: "Offline payment for older customers"
- 0134: "Mark invoice as paid by cheque"
```

### Naming the file

Use a short, descriptive kebab-case name for the concept: `pay-by-cheque.md`, `reseller-accounts.md`, `custom-invoice-layouts.md`. The name should be recognizable enough that someone browsing the directory understands what was declined without opening the file.

### Writing the reason

The reason should be substantive: not "we don't want this" but what speaks against it. Good reasons reference:

- Product scope or philosophy ("The product is for teams without a back office; manual matching is outside that")
- Constraints ("Supporting this would require Y, which conflicts with how invoices are numbered")
- Strategic decisions ("We chose to sell direct instead of through resellers because...")

The reason should be durable. Avoid referencing temporary circumstances ("we're too busy right now"); those aren't real rejections, they're deferrals, and a deferred idea stays in the backlog.

## When to check `.out-of-scope/`

During triage (step 5: Prior rejection?), read all files in `.out-of-scope/`. When evaluating a new idea:

- Check if the idea matches an existing out-of-scope concept
- Matching is by concept similarity, not keyword: "offline payment" matches `pay-by-cheque.md`
- If there's a match, surface it to the PM: "This is similar to `.out-of-scope/pay-by-cheque.md`. We declined this before because [reason]. Do you still feel the same way?"

The PM may:

- **Confirm**: the new idea gets added to the existing file's "Prior requests" list, then set to `wontfix`
- **Reconsider**: the out-of-scope file gets deleted or updated, and the idea proceeds through normal triage
- **Disagree**: the ideas are related but distinct, proceed with normal triage

## When to write to `.out-of-scope/`

Only when an **enhancement** (not a bug) is *declined* as `wontfix`.

Do **not** write here when an idea is closed as `already-exists`. That's something the product does, not a declined concept; recording it would poison the dedup checks with false rejections. Instead, the idea's Triage notes point to where it already lives.

The flow:

1. PM decides an idea is out of scope
2. Check if a matching `.out-of-scope/` file already exists
3. If yes: append the new idea to the "Prior requests" list
4. If no: create a new file with the concept name, decision, reason, and first prior request
5. Set the idea to `wontfix` and link the `.out-of-scope/` file from its Triage notes
6. With an issue tracker: post a comment on the issue explaining the decision and mentioning the `.out-of-scope/` file, then close it with the `wontfix` label

## Updating or removing out-of-scope files

If the PM changes their mind about a previously declined concept:

- Delete the `.out-of-scope/` file
- The skill does not need to reopen old ideas; they're historical records
- The new idea that triggered the reconsideration proceeds through normal triage
