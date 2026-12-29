import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "")
const flat = (text: string): string => text.replace(/\s+/g, " ")
/** A section from its heading to the next one of the same level or a higher one. */
function section(text: string, heading: string): string {
  const level = heading.indexOf(" ")
  const [, after = ""] = `\n${text}`.split(`\n${heading}\n`)
  return after.split(new RegExp(`\\n#{1,${level}} `))[0]
}
function inOrder(text: string, ...words: (string | RegExp)[]): void {
  let from = 0
  for (const word of words) {
    const at = typeof word === "string" ? text.indexOf(word, from) : from + text.slice(from).search(word)
    assert.ok(at >= from, `${word} is missing, or stands too early`)
    from = at + 1
  }
}

const setup = read("skills/setup/SKILL.md")
const connection = read("skills/setup/global-constitution.md")
const migration = read("skills/setup/migration.md")
const autoMode = read("skills/setup/auto-mode.md")
const outside = section(setup, "## A repo in a folder outside")

describe("setup and the constitution", () => {
  const ask = section(setup, "### 2. Ask")
  const overview = section(setup, "### 3. Show the overview")
  const write = section(setup, "### 4. Write")
  const later = section(setup, "## A later run")

  test("none is an answer to the question about the global constitution, and it is saved", () => {
    assert.match(ask, /global constitution[^]*"None" is a valid answer[^\n]*`global-constitution: none`/)
    assert.match(ask, /\(\.\/global-constitution\.md\)/)
  })

  test("the overview names the global constitution, each folder outside, and that everything is checked once", () => {
    assert.match(overview, /global constitution/i)
    assert.match(overview, /each folder outside/i)
    assert.match(overview, /`folder outside:`/)
    assert.match(overview, /compared with it once/)
  })

  test("the global constitution's repo gives no commands", () => {
    assert.match(overview, /\*\*Commands\*\*[^\n]*never in the global constitution/)
  })

  test("the block says where the docs home lies", () => {
    assert.match(overview, /`<folder of the docs home>`[^\n]*repos\.mjs list/)
  })

  test("a boundary with a moment belongs into the workflow, and the default ones stay", () => {
    assert.match(overview, /step with a moment[^\n]*workflow/)
  })

  test("a missing repo is cloned into its folder", () => {
    assert.match(write, /git clone <url> <folder>/)
  })

  test("the constitution follows the choice about auto mode, the move before moving up", () => {
    inOrder(setup, "### 5. Offer the entries for auto mode", "### 6. Bring in the constitution", "### 7. Done")
    inOrder(section(setup, "### 6. Bring in the constitution"), "workspace-update.mjs --update .", "](./migration.md)", "](./global-constitution.md)")
  })

  test("a later run shows the move when it is due, and asks about the global constitution only when nothing says so", () => {
    inOrder(later, "](./migration.md)", /has no `global-constitution:` line/)
    assert.match(later, /Ask nothing about[^\n]*global constitution/)
  })

  test("a later run opens a folder outside on a second computer", () => {
    assert.match(later, /`changed: \.claude\/settings\.local\.json`/)
  })

  test("what the PM can say later has its row", () => {
    const change = section(setup, "### One change")
    for (const words of ["connect a global constitution", "end the connection", "make these entries global", "use the folder … for this repo", "take this repo out"]) assert.ok(change.includes(words), words)
  })
})

