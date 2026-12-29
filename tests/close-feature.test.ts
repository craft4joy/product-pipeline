import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { test } from "node:test"
import { frontmatter } from "./lib/frontmatter.ts"

const close = readFileSync(join(import.meta.dirname, "..", "skills", "close-feature", "SKILL.md"), "utf8")
const step = (n: number): string => close.split(new RegExp(`\\n### Step ${n}: [^\\n]*\\n`))[1]?.split(/\n##+ /)[0] ?? ""
const section = (title: string): string => close.split(`\n#### ${title}\n`)[1]?.split(/\n##+ /)[0] ?? ""
const rows = step(1).split("\n").filter((line) => /^\| (?!Case|-)/.test(line)).map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()))
const row = (start: string): string => rows.find(([name]) => name.startsWith(start))?.[1] ?? ""

test("the release goes in the spec's order", () => {
  const places = ["git -C \"<normal folder>\" pull --ff-only", "Run [the docs tree check]", "append `<date> released`", "**Worktrees:**", "to `features/closed/<ID>/`"].map((part) => close.indexOf(part))
  assert.ok(places.every((place) => place >= 0), places.join(" "))
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
})

test("the description covers both ways and only the PM starts it", () => {
  const { description, ...rest } = frontmatter(close)
  assert.match(description, /dev team/)
  assert.match(description, /worktrees/)
  assert.equal(rest["disable-model-invocation"], "true")
})

test("the release holds no step of the check", () => {
  assert.ok(close.includes("](../../references/docs-tree-check.md)"))
  assert.doesNotMatch(close, /merge-change\.ts|move-glossary|REJECTED\.md|entry candidate/i)
})

test("the release asks once whether the branches are merged, and does not look it up", () => {
  assert.match(close, /asks? the PM once/)
  assert.match(step(1), /unless the PM has said so/i)
  assert.match(step(1), /`Merge request:` line after its last `Merged:` line[^\n]*waits/)
  assert.match(step(1), /`Docs home:` line whose branch is gone does not count/)
  assert.doesNotMatch(close, /merge-base|gh pr view/)
})

test("the table of cases names what each case writes", () => {
  assert.equal(rows.length, 6)
  for (const [name, does] of rows) assert.ok(name && does, name)
  assert.match(row("No build"), /docs\/f<n>-<short name>.*merge request.*release.*close/)
  assert.match(row("Merged, docs tree written"), /^Release, remove the worktrees, close$/)
  assert.match(row("Merged, docs tree missing"), /same branch.*ask whether to push.*merge request.*release, remove the worktrees, close/)
  for (const name of ["Finished, a branch not merged, docs tree on the branch", "Finished, a branch not merged, docs tree missing or older"]) assert.match(row(name), /record no release, stop$/, name)
})

test("an unfinished build that is not merged stops the release before anything is written", () => {
  assert.match(row("Build not finished, not merged"), /Name the build as the next step, write nothing, stop/)
  assert.match(step(1), /stops? here, before Step 2/)
  assert.match(step(1), /last progress line is `build done` or `merge request created`, and no round is open/)
})

test("an unfinished build the PM merged by hand is released, for a skipped task and for a stopped build", () => {
  assert.match(step(1), /every `Repo:` repo is merged[^\n]*whether the build is finished or not/i)
  const missing = section("What was not built")
  assert.match(missing, /never begun[^\n]*`skipped` line/)
  assert.match(missing, /not for a task of a round that is open or ended with `not built`/)
  assert.match(missing, /`Written:` line[^\n]*no `complete` line[^\n]*last one first/)
  assert.match(missing, /old text with its mark/)
  assert.ok(missing.indexOf("`Written:`") < missing.indexOf("append `Round <n>: not built`"))
})

test("what was not built is taken out before the spec follows, and both come before the check", () => {
  const places = ["#### What was not built", '"The spec follows the build"', "scripts/docs-tree-state.ts", "Run [the docs tree check]"].map((part) => close.indexOf(part))
  assert.ok(places.every((place) => place >= 0), places.join(" "))
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
})

test("a check that ran already is not repeated because the state stays not written", () => {
  assert.match(step(3) + section("Is the docs tree written?"), /`not written`, but [^\n]*`<feature ID> docs tree`[^\n]*change\.md[^\n]*do not run it again/)
})

