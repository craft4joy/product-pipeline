import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, join } from "node:path"
import { beforeEach, describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "move-glossary.ts")
const FILE = join("docs", "GLOSSARY.md")

const entry = (term: string): string => `**${term}**:\nWhat ${term} means.\n`
const glossary = (...terms: string[]): string => ["# Product\n", "## Language\n", ...terms.map(entry)].join("\n")
const START = glossary("Order", "Invoice", "Customer")
/** START with a new term at its end. */
const ADDED = glossary("Order", "Invoice", "Customer", "Refund")

let normal: string
let worktree: string

const git = (dir: string, ...args: string[]): string => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" })
const read = (dir: string, file = FILE): string => readFileSync(join(dir, file), "utf8")
const write = (dir: string, text: string, file = FILE): void => writeFileSync(join(dir, file), text)
const status = (dir: string): string => git(dir, "status", "--porcelain", "--untracked-files=all")

function commit(dir: string): void {
  git(dir, "add", "-A")
  git(dir, "commit", "-q", "--allow-empty", "-m", "change")
}

/** A normal folder on `main` and a worktree on the feature's branch; without `start`, no glossary was ever committed. */
function setup(start: string | null = START): void {
  const root = mkdtempSync(join(tmpdir(), "pp-glossary-"))
  normal = join(root, "normal")
  worktree = join(root, "worktree")
  mkdirSync(join(normal, "docs"), { recursive: true })
  git(normal, "init", "-q", "-b", "main")
  for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"], ["core.hooksPath", ".git/hooks"]])
    git(normal, "config", key, value)
  write(normal, "other\n", "other.md")
  if (start !== null) write(normal, start)
  commit(normal)
  git(normal, "worktree", "add", "-q", "-b", "feature/f1", worktree)
  mkdirSync(join(worktree, "docs"), { recursive: true })
}

const run = (command: string, env = process.env) => spawnSync(process.execPath, [SCRIPT, command, normal, worktree], { encoding: "utf8", env })