describe("a repo in a folder outside", () => {
  test("a folder that is not there is cloned into; one that holds another repo stays as it is", () => {
    assert.match(outside, /not there[^\n]*clone/i)
    assert.match(outside, /remote get-url origin/)
    assert.match(outside, /another repo[^\n]*say so[^\n]*change nothing in it/i)
  })

  test("a folder that opens too much is refused, and the PM hears why", () => {
    assert.match(outside, /is or holds the workspace or the home folder[^\n]*refuse/)
    assert.match(outside, /open everything in it/)
  })

  test("another folder for a repo: the new one is opened, the old one closed and named for the PM to delete", () => {
    const [moved = ""] = outside.split("\n- **").filter((point) => point.startsWith("Another folder"))
    inOrder(moved, "open the new one", "workspace-files.mjs close .", "for the PM to delete")
  })

  test("a folder that is added on a later run is opened before the clone, also for a repo that is added and for a global constitution", () => {
    assert.match(flat(outside), /Open it.*`pipeline\.yaml`.*workspace-files\.mjs write \..*clone/)
    const row = section(setup, "### One change").split("\n").find((line) => line.startsWith('| "add a repo"')) ?? ""
    assert.match(row, /"A repo in a folder outside"/)
    assert.match(section(connection, "## Connect"), /"Open it"[^\n]*"A repo in a folder outside"/)
  })

  test("a repo that is taken out loses its permission and keeps its folder", () => {
    assert.match(flat(outside), /Taken out.*workspace-files\.mjs close \. .*folder stays/)
  })
})

describe("the global constitution", () => {
  const connect = section(connection, "## Connect")
  const up = section(connection, "## Move entries up")
  const end = section(connection, "## End the connection")

  test("an existing one or a new one, in a folder next to the workspace", () => {
    assert.match(connect, /existing/i)
    assert.match(connect, /next to the workspace/)
  })

  test("a new one is a repo with a README and one commit, and holds no constitution part", () => {
    inOrder(connect, "git init -b main", "README.md", "commit")
    assert.match(connect, /no file for a constitution part/)
  })

  test("connecting leads to moving entries up on a later run too, and says that everything is compared once", () => {
    inOrder(connect, "compared with it once", "wait for the yes", /later run[^\n]*"Move entries up"/)
  })

  test("without a remote the branch to merge is named", () => {
    assert.match(up, /no remote[^\n]*branch to merge by hand/)
  })

  test("it is code-writing, never the docs home, and gives no commands", () => {
    assert.match(connect, /`role: code-writing`/)
    assert.match(connect, /never[^\n]*docs home/)
    assert.match(connect, /no commands/)
  })

  test("entries move up in one list with one yes for both pushes, and the global one is merged first", () => {
    inOrder(up, "one list", "suggestion", "One yes covers", "feature-constitution.ts move-up", "constitution-check.ts mark . global <global folder> <branch>", "push", /merge the[^\n]*global constitution first/)
    assert.match(up, /one yes[^\n]*both pushes/i)
    assert.match(up, /`Design system`/)
    assert.match(up, /`conflict:`[^\n]*`--joined '<name>'`/)
  })

  test("ending the connection takes the line and the permission away and leaves the folder", () => {
    inOrder(end, "`global-constitution: none`", "workspace-files.mjs close .", "folder stays")
  })
})