test("a commit of the check older than the last change of the feature constitution does not count as written", () => {
  assert.match(section("Is the docs tree written?"), /`not written`, but [^\n]*not older than the last change of `change\.md` and of each file in `constitution\/product\/`/)
  assert.match(section("Is the docs tree written?"), /`missing:`/)
})

test("a glossary change the PM made by hand stays where it is", () => {
  const files = ["references/docs-tree-check.md", "references/solo-build.md", "references/feature-constitution.md"].map((path) => readFileSync(join(import.meta.dirname, "..", path), "utf8"))
  for (const text of [close, ...files]) assert.doesNotMatch(text, /move-glossary/)
  assert.match(files[2], /glossary change the PM made by hand in the normal folder is the PM's: neither move nor commit it/)
})

test("a change that does not fit leaves no released line and the folder open", () => {
  assert.match(section("The check"), /does not fit[^\n]*no `released` line[^\n]*`features\/open\/`/)
})

test("the release commits only what the check wrote", () => {
  assert.match(close, /commits only what the check wrote[^\n]*changes in the workspace stay with the PM/)
  assert.doesNotMatch(close, /Do not commit; the PM commits/)
})

test("nothing is pushed without the PM's yes, and a no or a failure does not hold a release up", () => {
  assert.match(step(4), /Push only after the PM's yes/)
  assert.match(step(4), /After a no, a failure or without a remote: go on with Step 5/)
  assert.match(step(4), /write no `Merge request:` line/i)
  assert.match(step(4), /force nothing/i)
})

test("a release that was cut off is not recorded twice", () => {
  assert.match(step(1), /last line of `progress\.md` is `released`[^\n]*Step 5/)
  assert.match(step(5), /not twice/)
})

test("files never committed hold back only their worktree", () => {
  assert.match(step(5), /never committed[^\n]*kept[^\n]*close the feature all the same/)
})

test("a docs tree that waits for its merge does not hold the released line back", () => {
  assert.match(close.split("\n## Red Flags\n")[1], /`released` line while a branch of the build waits for its merge, other than for its docs tree,/)
})

test("the release deletes the build's own scratch folder, and no other", () => {
  assert.match(step(5), /each `Repo:` line with a `Merged:` line[^\n]*only this one/)
  const command = step(5).match(/`(rm -rf [^`]*)`/)?.[1] ?? "false"
  const worktree = mkdtempSync(join(tmpdir(), "scratch-"))
  try {
    for (const folder of ["sdd/plan", "sdd/other", "brainstorm/one"]) mkdirSync(join(worktree, ".superpowers", folder), { recursive: true })
    execFileSync("bash", ["-euc", command.replace("<worktree path>", worktree)])
    assert.deepEqual(readdirSync(join(worktree, ".superpowers"), { recursive: true }).toSorted(), ["brainstorm", "brainstorm/one", "sdd", "sdd/other"])
  } finally {
    rmSync(worktree, { recursive: true, force: true })
  }
})

test("what was not built goes into the out-of-scope list before the folder moves, and not twice", () => {
  const list = step(5).match(/^2\. \*\*Out-of-scope list:\*\*[\s\S]*?(?=^3\. )/m)?.[0] ?? ""
  assert.match(list, /`not done`, each once/)
  assert.match(list, /`missing:`[^\n]*still not built[^\n]*skipped[^\n]*refused/)
  assert.match(list, /`wanted-changes\.md`[^\n]*not built[^\n]*without a `Round` line/)
  assert.ok(step(5).indexOf("**Out-of-scope list:**") < step(5).indexOf("to `features/closed/<ID>/`"))
})

test("a release that was cut off after released still fills and shows the list", () => {
  assert.match(step(1), /last line of `progress\.md` is `released`[^\n]*Step 5/)
  assert.match(step(5), /also when `released` stood there already/)
})

test("the not done entries are numbered, stand before the merge that is left, and ask nothing", () => {
  assert.match(step(6), /`not done` entries of the out-of-scope list, numbered[^\n]*"defer 2 5"/)
  assert.match(step(6), /not a question[^\n]*nothing waits/i)
  assert.ok(step(6).indexOf("`not done` entries") < step(6).indexOf("Last, the merge that is left"))
  assert.ok(step(6).indexOf("Worktrees that were kept") < step(6).indexOf("`not done` entries"))
})

test("with ideas in the backlog the message names the choice of what comes next, before the merge that is left", () => {
  assert.match(step(6), /scripts\/ideas\.ts count [^\n]*not `0 ideas`[^\n]*choice of what comes next[^\n]*`\/backlog`/)
  assert.ok(step(6).indexOf("choice of what comes next") < step(6).indexOf("Last, the merge that is left"))
})

test("without a not done entry the message says nothing about the list", () => {
  assert.match(step(6), /No such entry: do not mention the list/)
})

test("defer with numbers makes ideas, only in the session of the release", () => {
  assert.match(step(6), /[Oo]nly in this session[^\n]*"Defer" in \[the out-of-scope rules\]/)
  assert.match(step(6), /only change made to a closed feature/)
})

test("a round the release takes back puts an entry of the out-of-scope list back too", () => {
  assert.match(section("What was not built"), /taken back in the file it names/)
})

test("the local feature branch stays", () => {
  assert.match(step(5), /local branch stays/)
  assert.doesNotMatch(close, /git branch -[dD]/)
})

test("a branch the release creates starts from the remote's base branch, without a line for a feature that has no build", () => {
  assert.match(section("The check"), /starts from `origin\/<base-branch>`/)
  assert.match(section("The check"), /no build[^\n]*write no line/)
})

type Git = (...args: string[]) => string

/** The PM's folder is a clone one commit behind; the skill's own block runs on it. */
function pullIn(change: (git: Git, folder: string) => void, after: (state: { git: Git; folder: string; before: string; remote: string; status: number | null }) => void) {
  const root = mkdtempSync(join(tmpdir(), "pull-"))
  const gitIn = (folder: string): Git => (...args) => execFileSync("git", ["-C", folder, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
  const setUp = (git: Git) => {
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "test")
    git("config", "commit.gpgsign", "false")
    git("config", "core.hooksPath", ".git/hooks")
  }
  const [origin, folder] = [join(root, "origin"), join(root, "folder")]
  try {
    execFileSync("git", ["init", "-q", "-b", "main", origin])
    const there = gitIn(origin)
    setUp(there)
    writeFileSync(join(origin, "a"), "one\n")
    there("add", "a")
    there("commit", "-qm", "one")
    execFileSync("git", ["clone", "-q", origin, folder])
    const git = gitIn(folder)
    setUp(git)
    writeFileSync(join(origin, "a"), "two\n")
    there("commit", "-qam", "two")
    change(git, folder)
    const before = git("rev-parse", "HEAD")
    const block = step(2).match(/```bash\n([\s\S]*?)```/)?.[1] ?? ""
    assert.ok(block, "no block in Step 2")
    const { status } = spawnSync("bash", ["-c", block.replaceAll("<normal folder>", folder).replaceAll("<base-branch>", "main")], { encoding: "utf8" })
    after({ git, folder, before, remote: there("rev-parse", "HEAD"), status })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test("the pull brings a clean folder up to date", () => {
  pullIn(() => {}, ({ git, folder, remote, status }) => {
    assert.equal(status, 0)
    assert.equal(git("rev-parse", "HEAD"), remote)
    assert.equal(readFileSync(join(folder, "a"), "utf8"), "two\n")
  })
})

test("the pull leaves an uncommitted change that is in the way alone", () => {
  pullIn((_git, folder) => writeFileSync(join(folder, "a"), "the PM's\n"), ({ git, folder, before, remote, status }) => {
    assert.notEqual(status, 0)
    assert.equal(git("rev-parse", "HEAD"), before)
    assert.equal(readFileSync(join(folder, "a"), "utf8"), "the PM's\n")
    assert.equal(git("rev-parse", "origin/main"), remote)
  })
})

for (const settings of [["merge.autoStash"], ["pull.rebase", "rebase.autoStash"]])
  test(`the pull stashes nothing of the PM's with ${settings.join(" and ")}`, () => {
    pullIn((git, folder) => {
      for (const setting of settings) git("config", setting, "true")
      writeFileSync(join(folder, "a"), "the PM's\n")
    }, ({ git, folder, before, status }) => {
      assert.notEqual(status, 0)
      assert.equal(git("rev-parse", "HEAD"), before)
      assert.equal(readFileSync(join(folder, "a"), "utf8"), "the PM's\n")
      assert.equal(git("status", "--porcelain"), "M a")
      assert.equal(git("stash", "list"), "")
    })
  })

test("the command for the PM is the one the release runs", () => {
  assert.equal(step(2).match(/pull --ff-only --no-rebase --no-autostash origin/g)?.length, 2)
})

test("the pull leaves another branch that is checked out alone, and still fetches", () => {
  pullIn((git) => git("switch", "-qc", "other"), ({ git, before, remote }) => {
    assert.equal(git("branch", "--show-current"), "other")
    assert.equal(git("rev-parse", "HEAD"), before)
    assert.equal(git("rev-parse", "main"), before)
    assert.equal(git("rev-parse", "origin/main"), remote)
  })
})

test("the pull makes no merge commit when the PM has a commit of their own", () => {
  pullIn((git, folder) => {
    writeFileSync(join(folder, "b"), "own\n")
    git("add", "b")
    git("commit", "-qm", "own")
  }, ({ git, before, status }) => {
    assert.notEqual(status, 0)
    assert.equal(git("rev-parse", "HEAD"), before)
  })
})

const leftOut = section("Commits the merge left out")

test("commits a merge left out in any repo of the build are asked about before anything is recorded", () => {
  assert.match(leftOut, /each `Repo:` repo with a `Merged:` line/)
  assert.match(leftOut, /tell the PM[^\n]*before you go on[^\n]*ask/)
  assert.match(leftOut, /still has to be merged[^\n]*"Finished, a branch not merged"/)
  assert.match(leftOut, /merged all the same[^\n]*new `Merged:` line[^\n]*newest of these commits/)
  assert.match(leftOut, /docs home too/)
  assert.match(leftOut, /only the docs tree or the constitution[^\n]*Step 4/)
  assert.match(leftOut, /in the docs home[^\n]*merge request of the docs tree carries these commits too/)
  assert.match(step(4), /without its paths/)
  assert.match(leftOut, /Release without[^\n]*in the question[^\n]*docs tree then describes something the base branch lacks[^\n]*`Answer: /)
  assert.ok(close.indexOf("#### Commits the merge left out") < close.indexOf("### Step 3"))
  assert.match(step(4), /commits the merge left out[^\n]*new merge request/i)
  assert.match(step(6), /released without/)
})

/** A feature branch in the PM's repo; the skill's own command, with or without a commit from the `Merged:` line. */
function leftOutIn(scenario: (repo: { git: Git; commit: (file: string) => string; left: (merged?: string, paths?: string) => string[] }) => void) {
  const repo = mkdtempSync(join(tmpdir(), "left-"))
  const git: Git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
  const commit = (file: string) => {
    mkdirSync(dirname(join(repo, file)), { recursive: true })
    writeFileSync(join(repo, file), `${file}\n`)
    git("add", file)
    git("commit", "-qm", file)
    return git("rev-parse", "HEAD")
  }
  const left = (merged = "", paths?: string) => {
    const command = leftOut.match(/`(git log [^`]*)`/)?.[1] ?? "false"
    const filled = (paths === undefined ? command : command.split(" -- ")[0] + paths).replace("<branch>", "feature").replace("<commit>", merged).replace("origin/<base-branch>", "main")
    return execFileSync("bash", ["-c", filled], { cwd: repo, encoding: "utf8" }).split("\n").filter(Boolean).map((line) => line.split(" ")[1])
  }
  try {
    git("init", "-q", "-b", "main")
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "test")
    git("config", "commit.gpgsign", "false")
    git("config", "core.hooksPath", ".git/hooks")
    commit("start")
    git("switch", "-qc", "feature")
    scenario({ git, commit, left })
  } finally {
    rmSync(repo, { recursive: true, force: true })
  }
}

test("a kept round's commits are found after the merge, also without a commit in the line", () => {
  leftOutIn(({ git, commit, left }) => {
    const pushed = commit("one")
    commit("kept")
    git("switch", "-q", "main")
    git("merge", "-q", "--no-ff", "-m", "merge", pushed)
    assert.deepEqual(left(pushed), ["kept"])
    assert.deepEqual(left(), ["kept"])
    git("merge", "-q", "--no-ff", "-m", "by hand", "feature")
    assert.deepEqual(left(pushed), [])
  })
})

test("a squash merge brings no question, or none after the answer has its line", () => {
  leftOutIn(({ git, commit, left }) => {
    const tip = commit("one")
    git("switch", "-q", "main")
    git("merge", "-q", "--squash", "feature")
    git("commit", "-qm", "squashed")
    assert.deepEqual(left(), ["one"])
    assert.deepEqual(left(tip), [])
  })
})

test("in the docs home a docs tree commit alone brings no question, a code commit on top does", () => {
  leftOutIn(({ git, commit, left }) => {
    const pushed = commit("one")
    git("switch", "-q", "main")
    git("merge", "-q", "--no-ff", "-m", "merge", pushed)
    git("switch", "-q", "feature")
    for (const file of ["docs/behaviour/FOLD.md", "docs/constitution/WORKFLOW.md", "docs/constitution/GLOSSARY.md"]) commit(file)
    assert.deepEqual(left(pushed), [])
    commit("code")
    assert.deepEqual(left(pushed), ["code"])
    commit("docs/other.md")
    assert.deepEqual(left(pushed), ["docs/other.md", "code"])
  })
})

test("commits the PM released without are not offered for a push, a docs tree that waits still is", () => {
  const paths = step(4).match(/`Answer:` line releases the docs home without its commits: put `( -- [^`]*)` at the end/)?.[1] ?? " -- none"
  leftOutIn(({ git, commit, left }) => {
    const pushed = commit("docs/behaviour/FOLD.md")
    git("switch", "-q", "main")
    git("merge", "-q", "--no-ff", "-m", "merge", pushed)
    git("switch", "-q", "feature")
    commit("declined")
    assert.deepEqual(left(pushed, ""), ["declined"])
    assert.deepEqual(left(pushed, paths), [])
    commit("docs/constitution/WORKFLOW.md")
    assert.deepEqual(left(pushed, paths), ["docs/constitution/WORKFLOW.md"])
  })
})

const forAll = section("Entries for all products")

test("a branch of the global constitution and a repo without a commit do not hold the release up", () => {
  assert.match(step(1), /branch of the global constitution[^\n]*holds nothing up/)
  assert.match(step(1), /branch holds no commit[^\n]*`git log --oneline <commit>\.\.<branch>`[^\n]*counts as merged/)
})

test("the release puts entries for all products on a branch, asks, and closes also after a no", () => {
  assert.match(forAll, /`write-global`[^\n]*"Entries for all products" in \[the feature constitution\]/)
  assert.match(forAll, /ask whether to push/)
  assert.match(forAll, /After a no[^\n]*go on with Step 5[^\n]*branch and the command/)
  assert.match(step(6), /global constitution[^\n]*branch[^\n]*command/)
})

test("after the merge the workflow entries are carried out, or named while a merge is still due", () => {
  assert.match(step(5), /`After the merge`[^\n]*workflow-entries\.md/)
  assert.match(step(5), /still waits for its merge[^\n]*name[^\n]*for the PM to do/i)
  assert.ok(step(5).indexOf("**Worktrees:**") < step(5).indexOf("`After the merge`"))
  assert.ok(step(5).indexOf("`After the merge`") < step(5).indexOf("to `features/closed/<ID>/`"))
  assert.match(step(6), /workflow entries/i)
})

test("the release carries out no entry of another moment, also not on a branch that holds only the docs tree", () => {
  assert.match(section("The check"), /[Nn]o workflow entry[^\n]*`Before the push`/)
})

test("a feature that devs built settles what its check left open, before the docs tree is written", () => {
  const open = section("What the check left open")
  const places = ["### Step 2:", "#### What the check left open", "#### The check"].map((part) => close.indexOf(part))
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
  assert.match(open, /[Oo]nly without a build/)
  assert.match(open, /[Nn]ever checked[^\n]*once/)
  assert.match(open, /only some[^\n]*rest/)
  assert.match(open, /"checked by hand"[^\n]*counts as checked/)
  assert.match(open, /`not built`[^\n]* — not built \(build\)[^\n]*`not done`/)
  assert.match(open, /one message[^\n]*wait/)
  assert.match(open, /[Tt]esting by hand holds nothing up/)
  assert.match(open, /"Inside the solo build" in \[/)
})

test("what the check found stays known after the release", () => {
  assert.match(step(5), /spec-check\.ts hand-over <feature folder> <workspace> <docs tree>/)
  assert.ok(step(5).indexOf("hand-over") < step(5).indexOf("**Close:**"))
})

test("the last message names what is unchecked and what is still with the devs", () => {
  assert.match(step(6), /unchecked/)
  assert.match(step(6), /with the devs/)
})
