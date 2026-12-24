import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { beforeEach, describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "feature-knowledge.ts")
const GLOSSARY = "docs/GLOSSARY.md"
const RULE = "docs/rules/keep-it-simple.md"
const REJECTED = "docs/rules/REJECTED.md"
const RECORD = "knowledge-record.json"

const ORDER = "**Order**:\nWhat a customer buys.\n_Avoid_: purchase\n"
const INVOICE = "**Invoice**:\nA request for payment.\n"
const START = `# Shop\n\nThe terms of the shop.\n\n## Sales\n\n${ORDER}\n${INVOICE}\n## People\n\n**Customer**:\nWho places an **Order**.\n`
const SIMPLE = "# Keep it simple\n\nNo parts for rare cases.\n"
const LISTS = "\n## Generalises\n\n- One click (SALE-1): it is quick\n\n## Exceptions\n\n- None\n"
const REJECTS = "# Rejected rule candidates\n\n- Sell more. (2026-12-01)\n"

let normal: string
let worktree: string
let feature: string
let root: string

const git = (dir: string, ...args: string[]): string => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" })
const read = (dir: string, file: string): string => readFileSync(join(dir, file), "utf8")
function write(dir: string, file: string, text: string): void {
  mkdirSync(dirname(join(dir, file)), { recursive: true })
  writeFileSync(join(dir, file), text)
}
function commit(dir: string): void {
  git(dir, "add", "-A")
  git(dir, "commit", "-q", "--allow-empty", "-m", "change")
}

/** A normal folder on `main`, a worktree on the feature's branch, and an empty feature folder. */
function setup(files: Record<string, string> = { [GLOSSARY]: START, [RULE]: SIMPLE + LISTS, [REJECTED]: REJECTS }): void {
  root = mkdtempSync(join(tmpdir(), "pp-knowledge-"))
  normal = join(root, "normal")
  worktree = join(root, "worktree")
  feature = join(root, "feature")
  mkdirSync(normal)
  mkdirSync(feature)
  git(normal, "init", "-q", "-b", "main")
  for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"], ["core.hooksPath", ".git/hooks"], ["core.autocrlf", "false"]])
    git(normal, "config", key, value)
  write(normal, "other.md", "other\n")
  for (const [file, text] of Object.entries(files)) write(normal, file, text)
  commit(normal)
  git(normal, "worktree", "add", "-q", "-b", "feature/f1", worktree)
}
beforeEach(() => setup())

const call = (...args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" })
function note(): void {
  const { status, stdout, stderr } = call("note", feature, normal)
  assert.deepEqual([status, stdout, stderr], [0, "", ""])
}
/** Writes onto the branch and returns what the script printed. */
function put(...flags: string[]): string {
  const { status, stdout, stderr } = call("write", feature, worktree, ...flags)
  assert.equal(status, 0, stdout + stderr)
  return stdout
}
/** The output of a run that finds a conflict. */
function clash(): string {
  const before = snapshot()
  const { status, stdout } = call("write", feature, worktree)
  assert.equal(status, 1, stdout)
  assert.deepEqual(snapshot(), before)
  return stdout
}
/** Every file under docs/ of the worktree, and the record. */
function snapshot(): Record<string, string> {
  const docs = existsSync(join(worktree, "docs")) ? (readdirSync(join(worktree, "docs"), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)).sort()) : []
  return Object.fromEntries([...docs, join(feature, RECORD)].filter((path) => existsSync(path)).map((path) => [path, readFileSync(path, "utf8")]))
}
const terms = (text: string) => write(feature, "terms.md", `# Terms\n\n${text}`)
const NOTHING = "Nothing to write.\n"

