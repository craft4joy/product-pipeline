# The fix of a failed run

Applies when a test fails in GitHub, when a test fails there at random, when a merge request is in conflict with its base branch, and when a merge request is brought up to date.

A fix makes the product do again what the docs tree and the spec say. It decides nothing new, so it is no round of changes: no wanted change, no new spec, no progress line, and no docs tree check, except for a conflict in the docs tree. `<base>` is the branch the merge requests of the repo go into.

## The yes

- The PM starts a fix with one yes, in any session, without auto mode. "ok" and the PM's own words count, such as "fix the tests of F-12"
- Before it, no file, branch or merge request changes. The cause is not known yet in this session: "The cause" in [the test run](test-run.md) first, and explain it before you ask. The PM's words that ask for the fix are the yes already, unless a test has to change
- The yes covers the fix, its pushes and, for `<base>`, its merge request
- **Nothing failed, and there is no conflict:** say so and change nothing
- **A performance test that failed in GitHub** is fixed only when the PM asks for just that: GitHub's computers are slow, and it blocks no merge
- **The solution changes what the product does:** it is no fix, and the yes does not cover it
  - The feature has a build with a repo that is still open: a wanted change, as [changes after the build](changes-after-the-build.md) says
  - Else, such as after the merge or for a merge request made by hand: a feature of its own; suggest opening one

## Where

Always a worktree, never the normal folder: uncommitted changes there stay as they are. No worktree can be made: say why and stop. First `git fetch origin`.

| What failed | Where the fix is made |
|---|---|
| A merge request of a build | The worktree of the repo's `Repo:` or `Docs home:` line in `build.md`; the folder is gone: restore it as Step 0 of `using-git-worktrees` says. The branch moved on in GitHub: "Take in what came" below |
| A merge request without a build | `git worktree add --detach .worktrees/<branch> origin/<branch>`, and push with `git push origin HEAD:<branch>`; so the PM's own copy of the branch stays as it is |
| `<base>` | A new branch `fix/<short name>` from `origin/<base>`, as Step 1 of `using-git-worktrees` says, without a line in `build.md`; after the push a merge request of its own |

A new worktree also gets Step 2 of `using-git-worktrees`. A worktree made only for the fix goes with `git worktree remove` once the run has passed.

## Doing it

1. Read what the fix follows: the constitution, with the command of "What the build follows" in [solo build](solo-build.md), saved into the temp folder; without a feature leave out `--feature` and `--product`
2. Note the commit before the fix. Then `product-pipeline:systematic-debugging` from Phase 4 on, test-first. The failing test is the first test; one that fails only in GitHub gets a test that shows the cause here, where that is possible
3. Run all tests of the repo in the worktree. One fails that did not fail before: the fix is not done
4. **Review:** one new reviewer, as `product-pipeline:requesting-code-review` says, for the commits of the fix only, with the cause and what the product should do as the requirements, and the saved constitution. Fix its Critical and Important findings, and run all tests again
5. **Workflow entries:** those of `Before every commit` and `Before the push`, as "A fix" in [workflow entries](workflow-entries.md) says
6. Push without another question; for `<base>` create the merge request. Force nothing. Then "After a push" in [the test run](test-run.md)
7. **It fails again:** find the cause of this failure first, then the next fix under the same yes. Three fixes in all, the first one included. When the run after the third one fails: push nothing more, and say what you tried and what you suspect

## A test that has to change

From the push on, a test is changed, deleted or left out only after the PM agreed, whatever the reason, also one that fails only on the PM's computer. A new test needs no yes.

- **Tell the PM:** which test, what it checks, and why it no longer fits
- **Known before the fix starts:** say it in the explanation; the one yes covers it
- **It comes up during the fix:** stop before the push and ask. Leave the commits in the worktree
- **The commit message** says which test changed and why
- **After a no:** the test stays as it was, and nothing is pushed. Name what is left: another fix in the code, or the merge request as it is, with its failed run

The only exception: a test left out in the merge request that brings the test run, as "Left out" in `skills/setup/test-run.md` of this plugin says.

## A conflict with the base branch

In the worktree of "Where": `git merge origin/<base>`, never a rebase, because a rebase needs a forced push. Then all of "Doing it", with these differences:

- **Code:** keep what both sides do. They contradict each other: show both in plain words and ask
- **`docs/behaviour` and `docs/constitution`, for a feature:** solve nothing by hand, in this order:
  1. **Whole files:** take those of the base branch: `git checkout origin/<base> -- docs/behaviour docs/constitution`, each only when it is there; a conflicted file the base branch no longer has: `git rm <file>`
  2. **Merge commit:** finish the merge with `git commit --no-edit`, once the code is solved too
  3. **Docs tree check:** run [the docs tree check](docs-tree-check.md); it writes this feature's change again. Here a `kept:` line does need you, because this feature's text is missing now:
     - Both features added a behaviour under the same ID: this feature's gets the next free one in `change.md` and the spec, as "Inside the solo build" in `spec-generate` says
     - Both changed the same behaviour: carry over in the module file what the other one added, and generate the spec the same way. The two contradict each other: ask the PM first
     - Then run the check's merge again, until no line of this feature is missing
- **The same without a feature:** keep the texts of both sides, and ask where they contradict each other

## Up to date

A merge request behind `<base>`, without a conflict. The PM's words, such as "bring F-12 up to date", are the yes to the push; ask nothing more.

1. `gh pr update-branch <number> -R <owner>/<name>`. GitHub refuses because of a conflict: the section above, after a yes
2. `git fetch origin` until `origin/<branch>` is a new commit. The branch has a worktree of a build: "Take in what came" there, so that the next push fits
3. "After a push" in [the test run](test-run.md), with that commit

**Take in what came:** the branch in GitHub holds commits that its worktree lacks, for example because the PM used the button there. `git pull --no-rebase --no-edit origin <branch>` in the worktree, then run all tests again. A conflict: keep what both sides do, as in "A conflict with the base branch"