/** Runs the command while the PM saves `text` in the normal folder, just before the first git call that names `call`. */
function runWhileSaving(command: string, call: string, text: string, onlyWhenGone = false) {
  const bin = mkdtempSync(join(tmpdir(), "pp-shim-"))
  const real = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim()
  const [saved, file, done] = [join(bin, "text"), join(normal, FILE), join(bin, "done")]
  writeFileSync(saved, text)
  const when = `[ ! -e '${done}' ]${onlyWhenGone ? ` && [ ! -e '${file}' ]` : ""}`
  writeFileSync(join(bin, "git"), `#!/bin/sh\ncase "$*" in *'${call}'*) if ${when}; then cp '${saved}' '${file}'; : > '${done}'; fi;; esac\nexec '${real}' "$@"\n`)
  chmodSync(join(bin, "git"), 0o755)
  const result = run(command, { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}` })
  assert.ok(existsSync(done), `no git call names ${call}`)
  return result
}

const backupPath = (name = "move-glossary-backup.md"): string => join(normal, ".git", name)

/** `clear` succeeds and names the backup of what it took out. */
function clears(backup = backupPath()): void {
  succeeds("clear", `cleared\nbackup: ${backup}`)
}

function succeeds(command: string, output: string): void {
  const { status, stdout, stderr } = run(command)
  assert.equal(status, 0, stderr + stdout)
  assert.equal(stdout, `${output}\n`)
}

/** The command exits 1, says why, and leaves both folders as they were. */
function refuses(command: string, why: RegExp): string {
  const state = () => [normal, worktree].map((dir) => [status(dir), existsSync(join(dir, FILE)) ? read(dir) : null, git(dir, "ls-files", "-s")])
  const before = state()
  const { status: code, stdout } = run(command)
  assert.equal(code, 1, stdout)
  assert.match(stdout, why)
  assert.deepEqual(state(), before)
  return stdout
}

describe("move the glossary's uncommitted changes", () => {
  beforeEach(() => setup())

  test("a new term is on the branch after copy, and no longer uncommitted in the normal folder after the commit and clear", () => {
    write(normal, ADDED)

    succeeds("copy", "copied")
    assert.equal(read(worktree), ADDED)
    assert.equal(read(normal), ADDED)
    commit(worktree)
    clears()

    assert.equal(read(normal), START)
    assert.equal(status(normal), "")
    assert.equal(git(worktree, "show", "HEAD:docs/GLOSSARY.md"), ADDED)
  })

  test("staged changes move too", () => {
    write(normal, ADDED)
    git(normal, "add", FILE)

    succeeds("copy", "copied")
    commit(worktree)
    clears()

    assert.equal(read(worktree), ADDED)
    assert.equal(status(normal), "")
  })

  test("a glossary that was never committed moves too", () => {
    for (const staged of [false, true]) {
      setup(null)
      write(normal, ADDED)
      if (staged) git(normal, "add", FILE)

      succeeds("copy", "copied")
      assert.equal(read(worktree), ADDED)
      commit(worktree)
      clears()

      assert.equal(existsSync(join(normal, FILE)), false)
      assert.equal(status(normal), "")
    }
  })

  test("the branch keeps its own glossary changes, also when the two folders are on different commits", () => {
    const onBranch = START.replace("What Order means.", "What an order is on the branch.")
    write(worktree, onBranch)
    commit(worktree)
    write(normal, "newer\n", "other.md")
    commit(normal)
    write(normal, ADDED)

    succeeds("copy", "copied")

    assert.equal(read(worktree), `${onBranch}\n${entry("Refund")}`)
  })

  test("clear does nothing while the worktree's glossary is not committed", () => {
    write(normal, ADDED)
    succeeds("copy", "copied")

    refuses("clear", /not committed/)
  })

  test("clear does nothing when the copied terms were taken out of the worktree again", () => {
    write(normal, ADDED)
    succeeds("copy", "copied")
    write(worktree, START)

    refuses("clear", /not committed/)
  })

  test("clear before any copy changes nothing and says so", () => {
    write(normal, ADDED)

    refuses("clear", /copy has not run/)
  })

  test("an edit made after copy keeps everything uncommitted in the normal folder, and clear says so", () => {
    write(normal, ADDED)
    succeeds("copy", "copied")
    commit(worktree)
    write(normal, `${ADDED}\n${entry("Voucher")}`)

    refuses("clear", /changed since copy/)
  })

  test("a staged version that differs from the file and from HEAD stays", () => {
    write(normal, `${ADDED}\n${entry("Voucher")}`)
    git(normal, "add", FILE)
    write(normal, ADDED)
    succeeds("copy", "copied")
    commit(worktree)

    refuses("clear", /staged/)
  })

  test("copy run a second time doubles nothing, before and after the commit, and clear still works", () => {
    write(normal, ADDED)
    succeeds("copy", "copied")
    succeeds("copy", "copied")
    assert.equal(read(worktree), ADDED)
    commit(worktree)
    succeeds("copy", "copied")
    assert.equal(read(worktree), ADDED)
    assert.equal(status(worktree), "")

    clears()
    assert.equal(status(normal), "")
  })

  test("terms the branch holds before the first copy are cleared without a commit", () => {
    write(worktree, ADDED)
    commit(worktree)
    write(normal, ADDED)

    succeeds("copy", "copied")
    clears()

    assert.equal(status(normal), "")
  })

  test("nothing to move", () => {
    succeeds("copy", "nothing to move")
    refuses("clear", /copy has not run/)
  })

  test("a deleted glossary is not moved", () => {
    rmSync(join(normal, FILE))

    refuses("copy", /deleted/)
  })

  test("a conflict leaves both glossaries as they were and exits 1", () => {
    write(worktree, START.replace("What Customer means.", "A buyer, says the branch."))
    commit(worktree)
    write(normal, ADDED.replace("What Customer means.", "A buyer, says the PM.").replace(entry("Invoice") + "\n", ""))

    const printed = refuses("copy", /conflict/)
    const [output, diff] = printed.split("diff --git")

    assert.ok(diff.includes("-What Customer means.\n+A buyer, says the PM."), printed)
    assert.ok(output.includes("**Customer**:\nA buyer, says the PM."), output)
    assert.ok(output.includes(entry("Refund")), output)
    assert.ok(output.includes("removed: Invoice"), output)
    assert.doesNotMatch(output, /Order/)
  })

  test("after a conflict, clear waits for the terms written by hand and committed", () => {
    write(worktree, START.replace("What Customer means.", "A buyer, says the branch."))
    commit(worktree)
    write(normal, START.replace("What Customer means.", "A buyer, says the PM."))
    refuses("copy", /conflict/)
    refuses("clear", /not committed/)

    write(worktree, START.replace("What Customer means.", "A buyer, says both."))
    commit(worktree)
    refuses("copy", /conflict/)
    clears()

    assert.equal(status(normal), "")
  })

  test("an edit saved while copy runs is not cleared", () => {
    write(normal, ADDED)
    const later = `${ADDED}\n${entry("Voucher")}`

    const { status: code, stdout } = runWhileSaving("copy", "merge-file", later)
    assert.equal(code, 0, stdout)
    commit(worktree)

    refuses("clear", /changed since copy/)
    assert.equal(read(normal), later)
  })

  test("an edit saved while clear runs stays", () => {
    write(normal, ADDED)
    succeeds("copy", "copied")
    commit(worktree)
    const later = `${ADDED}\n${entry("Voucher")}`

    const { status: code, stdout } = runWhileSaving("clear", "status --porcelain", later)

    assert.equal(code, 1, stdout)
    assert.match(stdout, /changed since copy/)
    assert.equal(read(normal), later)
    assert.deepEqual(readdirSync(join(normal, "docs")), ["GLOSSARY.md"])
  })

  test("a file saved after clear moved the glossary aside is not overwritten", () => {
    for (const start of [START, null]) {
      setup(start)
      write(normal, ADDED)
      succeeds("copy", "copied")
      commit(worktree)
      const later = `${ADDED}\n${entry("Voucher")}`

      const { status: code, stdout } = runWhileSaving("clear", "hash-object", later, true)

      assert.equal(code, 1, stdout)
      assert.ok(stdout.includes(backupPath()), stdout)
      assert.equal(read(normal), later)
      assert.equal(readFileSync(backupPath(), "utf8"), ADDED)
      assert.deepEqual(readdirSync(join(normal, "docs")), ["GLOSSARY.md"])
    }
  })

  test("another glossary commit does not stand for the terms", () => {
    write(normal, ADDED)
    succeeds("copy", "copied")
    write(worktree, START.replace("# Product", "# The product"))
    commit(worktree)

    refuses("clear", /not committed/)
  })

  test("after a conflict, every added term is in the commit and every removed one is gone", () => {
    write(worktree, START.replace("What Customer means.", "A buyer, says the branch."))
    commit(worktree)
    write(normal, ADDED.replace("What Customer means.", "A buyer, says the PM.").replace(entry("Invoice") + "\n", ""))
    refuses("copy", /conflict/)

    write(worktree, START.replace("What Customer means.", "A buyer, says both."))
    commit(worktree)
    refuses("clear", /not committed.*Refund, Invoice/)

    write(worktree, ADDED.replace("What Customer means.", "A buyer, says both.").replace(entry("Invoice") + "\n", ""))
    commit(worktree)
    clears()
  })

  test("after a conflict, another glossary commit does not stand for a changed definition", () => {
    write(worktree, START.replace("What Customer means.", "A buyer, says the branch."))
    commit(worktree)
    write(normal, START.replace("What Customer means.", "A buyer, says the PM."))
    refuses("copy", /conflict/)
    write(worktree, read(worktree).replace("# Product", "# The product"))
    commit(worktree)

    refuses("clear", /not committed.*Customer/)
  })

  test("the conflict output holds the whole change, also with Windows line ends", () => {
    const windows = (text: string): string => text.replaceAll("\n", "\r\n")
    write(worktree, windows(START.replace("What Customer means.", "A buyer, says the branch.")))
    commit(worktree)
    const mine = START.replace("## Language", "New intro prose.\n\n## Language").replace("What Customer means.", "A buyer.\nSecond line.\n\nSecond paragraph.")
    write(normal, windows(mine))

    const [terms, diff] = refuses("copy", /conflict/).replaceAll("\r", "").split("diff --git")

    assert.ok(terms.includes("**Customer**:\nA buyer.\nSecond line."), terms)
    for (const line of ["+New intro prose.", "+A buyer.", "+Second line.", "+Second paragraph."]) assert.ok(diff.includes(line), diff)
  })

  test("the backup holds what clear took out, and an older backup stays", () => {
    write(normal, ADDED)
    succeeds("copy", "copied")
    commit(worktree)
    clears()
    const second = START.replace("What Order means.", "What an order is now.")
    write(normal, second)
    succeeds("copy", "copied")
    commit(worktree)
    clears(backupPath("move-glossary-backup-2.md"))

    assert.equal(readFileSync(backupPath(), "utf8"), ADDED)
    assert.equal(readFileSync(backupPath("move-glossary-backup-2.md"), "utf8"), second)
  })

  test("after a conflict, another glossary commit does not stand for a term the branch added differently", () => {
    write(worktree, `${START}\n**Refund**:\nThe branch's meaning.\n`)
    commit(worktree)
    write(normal, ADDED)
    refuses("copy", /conflict/)
    write(worktree, read(worktree).replace("# Product", "# The product"))
    commit(worktree)

    refuses("clear", /not committed.*Refund/)

    write(worktree, read(worktree).replace("The branch's meaning.", "Both meanings."))
    commit(worktree)
    clears()
  })

  test("copy and clear change nothing while an interrupted clear's file is left over, and name it", () => {
    for (const start of [START, null]) {
      setup(start)
      write(normal, ADDED)
      succeeds("copy", "copied")
      commit(worktree)
      // As a clear killed between the move and the write leaves it
      const folder = join(normal, "docs", ".move-glossary-killed")
      mkdirSync(folder)
      renameSync(join(normal, FILE), join(folder, "GLOSSARY.md"))
      const record = join(normal, ".git", "worktrees", "worktree", "move-glossary")

      for (const command of ["copy", "clear"]) {
        const output = refuses(command, /holds the PM's glossary/)
        assert.ok(output.includes(join(folder, "GLOSSARY.md")), output)
        assert.ok(existsSync(record))
        assert.equal(readFileSync(join(folder, "GLOSSARY.md"), "utf8"), ADDED)
      }
    }
  })

  test("a failed index reset still reports cleared and the backup", () => {
    for (const start of [START, null]) {
      setup(start)
      write(normal, ADDED)
      git(normal, "add", FILE)
      succeeds("copy", "copied")
      commit(worktree)
      write(normal, "", join(".git", "index.lock"))

      const { status: code, stdout } = run("clear")

      assert.equal(code, 1, stdout)
      assert.ok(stdout.startsWith(`cleared\nbackup: ${backupPath()}\n`), stdout)
      assert.match(stdout, /index.*index\.lock/s)
      assert.equal(readFileSync(backupPath(), "utf8"), ADDED)
    }
  })

  test("other uncommitted files of the normal folder stay as they are", () => {
    write(normal, ADDED)
    write(normal, "edited\n", "other.md")
    write(normal, "staged\n", "staged.md")
    git(normal, "add", "staged.md")
    write(normal, "new\n", join("docs", "new.md"))
    const others = status(normal).replace(" M docs/GLOSSARY.md\n", "")

    succeeds("copy", "copied")
    commit(worktree)
    clears()

    assert.equal(status(normal), others)
    assert.equal(read(normal, "other.md"), "edited\n")
  })
})