describe("terms", () => {
  test("an added term goes to the end of its section, a new section to the end of the glossary", () => {
    terms("## Sales\n\n**Refund**:\nMoney back.\n\n## Stock\n\n**Shelf**:\nA place.\n")

    assert.equal(put(), "added term: Refund\nadded term: Shelf\nWritten.\n")
    assert.equal(read(worktree, GLOSSARY), START.replace("## People", "**Refund**:\nMoney back.\n\n## People") + "\n## Stock\n\n**Shelf**:\nA place.\n")
  })

  for (const [name, ends] of [["LF", "\n"], ["CRLF", "\r\n"]])
    test(`a changed term replaces its entry in place, every other byte stays (${name})`, () => {
      const inFile = (text: string) => text.replaceAll("\n", ends)
      setup({ [GLOSSARY]: inFile(START) })
      terms("## Sales\n\n**Order**:\nWhat was $& bought.\n")
      note()

      assert.equal(put(), "changed term: Order\nWritten.\n")
      assert.equal(read(worktree, GLOSSARY), inFile(START.replace(ORDER, () => "**Order**:\nWhat was $& bought.\n")))
    })

  test("a removed term goes with its empty line, and one that is not there is no change", () => {
    terms("removed: **Order**\n\nremoved: **Unknown**\n")
    note()

    assert.equal(put(), "removed term: Order\nWritten.\n")
    assert.equal(read(worktree, GLOSSARY), START.replace(`${ORDER}\n`, ""))
  })

  test("a definition whose line starts with a bold term is written whole, new and changed", () => {
    terms("## Sales\n\n**Draft order**:\n**Order** that is not sent yet.\n_Avoid_: cart\n")
    put()
    assert.ok(read(worktree, GLOSSARY).includes("**Draft order**:\n**Order** that is not sent yet.\n_Avoid_: cart\n"))

    terms("## Sales\n\n**Draft order**:\n**Order** that waits.\n")
    assert.equal(put(), "changed term: Draft order\nWritten.\n")
    assert.ok(read(worktree, GLOSSARY).includes("**Draft order**:\n**Order** that waits.\n\n## People"))
  })

  test("a `removed:` line right under an entry is not part of its text", () => {
    terms("## Sales\n\n**Refund**:\nMoney back.\nremoved: **Invoice**\n")
    note()

    assert.equal(put(), "added term: Refund\nremoved term: Invoice\nWritten.\n")
    assert.doesNotMatch(read(worktree, GLOSSARY), /removed:/)
  })

  test("without a glossary and without a rules folder both are created", () => {
    setup({})
    terms("## Sales\n\n**Refund**:\nMoney back.\n")
    write(feature, "rules/keep-it-simple.md", SIMPLE)
    write(feature, "rules/REJECTED.md", REJECTS)

    put()

    assert.equal(read(worktree, GLOSSARY), "# Glossary\n\n## Sales\n\n**Refund**:\nMoney back.\n")
    assert.equal(read(worktree, RULE), SIMPLE)
    assert.equal(read(worktree, REJECTED), REJECTS)
  })
})

describe("rules and rejected candidates", () => {
  test("a new rule is written as a whole file", () => {
    write(feature, "rules/be-kind.md", "# Be kind\n\nAlways.\n" + LISTS)

    assert.equal(put(), "added rule: Be kind\nWritten.\n")
    assert.equal(read(worktree, "docs/rules/be-kind.md"), "# Be kind\n\nAlways.\n" + LISTS)
  })

  test("a reworded rule keeps the lists of the branch", () => {
    const grown = LISTS.replace("- None", "- Rush order (SALE-2): it is rare")
    const from = '\n## Comes from\n\n- "just overkill" (F-1)\n'
    write(feature, "rules/keep-it-simple.md", "# Keep it simple\n\nThe simpler one is taken.\n" + from + LISTS)
    note()
    write(worktree, RULE, SIMPLE + grown)

    assert.equal(put(), "changed rule: Keep it simple\nWritten.\n")
    assert.equal(read(worktree, RULE), "# Keep it simple\n\nThe simpler one is taken.\n" + from + grown)
    assert.equal(put(), NOTHING)
  })

  for (const text of ["Removed.", "Replaced by: Be kind"])
    test(`a rule marked '${text}' loses its file`, () => {
      write(feature, "rules/keep-it-simple.md", `# Keep it simple\n\n${text}\n`)
      note()

      assert.equal(put(), "removed rule: Keep it simple\nWritten.\n")
      assert.equal(existsSync(join(worktree, RULE)), false)
    })

  test("a rejected candidate is added once, whatever its date, and `removed:` takes it out", () => {
    write(feature, "rules/REJECTED.md", "- Sell more. (2026-12-24)\n- Sell (much) less. (2026-12-24)\n")
    assert.equal(put(), "added rejected candidate: Sell (much) less.\nWritten.\n")
    assert.equal(read(worktree, REJECTED), REJECTS + "- Sell (much) less. (2026-12-24)\n")

    write(feature, "rules/REJECTED.md", "removed: Sell more.\n")
    assert.equal(put(), "removed rejected candidate: Sell more.\nWritten.\n")
    assert.equal(read(worktree, REJECTED), "# Rejected rule candidates\n\n- Sell (much) less. (2026-12-24)\n")
  })
})

describe("what stays", () => {
  test("what the feature folder does not name stays", () => {
    terms("## Sales\n\n**Refund**:\nMoney back.\n")
    write(worktree, "docs/rules/from-the-scan.md", "# From the scan\n\nText.\n")

    put()

    assert.equal(read(worktree, "docs/rules/from-the-scan.md"), "# From the scan\n\nText.\n")
    assert.equal(read(worktree, RULE), SIMPLE + LISTS)
    assert.ok(read(worktree, GLOSSARY).includes(ORDER))
  })

  test("a second run writes nothing", () => {
    terms(`## Sales\n\n**Refund**:\nMoney back.\n\n**Order**:\nNew.\n\nremoved: **Invoice**\n`)
    write(feature, "rules/be-kind.md", "# Be kind\n\nAlways.\n")
    write(feature, "rules/REJECTED.md", "- Sell less. (2026-12-24)\n")
    note()
    put()
    const before = snapshot()

    assert.equal(put(), NOTHING)
    assert.deepEqual(snapshot(), before)
  })

  test("without terms.md and rules/ there is nothing to write and no record is made", () => {
    note()
    assert.equal(put(), NOTHING)
    assert.equal(existsSync(join(feature, RECORD)), false)
  })

  test("the normal folder is never written", () => {
    write(normal, GLOSSARY, START + "\nmy own note\n")
    terms("## Sales\n\n**Refund**:\nMoney back.\n")
    note()
    put()

    assert.equal(read(normal, GLOSSARY), START + "\nmy own note\n")
  })
})

