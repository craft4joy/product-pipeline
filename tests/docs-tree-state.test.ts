import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { beforeEach, describe, test } from "node:test"
import { parseChange } from "../scripts/change.ts"
import { mergeChange } from "../scripts/merge-change.ts"

const FIXTURES = join(import.meta.dirname, "fixtures")
const SAMPLE = join(FIXTURES, "tree", "docs", "behaviour")
const SCRIPT = join(import.meta.dirname, "..", "scripts", "docs-tree-state.ts")
const TEXT = readFileSync(join(FIXTURES, "feature", "change.md"), "utf8")

let repo: string
let tree: string
let feature: string

const git = (...args: string[]): string => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" })

function commit(message: string): void {
  git("add", "-A")
  git("commit", "-q", "--allow-empty", "-m", message)
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "pp-repo-"))
  tree = join(repo, "docs", "behaviour")
  feature = mkdtempSync(join(tmpdir(), "pp-feature-"))
  git("init", "-q", "-b", "main")
  for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"], ["core.hooksPath", ".git/hooks"]])
    git("config", key, value)
  cpSync(SAMPLE, tree, { recursive: true })
  write(TEXT)
  commit("start")
})

/** Saves the feature's change.md. */
const write = (text: string): void => writeFileSync(join(feature, "change.md"), text)

/** Merges the feature's change into the docs tree of the working copy, as the check does. */
const merge = () => mergeChange(parseChange(readFileSync(join(feature, "change.md"), "utf8")), tree, feature)

/** The fixture's change with one text replaced. */
function changed(from: string | RegExp, to: string, text = TEXT): string {
  const result = text.replace(from, to)
  assert.notEqual(result, text)
  return result
}

/** Changes a document as another feature would. */
function edit(file: string, from: string, to: string): void {
  writeFileSync(join(tree, file), changed(from, to, readFileSync(join(tree, file), "utf8")))
}