describe("the migration", () => {
  test("it waits while a build runs, and goes on where a run was cut off", () => {
    const list = section(migration, "## 1. Look")
    assert.match(list, /<script> list \./)
    assert.match(list, /`running`[^\n]*wait/)
    assert.match(list, /cut off[^\n]*[Rr]un the command it names/)
    assert.match(list, /point 2[^\n]*done already[^\n]*the tests and `mark`[^\n]*again/)
  })

  test("a branch that is merged already, or not there, does not stop it", () => {
    const list = section(migration, "## 1. Look")
    assert.match(list, /merged `<branch>` already[^\n]*its push, its merge request[^\n]*run `end`/)
    assert.match(list, /`<branch>` is nowhere[^\n]*never pushed[^\n]*[Rr]un `end`[^\n]*`\/setup`/)
  })

  test("one list with name, statement, constitution part, why where two fit, and each changed text before and after", () => {
    const list = section(migration, "## 3. One list, one yes")
    for (const words of ["name", "statement", "constitution part", "where two fit", "before and after", "feature"]) assert.ok(list.includes(words), words)
    assert.match(list, /[Rr]ejected candidates[^\n]*not shown/)
    assert.match(list, /Before the yes nothing is changed/)
  })

  test("only words that no longer fit are changed, and very old terms are judged", () => {
    const plan = section(migration, "## 2. Make the plan")
    assert.match(plan, /`words`/)
    assert.match(plan, /means something else/)
    assert.match(plan, /never `glossary` or `design-system`/)
    assert.match(plan, /`once: true` only in the workflow/)
  })

  test("boundaries with a moment become workflow entries, and the default ones stay", () => {
    const plan = section(migration, "## 2. Make the plan")
    assert.match(plan, /boundar[^\n]*moment/i)
    assert.match(plan, /default boundaries[^\n]*stay/)
  })

  test("after the yes: apply, the boundaries, what is left, the push and the merge request", () => {
    const after = section(migration, "## 4. After the yes")
    inOrder(after, "<script> apply .", "out of the block", "`left:", "`push:", "merge request")
    assert.match(flat(after), /merge-record\.json/)
    assert.match(after, /merge commit[^\n]*squash/)
    assert.match(after, /`not moved:/)
    assert.match(after, /`migrated without merging/)
  })

  test("a text that points to the old place gets the new one on the migration's branch, and the tests run before the push", () => {
    const after = section(migration, "## 4. After the yes")
    inOrder(after, ".worktrees/", "git grep -nE", "docs/constitution/GLOSSARY.md", "run the tests", "commit", "`push:")
    assert.match(section(migration, "## 2. Make the plan"), /definition[^\n]*names the old place[^\n]*list/)
    assert.match(after, /constitution-check\.ts mark \. product <docs home> <branch>/)
    assert.doesNotMatch(after, /worktree[^\n]*temp folder/)
    assert.match(after, /[Cc]ode that names the old place[^\n]*leave/)
  })

  test("a boundary becomes an entry in the PM's words, and once means once per feature", () => {
    const plan = section(migration, "## 2. Make the plan")
    assert.match(plan, /`statement`[^\n]*PM's words[^\n]*without the moment/)
    assert.match(plan, /once per feature[^\n]*"at every build"/)
  })

  test("the migration ends only when nothing is open, so that a later session can go on", () => {
    const after = section(migration, "## 4. After the yes")
    inOrder(after, "<script> apply .", "`push:", "<script> end .", "Tell the PM")
    assert.match(after, /push fails[^\n]*do not run[^\n]*`end`/)
    assert.match(section(setup, "## A later run"), /merge the branch[^\n]*all that is left/)
  })

  test("the yes covers links and tests too, and holds for the whole list", () => {
    const list = section(migration, "## 3. One list, one yes")
    assert.match(list, /texts that point to the old place/)
    assert.match(list, /only some of the list[^\n]*whole list/)
    assert.match(section(migration, "## 2. Make the plan"), /[Rr]ead `docs\/GLOSSARY\.md`[^\n]*`terms\.md`/)
  })

  test("the example of a plan holds only fields and constitution parts the script knows", () => {
    const plan = JSON.parse(migration.match(/```json\n([^]*?)```/)?.[1] ?? "{}")
    assert.deepEqual(Object.keys(plan), ["rules", "workflow"])
    for (const rule of plan.rules) assert.ok(Object.keys(rule).every((key) => ["id", "part", "group", "name", "statement", "once"].includes(key)))
    for (const step of plan.workflow) assert.ok(["name", "group", "statement"].every((key) => key in step))
  })
})

test("a repo without an address needs no question about who can see it", () => {
  assert.match(autoMode, /without a `url`[^\n]*`private`/)
})

test("only setup knows the old structure", () => {
  const tracked = execFileSync("git", ["-C", ROOT, "ls-files", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" }).split("\n").filter(Boolean)
  const isExempt = (path: string) => /^(?:skills\/setup|tests)\//.test(path) || (path.startsWith("docs/") && !path.startsWith("docs/guides/"))
  const found = tracked.filter((path) => !isExempt(path) && existsSync(join(ROOT, path)) && /docs\/rules|docs\/GLOSSARY\.md|terms\.md|knowledge-record/.test(read(path)))
  assert.deepEqual(found, [])
})