describe("two features change the same", () => {
  const OURS = "**Order**:\nWhat we say.\n"
  const THEIRS = "**Order**:\nWhat they say.\n"
  const change = (text = OURS) => terms(`## Sales\n\n${text}`)
  const other = (text: string) => write(worktree, GLOSSARY, START.replace(`${ORDER}\n`, text && `${text}\n`))

  test("an item changed again after it was written replaces the feature's own earlier text", () => {
    change()
    note()
    put()
    change("**Order**:\nWhat we say now.\n")

    assert.equal(put(), "changed term: Order\nWritten.\n")
    terms("removed: **Order**\n")
    assert.equal(put(), "removed term: Order\nWritten.\n")
  })

  test("on a new branch from the old base everything is written again without a conflict", () => {
    change()
    write(feature, "rules/keep-it-simple.md", "# Keep it simple\n\nReworded.\n")
    note()
    const first = put()
    git(normal, "worktree", "remove", "--force", worktree)
    git(normal, "worktree", "add", "-q", "-b", "feature/f1-2", worktree)

    assert.equal(put(), first)
  })

  test("another feature changed the same term: nothing at all is written", () => {
    change()
    write(feature, "rules/be-kind.md", "# Be kind\n\nAlways.\n")
    note()
    other(THEIRS)

    assert.equal(clash(), `conflict: term Order\nbefore:\n${ORDER}on the branch:\n${THEIRS}in the feature folder:\n${OURS}`)
  })

  test("the same for a rule, for a removal of what another feature changed, and for a change of what another feature removed", () => {
    write(feature, "rules/keep-it-simple.md", "# Keep it simple\n\nOurs.\n")
    note()
    write(worktree, RULE, "# Keep it simple\n\nTheirs.\n" + LISTS)
    assert.match(clash(), /^conflict: rule Keep it simple\n/)

    setup()
    terms("removed: **Order**\n")
    note()
    other(THEIRS)
    assert.match(clash(), /in the feature folder:\n\(removed\)\n$/)

    setup()
    change()
    note()
    other("")
    assert.match(clash(), /on the branch:\n\(not there\)\n/)
  })

  test("--joined writes the feature folder's text, and the next run writes nothing", () => {
    change()
    note()
    other(THEIRS)
    change("**Order**:\nWhat we and they say.\n")

    assert.equal(put("--joined", "Order"), "changed term: Order\nWritten.\n")
    assert.ok(read(worktree, GLOSSARY).includes("What we and they say."))
    assert.equal(put(), NOTHING)
  })

  test("another feature made the same change: no conflict, nothing to write, and it can be changed again", () => {
    change()
    note()
    other(OURS)
    assert.equal(put(), NOTHING)
    change("**Order**:\nLater.\n")

    assert.equal(put(), "changed term: Order\nWritten.\n")
  })

  test("without a record a changed term is a conflict, a term the branch lacks is added", () => {
    change()
    assert.match(clash(), /before:\n\(not known\)\n/)
    terms("## Sales\n\n**Refund**:\nMoney back.\n")
    assert.equal(put(), "added term: Refund\nWritten.\n")
  })

  test("note reads the commit, not the PM's uncommitted change, and never replaces an entry", () => {
    write(normal, GLOSSARY, START.replace(ORDER, "**Order**:\nBy hand.\n"))
    change()
    note()
    write(normal, GLOSSARY, START.replace(ORDER, THEIRS))
    commit(normal)
    note()

    assert.deepEqual(JSON.parse(read(feature, RECORD)), { "term Order": [ORDER.trim()] })
  })
})

test("a wrong call prints the usage, exit 2, and writes nothing", () => {
  terms("## Sales\n\n**Refund**:\nMoney back.\n")
  const before = snapshot()
  for (const args of [[], ["copy", feature, worktree], ["write", feature], ["write", feature, join(root, "none")], ["note", join(root, "none"), normal], ["write", feature, worktree, "--joined"], ["write", feature, worktree, "--joined", "Unknown"], ["write", feature, worktree, "--force"]]) {
    const { status, stderr } = call(...args)
    assert.equal(status, 2, args.join(" "))
    assert.match(stderr, /Usage: node scripts\/feature-knowledge\.ts/)
  }
  assert.deepEqual(snapshot(), before)
  rmSync(root, { recursive: true, force: true })
})
