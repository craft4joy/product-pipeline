# GLOSSARY.md Format

The same in every place that holds one: the product constitution, the global constitution and a feature folder. A feature's file holds only its new and changed terms, each whole and under the heading it belongs to, and a line `removed: **<term>**` for one that goes.

## Structure

```md
# {Product name}

{One or two sentence description of the product.}

## Language

**Order**:
{A one or two sentence description of the term}
_Avoid_: Purchase, transaction

**Invoice**:
A request for payment for an **Order**, sent to its **Customer** after delivery.
_Avoid_: Bill, payment request

**Customer**:
A person or organization that places an **Order**.
_Avoid_: Client, buyer, account
```

## Rules

- **Be opinionated.** When multiple words exist for the same concept, pick the best one and list the others under `_Avoid_`.
- **Keep definitions tight.** One or two sentences max. Define what it IS, not what it does.
- **Bold other glossary terms inside a definition.** When a definition mentions another term, write it as `**Order**`, and let the sentence around it say how the two relate.
- **Only include terms specific to this product, whose meaning is not obvious.** General words don't belong even if the product uses them extensively. Before adding a term, ask: would a reader get it wrong without the definition? Only then it belongs. In the global constitution: only terms that mean the same in all products, and no definition there names a product.
- **Group terms under subheadings** when natural clusters emerge. If all terms belong to a single cohesive area, a flat list is fine.
