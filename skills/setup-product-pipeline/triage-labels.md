# Triage Labels

The skills speak in terms of seven idea states and two categories. This file maps them to the actual label strings used in this repo's issue tracker.

| State in the pipeline | Label in our tracker | Meaning                                         |
| --------------------- | -------------------- | ----------------------------------------------- |
| `needs-triage`        | `needs-triage`       | The PM needs to evaluate this idea              |
| `needs-info`          | `needs-info`         | Waiting on the reporter for more information    |
| `ready`               | `ready`              | Polished and scoped; in the backlog             |
| `selected`            | `selected`           | Picked up by a feature                          |
| `wontfix`             | `wontfix`            | Declined, with a durable reason                 |
| `already-exists`      | `already-exists`     | The product already does it                     |
| `merged`              | `merged`             | Duplicate of another idea; counts as its demand |

| Category in the pipeline | Label in our tracker |
| ------------------------ | -------------------- |
| `enhancement`            | `enhancement`        |
| `bug`                    | `bug`                |

When a skill mentions a state (e.g. "move the idea to `needs-info`"), use the corresponding label string from this table. In the idea file's `Status:` line the pipeline's own name is always used.

Edit the "Label in our tracker" column to match whatever vocabulary you actually use.