const run = (...args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" })

/** The command's output for a ref; it succeeds for both answers. */
function state(ref = "main", ...flags: string[]): string {
  const { status, stdout, stderr } = run(feature, repo, ref, ...flags)
  assert.equal(status, 0, stderr)
  return stdout
}

const WRITTEN = "written\n"
const NOT_WRITTEN = "not written\n"

describe("is the docs tree written", () => {
  test("a branch whose tip holds the change is written", () => {
    git("switch", "-q", "-c", "feature")
    merge()
    commit("docs tree")
    git("switch", "-q", "main")

    assert.equal(state("feature"), WRITTEN)
    assert.equal(state("main"), NOT_WRITTEN)
  })

  test("a branch that holds the version before the last round is not written", () => {
    merge()
    commit("docs tree")

    write(changed("each with why.", "each with its reason."))

    assert.equal(state(), NOT_WRITTEN)
  })

  test("a behaviour left over from the version before makes it not written", () => {
    merge()
    commit("docs tree")

    write(changed(/### REV-1[\s\S]*?(?=## MODIFIED)/, ""))

    assert.equal(state(), NOT_WRITTEN)
    merge()
    commit("docs tree again")
    assert.equal(state(), WRITTEN)
  })

  test("a modification that the last round dropped makes it not written", () => {
    merge()
    commit("docs tree")

    write(changed(/## MODIFIED[\s\S]*?(?=## REMOVED)/, ""))

    assert.equal(state(), NOT_WRITTEN)
    merge()
    commit("docs tree again")
    assert.equal(state(), WRITTEN)
  })

  test("a removal that the last round dropped makes it not written", () => {
    merge()
    commit("docs tree")

    write(changed(/## REMOVED[\s\S]*/, ""))

    assert.equal(state(), NOT_WRITTEN)
    merge()
    commit("docs tree again")
    assert.equal(state(), WRITTEN)
  })

  test("a followed entry that the change removes or drops makes it not written while the tree holds it", () => {
    edit("spec-generation.md", "never from the chat.", "never from the chat.\nFollows: Folder first")
    const removing = changed("never from the chat, also in a new session.", "never from the chat.\nRemoves: Follows: Folder first")
    write(removing)
    commit("entry followed")
    assert.equal(state(), NOT_WRITTEN)
    merge()
    commit("docs tree")
    assert.equal(state(), WRITTEN)

    const added = "when it lived only in the chat."
    write(changed(added, `${added}\nFollows: One place`, removing))
    merge()
    commit("docs tree with an entry")
    assert.equal(state(), WRITTEN)

    write(removing)
    assert.equal(state(), NOT_WRITTEN)
  })

  test("an entry followed only since the merge leaves it written", () => {
    merge()
    edit("ai-review.md", "would matter.", "would matter.\nFollows: One place")
    commit("docs tree")

    assert.equal(state(), WRITTEN)
  })

  test("on the base branch a change that a later feature changed again still counts as written, with --history", () => {
    git("switch", "-q", "-c", "feature")
    merge()
    commit("docs tree")
    git("switch", "-q", "main")
    git("merge", "-q", "--no-ff", "-m", "merge feature", "feature")
    edit("spec-generation.md", "also in a new session", "also tomorrow")
    commit("later feature")

    // With the record a merge would keep the later text; without one only the history shows the change
    assert.equal(state(), WRITTEN)
    rmSync(join(feature, "merge-record.json"))
    assert.equal(state(), NOT_WRITTEN)
    assert.equal(state("main", "--history"), WRITTEN)
  })

  test("with --history a state that only a commit inside a merged branch had does not count", () => {
    git("switch", "-q", "-c", "feature")
    merge()
    commit("docs tree")
    git("revert", "--no-edit", "HEAD")
    git("switch", "-q", "main")
    commit("main moves on")
    git("merge", "-q", "--no-ff", "-m", "merge feature", "feature")

    assert.equal(state("main", "--history"), NOT_WRITTEN)
  })

  test("a removal does not count in a commit from before the behaviour was added", () => {
    write("# Change: removal only\n\n## REMOVED\n\n### SPEC-9 Added later\n")
    edit("spec-generation.md", "### SPEC-2", "### SPEC-9 Added later\nText.\n\n### SPEC-2")
    commit("the behaviour is added")

    assert.equal(state("main", "--history"), NOT_WRITTEN)
    merge()
    commit("docs tree")
    assert.equal(state(), WRITTEN)
  })

  test("a ref without a docs tree is not written", () => {
    write("# Change: nothing\n")
    assert.equal(state(), WRITTEN)
    rmSync(join(repo, "docs"), { recursive: true })
    commit("no docs tree")

    assert.equal(state(), NOT_WRITTEN)
  })

  const NOTHING = "# Change: x\n\nNo behaviour changes.\n"

  test("a change that says that no behaviour changes is written, with and without a docs tree", () => {
    write(NOTHING)
    assert.equal(state(), WRITTEN)
    rmSync(join(repo, "docs"), { recursive: true })
    commit("no docs tree")

    assert.equal(state(), WRITTEN)
    assert.equal(state("main", "--history"), WRITTEN)
  })

  test("a round that changes no behaviour any more is not written while the tip holds the earlier change", () => {
    merge()
    commit("docs tree")
    write(NOTHING)

    // The commits from before the feature hold nothing of it either, which says nothing about this round
    assert.equal(state(), NOT_WRITTEN)
    assert.equal(state("main", "--history"), NOT_WRITTEN)
    merge()
    commit("docs tree again")
    assert.equal(state("main", "--history"), WRITTEN)
  })

  /** Runs the merge as a command, as the check does, and returns what it printed. */
  const mergeCommand = () => execFileSync(process.execPath, [join(SCRIPT, "..", "merge-change.ts"), feature, tree], { encoding: "utf8" })

  test("a branch is written after a merge that kept another feature's text", () => {
    git("switch", "-q", "-c", "feature")
    merge()
    edit("spec-generation.md", "also in a new session", "also tomorrow")
    edit("spec-generation.md", "each with why.", "each with its reason.")
    commit("docs tree, then another feature")

    const output = mergeCommand()
    commit("docs tree again")

    assert.match(output, /^kept: SPEC-1 .*\nkept: SPEC-3 /)
    assert.equal(state("feature"), WRITTEN)
  })

  test("a branch is written after a merge that kept another feature's removal", () => {
    merge()
    mergeChange(parseChange("# Change: other\n\n## REMOVED\n\n### REV-1 Builder check\n"), tree)
    commit("docs tree, then another feature")

    assert.match(mergeCommand(), /^kept: REV-1 /)
    commit("docs tree again")

    assert.equal(state(), WRITTEN)
  })

  const MODIFY_ONLY = TEXT.replace(/## ADDED[\s\S]*?(?=## MODIFIED)/, "").replace(/## REMOVED[\s\S]*/, "")

  for (const [name, text] of [["a change", TEXT], ["a change that only modifies behaviours", MODIFY_ONLY]])
    test(`a base branch without the feature is not written with a record in the feature folder: ${name}`, () => {
      write(text)
      git("switch", "-q", "-c", "feature")
      merge()
      commit("docs tree")
      git("switch", "-q", "main")

      assert.equal(state(), NOT_WRITTEN)
      assert.equal(state("main", "--history"), NOT_WRITTEN)
    })

  test("an older text in the history of a base branch without the feature does not count", () => {
    write(MODIFY_ONLY)
    edit("spec-generation.md", "never from the chat.", "never from the chat or memory.")
    commit("an earlier feature")
    git("switch", "-q", "-c", "feature")
    merge()
    commit("docs tree")

    assert.equal(state("main", "--history"), NOT_WRITTEN)
  })

  const ROUND_2 = {
    "changes a text": changed("each with why.", "each with its reason."),
    "drops an addition": changed(/### REV-1[\s\S]*?(?=## MODIFIED)/, ""),
    "drops a modification": changed(/## MODIFIED[\s\S]*?(?=## REMOVED)/, ""),
    "drops a removal": changed(/## REMOVED[\s\S]*/, ""),
  }

  for (const [name, round2] of Object.entries(ROUND_2))
    test(`a tip that holds the version before an uncommitted merge is not written, when the round ${name}`, () => {
      merge()
      commit("docs tree")
      write(round2)
      merge()

      assert.equal(state(), NOT_WRITTEN)
      assert.equal(state("main", "--history"), NOT_WRITTEN)
      commit("docs tree again")
      assert.equal(state(), WRITTEN)
    })

  test("a tip with an entry that the last round dropped is not written after an uncommitted merge", () => {
    write(changed("each with why.", "each with why.\nFollows: Folder first"))
    merge()
    commit("docs tree")
    write(TEXT)
    merge()

    assert.equal(state(), NOT_WRITTEN)
  })

  for (const [name, text, other] of [
    ["used the same new ID", "# Change: one addition\n\n## ADDED\n\n### SPEC-3 Ours\nOur text.\n", "## ADDED\n\n### SPEC-3 Theirs\nTheir text.\n"],
    ["changed the only behaviour this feature modifies", MODIFY_ONLY, "## MODIFIED\n\n### SPEC-1 Generate from the folder\nTheir text.\nReason: the broad picture got lost when it lived only in the chat.\nAdded value: a new session can pick up any feature.\n"],
  ])
    test(`a base branch without this feature, where another feature ${name}, is not written`, () => {
      write(text)
      git("switch", "-q", "-c", "feature")
      merge()
      commit("docs tree")
      git("switch", "-q", "main")
      mergeChange(parseChange(`# Change: other\n\n${other}`), tree)
      commit("another feature")

      assert.equal(state(), NOT_WRITTEN)
      assert.equal(state("main", "--history"), NOT_WRITTEN)
    })

  test("two behaviours with the same ID are both named, and nothing is written to disk", () => {
    merge()
    writeFileSync(join(tree, "zz-other.md"), "# Other\n\nCode: SPEC\n\n### SPEC-3 A twin\nAnother text.\n\n### SPEC-2 Second twin\nText.\n")
    commit("docs tree with twins")
    const record = readFileSync(join(feature, "merge-record.json"), "utf8")

    const output = state()

    assert.equal(
      output,
      'written\n' +
        'double: SPEC-2: "Never edited by hand" in spec-generation.md and "Second twin" in zz-other.md\n' +
        'double: SPEC-3: "Rejected alternatives in the spec" in spec-generation.md and "A twin" in zz-other.md\n',
    )
    assert.equal(git("status", "--porcelain"), "")
    assert.deepEqual(readdirSync(feature).sort(), ["change.md", "merge-record.json"])
    assert.equal(readFileSync(join(feature, "merge-record.json"), "utf8"), record)
  })

  test("the double lines describe the tip, also when an older commit holds the change", () => {
    merge()
    commit("docs tree")
    edit("spec-generation.md", "also in a new session", "also tomorrow")
    writeFileSync(join(tree, "zz-other.md"), "# Other\n\nCode: SPEC\n\n### SPEC-3 A twin\nAnother text.\n")
    commit("later feature")

    assert.match(state("main", "--history"), /^written\ndouble: SPEC-3: /)
  })

  test("wrong use and an unknown ref end with exit 2", () => {
    for (const args of [[feature, repo], [feature, repo, "main", "--histroy"], [feature, repo, "nope"], [repo, repo, "main"], [feature, feature, "main"]]) {
      const { status, stdout, stderr } = run(...args)
      assert.equal(status, 2, args.join(" "))
      assert.equal(stdout, "")
      assert.notEqual(stderr, "")
    }
  })
})

describe("the feature constitution", () => {
  const ORDER = "**Order**:\nWhat a customer buys.\n"
  const SIMPLE = "### Keep it simple\nThe simpler one is taken.\n"
  const file = (name: string) => join(repo, "docs", "constitution", name)
  function hold(name: string, text: string, level = "product"): void {
    mkdirSync(join(feature, "constitution", level), { recursive: true })
    writeFileSync(join(feature, "constitution", level, name), text)
  }
  const terms = (text: string) => hold("GLOSSARY.md", `# Glossary\n\n## Sales\n\n${text}`)
  const principles = (text: string, level?: string) => hold("CORE_PRINCIPLES.md", `# Core principles\n\n${text}`, level)
  const saveRecord = (values: object) => writeFileSync(join(feature, "constitution", "record.json"), JSON.stringify(values))
  function glossary(text: string, message = "glossary"): void {
    writeFileSync(file("GLOSSARY.md"), `# Shop\n\n## Sales\n\n${text}`)
    commit(message)
  }
  beforeEach(() => {
    mkdirSync(file(""))
    merge()
    commit("docs tree")
  })

  test("a feature folder without a constitution gives the same output as before", () => {
    assert.equal(state(), WRITTEN)
  })

  test("an entry, a term, a rejected candidate or an exception the branch lacks makes it not written, and is named", () => {
    terms(ORDER)
    principles(SIMPLE)
    hold("REJECTED.md", "- Sell more. (2026-12-24)\n")
    hold("EXCEPTIONS.md", "# Exceptions\n\n### Speak plainly\n- `src/a.ts`: a quote\n")
    assert.equal(state(), "not written\nmissing: core principle Keep it simple\nmissing: term Order\nmissing: rejected candidate Sell more.\nmissing: exception Speak plainly\n")

    for (const name of ["CORE_PRINCIPLES.md", "REJECTED.md", "EXCEPTIONS.md"]) cpSync(join(feature, "constitution", "product", name), file(name))
    glossary(ORDER)
    assert.equal(state(), WRITTEN)
  })

  test("a feature that changes no behaviour is written once its entries are, also without a docs tree", () => {
    rmSync(tree, { recursive: true })
    rmSync(join(feature, "merge-record.json"))
    commit("no docs tree")
    write("# Change: x\n\nNo behaviour changes.\n")
    principles(SIMPLE)
    assert.equal(state(), "not written\nmissing: core principle Keep it simple\n")

    mkdirSync(file(""), { recursive: true })
    cpSync(join(feature, "constitution", "product", "CORE_PRINCIPLES.md"), file("CORE_PRINCIPLES.md"))
    commit("principles")
    assert.equal(state(), WRITTEN)
  })

  test("a reworded and a removed entry count only once the branch has them so", () => {
    writeFileSync(file("CORE_PRINCIPLES.md"), `# Core principles\n\n${SIMPLE}\n### Old\nText.\n`)
    commit("principles")
    const reworded = SIMPLE.replace("simpler", "simplest")
    principles(`${reworded}\nremoved: **Old**\n`)
    assert.equal(state(), "not written\nmissing: core principle Keep it simple\nmissing: core principle Old\n")

    writeFileSync(file("CORE_PRINCIPLES.md"), `# Core principles\n\n${reworded}\n#### Generalises\n- One click (SALE-1)\n`)
    commit("reworded")
    assert.equal(state(), WRITTEN)
  })

  test("a global entry is never missing, one brought forward only after its text changed", () => {
    principles(SIMPLE, "global")
    assert.equal(state(), WRITTEN)

    principles("### Be kind\nAlways.\n")
    saveRecord({ forward: { "product core-principles/Be kind": "### Be kind\nAlways." } })
    assert.equal(state(), WRITTEN)
    principles("### Be kind\nNearly always.\n")
    assert.equal(state(), "not written\nmissing: core principle Be kind\n")
  })

  test("with --history a text another feature changed later still counts as written", () => {
    terms(ORDER)
    glossary(ORDER)
    glossary("**Order**:\nWhat they say.\n", "another feature")

    assert.equal(state("main", "--history"), WRITTEN)
    assert.equal(state(), "not written\nmissing: term Order\n")
  })

  test("with --history a term reworded back to its text from before the feature is missing while the base has the feature's own", () => {
    const NEW = "**Order**:\nWhat a customer pays for.\n"
    glossary(ORDER)
    glossary(NEW, "the feature")
    terms(ORDER)
    saveRecord({ known: { "glossary/Order": [ORDER.trim(), NEW.trim()] } })
    assert.equal(state("main", "--history"), "not written\nmissing: term Order\n")

    glossary("**Order**:\nWhat they say.\n", "another feature")
    assert.equal(state("main", "--history"), WRITTEN)
  })

  test("with --history a term brought forward and then taken back to its earlier text is missing", () => {
    const NEW = "**Order**:\nWhat a customer pays for.\n"
    glossary(ORDER)
    glossary(NEW, "brought forward")
    terms(ORDER)
    saveRecord({ known: { "glossary/Order": [ORDER.trim()] }, forward: { "product glossary/Order": NEW.trim() } })
    assert.equal(state("main", "--history"), "not written\nmissing: term Order\n")
  })

  test("with --history a text the feature wrote earlier and somebody put back later counts as written", () => {
    const [FIRST, SECOND] = ["First.", "Second."].map((text) => `**Order**:\n${text}\n`)
    for (const text of [ORDER, FIRST, SECOND, FIRST]) glossary(text)
    terms(SECOND)
    saveRecord({ known: { "glossary/Order": [ORDER, FIRST, SECOND].map((text) => text.trim()) } })
    assert.equal(state("main", "--history"), WRITTEN)
    terms("**Order**:\nThird.\n")
    assert.equal(state("main", "--history"), "not written\nmissing: term Order\n")
  })

  test("with --history a removed term counts only when it was there and went", () => {
    terms("removed: **Order**\n")
    assert.equal(state("main", "--history"), WRITTEN)

    glossary("")
    glossary(ORDER)
    assert.equal(state("main", "--history"), "not written\nmissing: term Order\n")

    glossary("", "removed")
    glossary(ORDER, "added again by another feature")
    assert.equal(state("main", "--history"), WRITTEN)
  })
})
