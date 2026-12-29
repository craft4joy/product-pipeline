# Workflow entries

Applies to the build, a round of changes, the release and the fix of a failed run in GitHub. A workflow entry of the constitution says what is done and at which moment. The step that comes to the moment carries it out by itself; the PM does not name it.

Read the workflow with the constitution, as "Before exploring, read these" in [the domain rules](domain.md) says. No entry stands under the moment: go on, and mention nothing.

## The moments

| Moment | When | Carried out by |
|---|---|---|
| `Before the first task` | The feature constitution is on the branch, and the first task of the build or the round of changes comes next | Build |
| `Before every commit` | Each commit made for a task, a fix or a workflow entry | Whoever commits, also a subagent |
| `At the end of the build` | The last review has ended, and the test run before the choices comes next | Build |
| `Before the push` | The PM chose "push" or "keep"; also when only "keep" is offered, because a remote is missing | Build |
| `After the merge` | The release is recorded | Release |

## Carrying out

- **Order:** the global ones first, then the others; those of the feature `(for all products)` count as global. In both, the order in which they stand. An entry marked `(overruled by …)` or `(removed by the feature)` does not count
- **Where:** in the worktree of each repo the entry is about, on the feature branch. Only a repo with a `Repo:` line and no `Merged:` line gets one, and from `At the end of the build` on only a repo whose branch holds a commit of its own: `git log --oneline <commit>..<branch> -- . ':(exclude)docs/behaviour' ':(exclude)docs/constitution'`, with the commit of its `Repo:` line, prints something. So a branch that holds only the docs tree and the constitution gets none
- **What it changed:** commit it there, each file by name, as `<feature ID> <entry name>`. At `Before every commit` it goes into the commit that follows instead
- **What only the PM can do**, such as loading a new plugin version: tell the PM at that moment, with the command where there is one. That carries it out; wait for nothing
- **No permission:** an entry is no yes to a push, a merge request or opening a link; the boundaries for the AI still count. It needs a yes the PM has not given: ask at `Before the push` and `After the merge`. At the earlier moments leave it, and name it in the closing message
- **After the merge nothing is changed in a repo:** an entry that asks for it is not carried out. Say so, and suggest `Before the push` for it

After each one, append to `build.md`: `Workflow: <entry name> — <moment> — done`, or `— failed: <why>` in place of `— done`. For `Before every commit` the first commit of the build, and of each round of changes, is enough. A feature the devs built has no `build.md`: write no line.

## Not twice

- **`Before the first task`:** once a task of the build has a `started` line, the moment is over: its entries are not carried out, whatever lines there are. In a round of changes only the round's own tasks count
- A `done` line counts until a later `Task <N>: started` line, also when the session broke before `Task 1: started`. So a restart, a second try to push and a push after "keep" do not repeat the entry, and a round of changes does
- An entry with `Once per feature.` and any `done` line is not carried out again
- `Before every commit` comes at every commit all the same, unless the entry holds `Once per feature.`

## A fix

[The fix of a failed run](test-run-fix.md) carries out the entries of `Before every commit` and `Before the push`, in the worktree it is made in.

- One with `Once per feature.` only when the fix has a merge request of its own or belongs to no feature, and once for all its tries; else the feature carried it out already
- Append no `Workflow:` line for it: a later round of changes would take it for its own
- One fails: push nothing, and tell the PM the entry and the cause

## When an entry fails

It cannot be carried out, or the tests fail after it. Look for the cause and solve it, as for a failing test. It still fails: append its `failed` line, and tell the PM the entry and the cause.

What it changed is not committed: take back only what the entry itself changed, never a checkout or a reset of everything. You cannot tell what that is: leave it, and name the files to the PM. It is committed already, because the tests failed only then: `git revert --no-edit <its commit>`.

- **`Before the push`, the PM chose "push":** push nothing, in no repo. Show the choices again
- **`Before the push`, the PM chose "keep":** the branch stays as it is
- **`After the merge`:** name it in the release's message, and go on
- **The earlier moments:** go on. The closing message names it, before the PM chooses

## The message

The step's message names the entries that were carried out, those that failed with why, and what is left for the PM to do. For the build that is the closing message, and for `Before the push` the message after the choice.
