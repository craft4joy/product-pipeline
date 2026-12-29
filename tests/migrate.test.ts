import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { beforeEach, describe, test } from "node:test"
import { entriesOf, type Files, readCommit, removedOf, termsOf } from "../scripts/constitution-files.ts"
import { featureFiles, itemsIn, readConstitutionRecord, textIn } from "../scripts/constitution-items.ts"

const ROOT = join(import.meta.dirname, "..")
const SCRIPT = join(ROOT, "skills", "setup", "scripts", "migrate.ts")
const JOURNAL = "docs/agents/constitution-migration.json"
const MIGRATION = "constitution-migration"

const GLOSSARY = "# Shop\n\nThe terms of the shop.\n\n## Sales\n\n**Order**:\nWhat a buyer has paid for.\n_Avoid_: purchase, cart\n\n**Buyer**:\nWho places an **Order**.\n_Avoid_: customer\n"
const SIMPLE = "# Keep it simple\n\nA customer sees no parts for rare cases.\n\n## Generalises\n\n- One click (SALE-1): it is quick\n- No account (SALE-2): nobody wants one\n\n## Exceptions\n\n- None\n"
const ONCE = `# Ask once, never twice

What a buyer said once holds. See "Keep it simple".

## Comes from

- "never ask twice, Keep it simple" (F-9), about the address

## Generalises

- None

## Exceptions

- Rush order (SALE-3): it follows Keep it simple instead
`
const TESTS = "# Run the tests\n\nAll tests pass.\n\n## Comes from\n\n- \"always run them\" (F-9)\n\n## Generalises\n\n- None\n\n## Exceptions\n\n- None\n"
const REJECTED = "# Rejected rule candidates\n\n- Sell more. (2026-12-01)\n"
const SALES = `# Sales

Code: SALE

### SALE-1 One click
One click buys.
Follows: Keep it simple, Ask once, never twice

### SALE-2 No account
Nobody needs an account.
Follows: Keep it simple

### SALE-3 Rush order
It asks again.
Exception: Ask once, never twice: a rush order is rare

Retired: SALE-4
`
const OLD: Record<string, string | null> = {
  "docs/GLOSSARY.md": GLOSSARY,
  "docs/rules/keep-it-simple.md": SIMPLE,
  "docs/rules/ask-once.md": ONCE,
  "docs/rules/run-the-tests.md": TESTS,
  "docs/rules/REJECTED.md": REJECTED,
  "docs/behaviour/sales.md": SALES,
  "src/app.js": "one\ntwo\nthree\n",
}
const VOUCHER = "**Voucher**:\nWhat a buyer pays an **Order** with.\n"
const KIND = "# Be kind\n\nNo message blames the buyer.\n\n## Comes from\n\n- \"be nice\" (F-2)\n\n## Generalises\n\n- None\n\n## Exceptions\n\n- None\n"

let root: string
let workspace: string
let repo: string

const git = (dir: string, ...args: string[]): string => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
const read = (dir: string, file: string): string => readFileSync(join(dir, file), "utf8")
function put(dir: string, file: string, text: string): void {
  mkdirSync(dirname(join(dir, file)), { recursive: true })
  writeFileSync(join(dir, file), text)
}
/** Null deletes a file. */
function commit(dir: string, files: Record<string, string | null>): void {
  for (const [file, text] of Object.entries(files)) text === null ? rmSync(join(dir, file)) : put(dir, file, text)
  git(dir, "add", ".")
  git(dir, "commit", "-q", "--allow-empty", "-m", "change")
}
const feature = (id: string) => join(workspace, "features", "open", id)
const closed = () => join(workspace, "features", "closed", "F-9")

/** Every file and folder with its bytes, for "nothing changed". Git's own files count too. */
function snapshot(dir: string): Record<string, string> {
  const entries = readdirSync(dir, { recursive: true, withFileTypes: true })
  return Object.fromEntries(entries.map((entry) => [join(entry.parentPath, entry.name), entry.isFile() ? readFileSync(join(entry.parentPath, entry.name), "latin1") : ""]).sort())
}

function newWorkspace(old = OLD): void {
  root = mkdtempSync(join(tmpdir(), "pp migrate-"))
  workspace = join(root, "work space")
  repo = join(workspace, "repos", "app")
  mkdirSync(repo, { recursive: true })
  git(repo, "init", "-q", "-b", "main")
  for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"], ["core.hooksPath", ".git/hooks"], ["core.autocrlf", "false"], ["maintenance.auto", "false"], ["gc.auto", "0"]]) git(repo, "config", key, value)
  commit(repo, old)
  put(workspace, "pipeline.yaml", "repos:\n  - name: app\n    role: code-writing\n    docs-home: true\n")
  put(closed(), "terms.md", "# Terms\n\n**Order**:\nOld.\n")
  put(closed(), "rules/old.md", SIMPLE)
  put(closed(), "modules/a.md", "- Quick · Follows: Keep it simple\n")
}

/** An open feature that is still planned: a new term, a removed one, a new rule, a changed one and a replaced one. */
function planned(): void {
  const dir = feature("F-1")
  put(dir, "progress.md", "2026-12-20 spec generated, version 3\n")
  put(dir, "terms.md", `# Terms\n\n## Sales\n\n${VOUCHER}\nremoved: **Buyer**\n`)
  put(dir, "rules/be-quick.md", "# Be quick\n\nEvery purchase is quick.\n\n## Comes from\n\n- \"quick!\" (F-1)\n\n## Generalises\n\n- None\n\n## Exceptions\n\n- None\n")
  put(dir, "rules/keep-it-simple.md", SIMPLE.replace("rare cases", "rare or odd cases"))
  put(dir, "rules/run-the-tests.md", "# Run the tests\n\nReplaced by: Be quick\n")
  put(dir, "rules/REJECTED.md", "# Rejected rule candidates\n\n- Be slow. (2026-12-02)\nremoved: Sell more.\n")
  put(dir, "knowledge-record.json", `${JSON.stringify({ "term Voucher": [null], "term Buyer": ["**Buyer**:\nWho places an **Order**.\n_Avoid_: customer"], "rule be-quick.md": [null], "rule keep-it-simple.md": ["# Keep it simple\n\nA customer sees no parts for rare cases."], "rule run-the-tests.md": ["# Run the tests\n\nAll tests pass.\n\n## Comes from\n\n- \"always run them\" (F-9)"] }, null, 2)}\n`)
  put(dir, "modules/pay.md", "# Module: Pay\n\n- Vouchers count — AI's call · Follows: Keep it simple\n- The rule \"Keep it simple\" wins here\n- No account · Exception: Ask once, never twice: it is asked again\n")
  put(dir, "change.md", "# Change: Pay\n\nFeature: F-1\n\n## ADDED\n\n### SALE-5 Pay by voucher\nA voucher pays.\nFollows: Be quick\n\n## MODIFIED\n\n### SALE-2 No account\nNobody needs one.\nRemoves: Follows: Keep it simple\n")
  put(dir, "spec.md", "# Pay\n\n#### Pay by voucher (SALE-5) — added\n\nA voucher pays.\n\nFollows: Be quick\n\n#### Keep it simple at home (SALE-6) — added\n\nExample: Keep it simple.\n")
}

const TREE_OF_2 = SALES.replace("\nRetired:", "\n### SALE-7 Kind words\nNo message blames.\nFollows: Be kind, Keep it simple\n\nRetired:")
/** An open feature whose build is done on its branch, with its term, its rule and its behaviour. */
function built(): void {
  const dir = feature("F-2")
  const from = git(repo, "rev-parse", "HEAD")
  put(dir, "progress.md", "2026-12-20 build done\n")
  put(dir, "terms.md", "# Terms\n\n## Sales\n\n**Tone**:\nHow a message sounds.\n")
  put(dir, "rules/be-kind.md", KIND)
  put(dir, "modules/words.md", "- Kind · Follows: Be kind\n")
  put(dir, "change.md", "# Change: Words\n\nFeature: F-2\n\n## ADDED\n\n### SALE-7 Kind words\nNo message blames.\nFollows: Be kind, Keep it simple\n")
  put(dir, "build.md", `# SDD ledger\nWay: executing-plans\nRepo: app — branch feature/f2 — worktree /x — from main at ${from}\nTask 1: started — app at ${from}\nTask 1: complete (commits a..b)\n`)
  const behaviour = { id: "SALE-7", name: "Kind words", body: ["No message blames.", "Follows: Be kind, Keep it simple"] }
  put(dir, "merge-record.json", `${JSON.stringify({ touched: [{ id: "SALE-7", file: "sales.md", index: 3, merged: behaviour }], ruleEdits: [{ file: "keep-it-simple.md", index: 7, line: "- No account (SALE-2): nobody wants one" }] }, null, 2)}\n`)
  git(repo, "switch", "-q", "-c", "feature/f2")
  commit(repo, {
    "docs/GLOSSARY.md": `${GLOSSARY}\n**Tone**:\nHow a message sounds.\n`,
    "docs/rules/be-kind.md": KIND.replace("- None", "- Kind words (SALE-7)"),
    "docs/rules/keep-it-simple.md": SIMPLE.replace("- No account (SALE-2): nobody wants one\n", "- Kind words (SALE-7)\n"),
    "docs/behaviour/sales.md": TREE_OF_2,
    "src/words.js": "kind\n",
  })
  git(repo, "switch", "-q", "main")
}

const PLAN = {
  rules: [
    { id: "ask-once", part: "interaction-principles", group: "Controllability" },
    { id: "keep-it-simple", part: "core-principles", name: "Keep it plain", statement: "A buyer sees no parts for rare cases." },
    { id: "run-the-tests", part: "workflow", group: "Before every commit" },
  ] as Record<string, unknown>[],
  workflow: [{ name: "Raise the version", group: "Before the push", statement: "Raise it by one.", once: true }],
}
const OF_1 = [
  { id: "F-1/be-quick", part: "core-principles", statement: "Every order is quick." },
  { id: "F-1/keep-it-simple", part: "core-principles", name: "Keep it plain", statement: "A buyer sees no parts for rare or odd cases." },
]
const OF_2 = [{ id: "F-2/be-kind", part: "interaction-principles", group: "User engagement" }]
const plan = (...rules: Record<string, unknown>[]) => ({ ...PLAN, rules: [...PLAN.rules, ...rules] })
const FULL = plan(...OF_1, ...OF_2)

const call = (...args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" })
function attempt(given: unknown = FULL) {
  put(root, "plan.json", JSON.stringify(given))
  return call("apply", workspace, join(root, "plan.json"))
}
function apply(given: unknown = FULL): string[] {
  const { status, stdout, stderr } = attempt(given)
  assert.deepEqual([status, stderr], [0, ""])
  return stdout.trim().split("\n")
}
function list() {
  const { status, stdout, stderr } = call("list", workspace)
  assert.deepEqual([status, stderr], [0, ""])
  return JSON.parse(stdout)
}
/** It stops with these words and changes no byte anywhere. */
function assertStops(given: unknown, words: RegExp): void {
  put(root, "plan.json", JSON.stringify(given))
  const before = snapshot(root)
  const { status, stdout, stderr } = attempt(given)
  assert.deepEqual([status, stdout], [1, ""])
  assert.match(stderr, words)
  assert.deepEqual(snapshot(root), before)
}
function due(): string {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(ROOT, "scripts/constitution-check.ts"), "due", workspace], { encoding: "utf8" })
  assert.deepEqual([status, stderr], [0, ""])
  return stdout
}
const at = (ref: string): Files => readCommit(repo, ref)
const docsAt = (ref: string): string[] => [...readCommit(repo, ref, "docs").keys()].sort()
const show = (ref: string, file: string): string => execFileSync("git", ["-C", repo, "show", `${ref}:${file}`], { encoding: "utf8" })
const NO_OLD = (files: string[]) => assert.deepEqual(files.filter((file) => /^(GLOSSARY\.md|rules\/|terms\.md|knowledge-record\.json)/.test(file)), [])
const named = (files: Files, part: "core-principles" | "interaction-principles" | "workflow", name: string) => entriesOf(files, part).find((entry) => entry.name === name)

beforeEach(() => {
  newWorkspace()
  planned()
  built()
})

describe("list", () => {
  test("every rule of the product and of the open features, with what follows it and what names it", () => {
    const { rules, features, running } = list()

    assert.deepEqual(rules.map((rule: { id: string }) => rule.id), ["ask-once", "keep-it-simple", "run-the-tests", "F-1/be-quick", "F-1/keep-it-simple", "F-2/be-kind"])
    const simple = rules[1]
    assert.equal(simple.name, "Keep it simple")
    assert.equal(simple.statement, "A customer sees no parts for rare cases.")
    assert.deepEqual(simple.behaviours, ["One click (SALE-1)", "No account (SALE-2)"])
    assert.deepEqual(simple.namedIn, ["docs/behaviour/sales.md", "docs/rules/ask-once.md", "features/open/F-1/modules/pay.md", "features/open/F-1/change.md", "features/open/F-1/spec.md", "features/open/F-2/change.md"])
    assert.equal(rules[3].feature, "F-1")
    assert.deepEqual(rules[5].behaviours, ["Kind words (SALE-7)"])
    assert.deepEqual(features, [{ id: "F-1", pushed: false }, { id: "F-2", branch: "feature/f2", pushed: false }])
    assert.deepEqual(running, [])
  })

  test("the words that don't fit the glossary that counts for the rule: avoided ones, and terms that are gone", () => {
    commit(repo, { "docs/GLOSSARY.md": `${GLOSSARY}\n**Test**:\nA check.\n` })
    commit(repo, { "docs/GLOSSARY.md": GLOSSARY })

    assert.deepEqual(list().words, [
      { id: "keep-it-simple", word: "customer", use: "Buyer" },
      { id: "run-the-tests", word: "Test", use: "" },
      { id: "F-1/be-quick", word: "purchase", use: "Order" },
    ])
  })

  test("a build in which a task is begun, and an open round of changes, are running", () => {
    const build = read(feature("F-2"), "build.md")
    put(feature("F-2"), "build.md", `${build}Task 2: started — app at abc\nTask 2: Ruling: x\n`)
    put(feature("F-1"), "wanted-changes.md", "Round 1: open\nRound 1: built\nRound 2: yes\n")
    assert.deepEqual(list().running, ["F-1", "F-2"])

    put(feature("F-2"), "build.md", `${build}Task 2: started — app at abc\nTask 2: skipped — x\n`)
    put(feature("F-1"), "wanted-changes.md", "Round 1: open\nRound 1: not built\n")
    assert.deepEqual(list().running, [])
  })
})

describe("apply: the docs home", () => {
  test("each rule stands in exactly one part with its lists, and nothing is left in the old place", () => {
    const lines = apply()

    assert.equal(lines[0], `migrated: ${repo} ${MIGRATION}`)
    const files = at(MIGRATION)
    assert.deepEqual(docsAt(MIGRATION), ["behaviour/sales.md", "constitution/CORE_PRINCIPLES.md", "constitution/GLOSSARY.md", "constitution/INTERACTION_PRINCIPLES.md", "constitution/REJECTED.md", "constitution/WORKFLOW.md"])
    assert.equal(show(MIGRATION, "docs/constitution/GLOSSARY.md"), GLOSSARY)
    assert.equal(show(MIGRATION, "docs/constitution/REJECTED.md"), "# Rejected candidates\n\n- Sell more. (2026-12-01)\n")
    assert.equal(show(MIGRATION, "docs/constitution/CORE_PRINCIPLES.md"), "# Core principles\n\n### Keep it plain\nA buyer sees no parts for rare cases.\n\n#### Generalises\n- One click (SALE-1): it is quick\n- No account (SALE-2): nobody wants one\n")
    assert.deepEqual(entriesOf(files, "workflow").map(({ name, group, once }) => [name, group, once]), [["Run the tests", "Before every commit", false], ["Raise the version", "Before the push", true]])
    assert.doesNotMatch(show(MIGRATION, "docs/constitution/WORKFLOW.md"), /None/)
  })

  test("a new name stands in the docs tree and in the other entries, and the PM's words stay", () => {
    apply()

    assert.equal(show(MIGRATION, "docs/behaviour/sales.md"), SALES.replaceAll("Keep it simple", "Keep it plain"))
    const once = named(at(MIGRATION), "interaction-principles", "Ask once, never twice")!
    assert.equal(once.statement, 'What a buyer said once holds. See "Keep it plain".')
    assert.deepEqual(once.sections, { "Comes from": ['"never ask twice, Keep it simple" (F-9), about the address'], Generalises: [], Exceptions: ["Rush order (SALE-3): it follows Keep it plain instead"] })
  })

  test("the normal folder, its index and its uncommitted changes stay", () => {
    put(repo, "docs/GLOSSARY.md", `${GLOSSARY}\nmine\n`)
    put(repo, "src/app.js", "staged\n")
    git(repo, "add", "src/app.js")
    const before = [git(repo, "status", "--porcelain"), git(repo, "rev-parse", "HEAD"), git(repo, "branch", "--show-current")]

    const lines = apply()

    assert.deepEqual([git(repo, "status", "--porcelain"), git(repo, "rev-parse", "HEAD"), git(repo, "branch", "--show-current")], before)
    assert.equal(read(repo, "docs/GLOSSARY.md"), `${GLOSSARY}\nmine\n`)
    assert.ok(lines.includes(`not moved: ${repo}/docs/GLOSSARY.md has uncommitted changes`), lines.join("\n"))
    assert.equal(git(repo, "worktree", "list").split("\n").length, 1)
  })

  test("Windows line ends and text around the terms stay", () => {
    const windows = (text: string) => text.replaceAll("\n", "\r\n")
    newWorkspace(Object.fromEntries(Object.entries(OLD).map(([file, text]) => [file, windows(text!)])))

    apply(PLAN)

    assert.equal(show(MIGRATION, "docs/constitution/GLOSSARY.md"), windows(GLOSSARY))
    assert.equal(show(MIGRATION, "docs/behaviour/sales.md"), windows(SALES.replaceAll("Keep it simple", "Keep it plain")))
    assert.equal(named(at(MIGRATION), "workflow", "Run the tests")?.statement, "All tests pass.")
  })

  test("an old name in the entries: a changed statement that still has it, and a short one in a list, are named", () => {
    newWorkspace({ ...OLD, "docs/rules/stock-first.md": "# Stock first\n\nIt is shown.\n", "docs/rules/ask-once.md": ONCE.replace('See "Keep it simple".', 'As "Stock first" says.').replace("it follows Keep it simple instead", "Stock first is late") })

    const lines = apply({ ...PLAN, rules: [...PLAN.rules.slice(0, 1), { ...PLAN.rules[1], statement: "Stock first, then a buyer sees it." }, PLAN.rules[2], { id: "stock-first", part: "core-principles", name: "Stock leads" }] })

    const once = named(at(MIGRATION), "interaction-principles", "Ask once, never twice")!
    assert.equal(once.statement, 'What a buyer said once holds. As "Stock leads" says.')
    const place = (file: string, line: string) => `left: ${repo} ${MIGRATION}:docs/constitution/${file}:${show(MIGRATION, `docs/constitution/${file}`).split("\n").indexOf(line) + 1}: Stock first`
    assert.deepEqual(lines.filter((line) => line.startsWith("left:")), [place("CORE_PRINCIPLES.md", "Stock first, then a buyer sees it."), place("INTERACTION_PRINCIPLES.md", "- Rush order (SALE-3): Stock first is late")])
  })

  test("two names that change places, and a new name that holds the old one", () => {
    const swapped = { workflow: [], rules: [
      { id: "ask-once", part: "core-principles", name: "Keep it simple" },
      { id: "keep-it-simple", part: "core-principles", name: "Run the tests every time" },
      { id: "run-the-tests", part: "core-principles", name: "Ask once, never twice" },
    ] }
    newWorkspace()
    const first = apply(swapped)

    assert.deepEqual(first.filter((line) => line.startsWith("left:")), [])
    const tree = show(MIGRATION, "docs/behaviour/sales.md")
    assert.match(tree, /^Follows: Run the tests every time, Keep it simple$/m)
    assert.match(tree, /^Exception: Keep it simple: a rush order is rare$/m)
    apply(swapped)
    assert.equal(show(MIGRATION, "docs/behaviour/sales.md"), tree)
  })

  test("a behaviour with the name of a rule keeps its name", () => {
    newWorkspace({ ...OLD, "docs/behaviour/sales.md": SALES.replace("SALE-1 One click", "SALE-1 Keep it simple"), "docs/rules/keep-it-simple.md": SIMPLE.replace("One click", "Keep it simple") })

    apply(PLAN)

    assert.match(show(MIGRATION, "docs/behaviour/sales.md"), /^### SALE-1 Keep it simple$/m)
    assert.equal(named(at(MIGRATION), "core-principles", "Keep it plain")!.sections.Generalises[0], "Keep it simple (SALE-1): it is quick")
    // which of the two the quotes mean is not certain
    assert.match(show(MIGRATION, "docs/constitution/INTERACTION_PRINCIPLES.md"), /See "Keep it simple"/)
  })

  test("a longer name of a behaviour that holds a rule's name stays, wherever it stands", () => {
    const LONG = "Keep it simple at checkout"
    newWorkspace({
      ...OLD,
      "docs/behaviour/sales.md": SALES.replace("SALE-1 One click", `SALE-1 ${LONG}`).replace("Nobody needs", `As "${LONG}" says, nobody needs`),
      "docs/rules/keep-it-simple.md": SIMPLE.replace("One click", LONG),
    })
    const dir = feature("F-1")
    put(dir, "change.md", "# Change: X\n\nFeature: F-1\n\n## ADDED\n\n### SALE-8 Keep it simple by phone\nIt rings.\nFollows: Keep it simple\n")
    put(dir, "spec.md", "# X\n\n#### Keep it simple by phone (SALE-8) — added\n\nIt rings.\n")
    put(dir, "modules/a.md", `- Unlike "Keep it simple by phone" and ${LONG}\n- "Keep it simple by post" (SALE-9) follows\n- Keep it simple by post is new\n`)
    const before = [read(dir, "spec.md"), read(dir, "modules/a.md")]

    const lines = apply(PLAN)

    assert.match(show(MIGRATION, "docs/behaviour/sales.md"), /^### SALE-1 Keep it simple at checkout$[^]*^As "Keep it simple at checkout" says/m)
    assert.equal(named(at(MIGRATION), "core-principles", "Keep it plain")!.sections.Generalises[0], `${LONG} (SALE-1): it is quick`)
    assert.deepEqual([read(dir, "spec.md"), read(dir, "modules/a.md")], before)
    assert.match(read(dir, "change.md"), /^### SALE-8 Keep it simple by phone\nIt rings\.\nFollows: Keep it plain$/m)
    assert.deepEqual(lines.filter((line) => line.startsWith("left:")), [])
  })

  test("a behaviour that only a feature's branch has keeps its longer name too", () => {
    git(repo, "switch", "-q", "feature/f2")
    commit(repo, { "docs/behaviour/sales.md": TREE_OF_2.replace("SALE-7 Kind words", "SALE-7 Keep it simple and kind").replace("No message blames.", "\"Keep it simple and kind\" holds.") })
    git(repo, "switch", "-q", "main")
    put(feature("F-2"), "modules/words.md", "- As \"Keep it simple and kind\" says\n")

    apply()

    assert.match(show("feature/f2", "docs/behaviour/sales.md"), /^### SALE-7 Keep it simple and kind\n"Keep it simple and kind" holds\.$/m)
    assert.equal(read(feature("F-2"), "modules/words.md"), "- As \"Keep it simple and kind\" says\n")
  })

  test("a term that holds a rule's name, or is the same word, stays", () => {
    const terms = "\n**Keep it simple board**:\nWhere **Keep it simple boards** hang.\n\n**Stock**:\nWhat is there.\n"
    newWorkspace({ ...OLD, "docs/GLOSSARY.md": GLOSSARY + terms, "docs/rules/stock.md": "# Stock\n\nThe **Stock** is shown.\n" })
    put(feature("F-1"), "terms.md", "# Terms\n\n**Keep it simple card**:\nA card.\n")
    put(feature("F-1"), "modules/a.md", "- The **Keep it simple card** and the **Keep it simple board** · Follows: Stock\n")

    const lines = apply({ ...PLAN, rules: [...PLAN.rules, { id: "stock", part: "core-principles", name: "Shown stock" }] })

    assert.equal(show(MIGRATION, "docs/constitution/GLOSSARY.md"), GLOSSARY + terms)
    assert.equal(read(feature("F-1"), "constitution/product/GLOSSARY.md"), "# Glossary\n\n**Keep it simple card**:\nA card.\n")
    assert.equal(read(feature("F-1"), "modules/a.md"), "- The **Keep it simple card** and the **Keep it simple board** · Follows: Shown stock\n")
    assert.deepEqual(lines.filter((line) => line.startsWith("left:")), [`left: ${repo} ${MIGRATION}:docs/constitution/CORE_PRINCIPLES.md:11: Stock`])
  })

  test("a short name is changed in the lines that name rules, in quotes, bold and backticks; other places are named", () => {
    newWorkspace({ ...OLD, "docs/rules/stock.md": "# Stock\n\nIt is shown.\n", "docs/behaviour/stock.md": "# Stock\n\nCode: STO\n\n### STO-1 Stock list\nStock is shown as \"Stock\", **Stock** and `Stock` say.\nFollows: Keep it simple, Stock\nException: Stock: not at night\n" })
    put(feature("F-1"), "modules/a.md", "- Stock counts\n- As “Stock.” says\n")
    const { rules } = list()
    assert.deepEqual(rules[3].unclear, ["docs/behaviour/stock.md:1", "docs/behaviour/stock.md:6", "features/open/F-1/modules/a.md:1"])
    assert.ok(rules[3].namedIn.includes("features/open/F-1/modules/a.md"))

    const lines = apply({ ...PLAN, rules: [...PLAN.rules, { id: "stock", part: "core-principles", name: "Shown stock" }] })

    assert.equal(show(MIGRATION, "docs/behaviour/stock.md"), "# Stock\n\nCode: STO\n\n### STO-1 Stock list\nStock is shown as \"Shown stock\", **Shown stock** and `Shown stock` say.\nFollows: Keep it plain, Shown stock\nException: Shown stock: not at night\n")
    assert.equal(read(feature("F-1"), "modules/a.md"), "- Stock counts\n- As “Shown stock.” says\n")
    const tree = `${repo} ${MIGRATION}:docs/behaviour/stock.md`
    assert.deepEqual(lines.filter((line) => line.startsWith("left:")), [`left: ${tree}:1: Stock`, `left: ${tree}:6: Stock`, `left: ${feature("F-1")}/modules/a.md:1: Stock`])
  })
})

describe("apply: the open features' folders", () => {
  test("terms, rules and candidates lie in the feature's constitution; progress, version and the closed feature stay", () => {
    const [before, progress] = [snapshot(closed()), read(feature("F-1"), "progress.md")]

    const lines = apply()

    assert.ok(lines.includes(`migrated: ${feature("F-1")}`))
    assert.deepEqual(snapshot(closed()), before)
    assert.equal(read(feature("F-1"), "progress.md"), progress)
    for (const id of ["F-1", "F-2"]) NO_OLD(readdirSync(feature(id), { recursive: true }).map(String).filter((file) => !file.startsWith("constitution")))
    const files = featureFiles(feature("F-1"), "product")
    assert.equal(files.get("GLOSSARY.md")!.toString(), `# Glossary\n\n## Sales\n\n${VOUCHER}\nremoved: **Buyer**\n`)
    assert.deepEqual(entriesOf(files, "core-principles").map(({ name, statement }) => [name, statement]), [["Be quick", "Every order is quick."], ["Keep it plain", "A buyer sees no parts for rare or odd cases."]])
    assert.match(files.get("WORKFLOW.md")!.toString(), /^removed: \*\*Run the tests\*\* — replaced by \*\*Be quick\*\*$/m)
    assert.deepEqual(removedOf(files, "workflow"), ["Run the tests"])
    assert.equal(files.get("REJECTED.md")!.toString(), "# Rejected candidates\n\n- Be slow. (2026-12-02)\nremoved: Sell more.\n")
  })

  test("the new name stands in the module files, the change and the spec, and only a behaviour keeps the old one", () => {
    apply()

    const dir = feature("F-1")
    assert.equal(read(dir, "modules/pay.md"), "# Module: Pay\n\n- Vouchers count — AI's call · Follows: Keep it plain\n- The rule \"Keep it plain\" wins here\n- No account · Exception: Ask once, never twice: it is asked again\n")
    assert.match(read(dir, "change.md"), /^Removes: Follows: Keep it plain$/m)
    assert.equal(read(dir, "spec.md").match(/Keep it simple/g)?.length, 1)
    assert.match(read(dir, "spec.md"), /^#### Keep it simple at home \(SALE-6\)/m)
  })

  test("the record knows the texts in their new form, so that writing the feature asks nothing", () => {
    apply()

    const { known } = readConstitutionRecord(feature("F-1"))
    const product = at(MIGRATION)
    const simple = itemsIn(product, "product").find((item) => item.name === "Keep it plain")!
    assert.deepEqual(known["glossary/Voucher"], [null])
    assert.deepEqual(known["core-principles/Be quick"], [null])
    assert.deepEqual(known["core-principles/Keep it plain"], [textIn(product, simple)])
    assert.equal(known["workflow/Run the tests"].length, 1)

    git(repo, "worktree", "add", "-q", "-b", "feature/f1", join(root, "tree"), MIGRATION)
    const written = spawnSync(process.execPath, [join(ROOT, "scripts/feature-constitution.ts"), "write", feature("F-1"), join(root, "tree")], { encoding: "utf8" })
    assert.deepEqual([written.status, written.stderr], [0, ""], written.stdout)
    assert.match(written.stdout, /^changed core principle: Keep it plain$/m)
  })

  test("the merge record names the entry and the line's place in its list", () => {
    apply()

    const record = JSON.parse(read(feature("F-2"), "merge-record.json"))
    assert.deepEqual(record.entryEdits, [{ part: "core-principles", name: "Keep it plain", index: 1, line: "No account (SALE-2): nobody wants one" }])
    assert.equal(record.ruleEdits, undefined)
    assert.deepEqual(record.touched[0].merged.body, ["No message blames.", "Follows: Be kind, Keep it plain"])
  })

  test("a removed rule that the product never had leaves no line, and a renamed one takes the old name's place", () => {
    put(feature("F-1"), "rules/gone.md", "# Gone\n\nRemoved.\n")
    put(feature("F-1"), "rules/ask-once.md", ONCE.replace("# Ask once, never twice", "# Ask a single time"))

    apply(plan(...OF_1, ...OF_2, { id: "F-1/ask-once", part: "interaction-principles", group: "Controllability" }))

    const files = featureFiles(feature("F-1"), "product")
    assert.deepEqual(removedOf(files, "interaction-principles"), ["Ask once, never twice"])
    assert.ok(named(files, "interaction-principles", "Ask a single time"))
    assert.doesNotMatch([...files.values()].join(""), /Gone/)
  })

  test("what stands in the feature's constitution already stays next to what moves in", () => {
    put(feature("F-1"), "constitution/product/GLOSSARY.md", "# Glossary\n\n**Gift**:\nA present.\n")
    put(feature("F-1"), "constitution/record.json", `${JSON.stringify({ known: { "glossary/Gift": [null] }, told: ["F-2: Tone"] })}\n`)

    apply()

    const files = featureFiles(feature("F-1"), "product")
    assert.deepEqual(termsOf(files).map(({ term }) => term).sort(), ["Gift", "Voucher"])
    assert.deepEqual(removedOf(files, "glossary"), ["Buyer"])
    const record = readConstitutionRecord(feature("F-1"))
    assert.deepEqual(record.told, ["F-2: Tone"])
    assert.ok(record.known["glossary/Gift"] && record.known["glossary/Voucher"])
  })
})

describe("apply: the open features' branches", () => {
  test("the branch holds the migration and the feature's own entries, and both merge without a conflict", () => {
    apply()

    NO_OLD(docsAt("feature/f2"))
    const files = at("feature/f2")
    assert.deepEqual(named(files, "interaction-principles", "Be kind")!.sections.Generalises, ["Kind words (SALE-7)"])
    assert.deepEqual(named(files, "core-principles", "Keep it plain")!.sections.Generalises, ["One click (SALE-1): it is quick", "Kind words (SALE-7)"])
    assert.ok(named(files, "workflow", "Raise the version"))
    assert.equal(show("feature/f2", "docs/behaviour/sales.md"), TREE_OF_2.replaceAll("Keep it simple", "Keep it plain"))

    git(repo, "merge", "-q", "--no-ff", "-m", "migration", MIGRATION)
    git(repo, "merge", "-q", "--no-ff", "-m", "feature", "feature/f2")
    NO_OLD(docsAt("main"))
    assert.ok(termsOf(at("main")).some(({ term }) => term === "Tone"))
    assert.ok(named(at("main"), "interaction-principles", "Be kind"))
    assert.equal(git(repo, "status", "--porcelain"), "")
  })

  test("a branch in its own worktree is changed there, and what is uncommitted stays", () => {
    const tree = join(repo, ".worktrees", "feature", "f2")
    git(repo, "worktree", "add", "-q", tree, "feature/f2")
    put(tree, "src/app.js", "mine\n")
    put(tree, "notes.txt", "mine\n")
    put(tree, "src/words.js", "staged\n")
    git(tree, "add", "src/words.js")
    const before = git(tree, "status", "--porcelain")

    apply()

    assert.equal(git(tree, "status", "--porcelain"), before)
    assert.equal(git(tree, "rev-parse", "HEAD"), git(repo, "rev-parse", "feature/f2"))
    assert.ok(existsSync(join(tree, "docs/constitution/CORE_PRINCIPLES.md")) && !existsSync(join(tree, "docs/rules")))
  })

  test("the main branch went on: what another feature changed in the same list, part and code is kept", () => {
    commit(repo, {
      "docs/rules/be-fair.md": "# Be fair\n\nOne price for all.\n",
      "docs/rules/keep-it-simple.md": SIMPLE.replace("nobody wants one\n", "nobody wants one\n- Fair price (SALE-8)\n"),
      "docs/GLOSSARY.md": `${GLOSSARY}\n**Price**:\nWhat it costs.\n`,
      "src/app.js": "one\ntwo\nthree\nfour\n",
    })

    apply(plan(...OF_1, ...OF_2, { id: "be-fair", part: "interaction-principles", group: "User engagement" }))

    const files = at("feature/f2")
    assert.deepEqual(named(files, "core-principles", "Keep it plain")!.sections.Generalises, ["One click (SALE-1): it is quick", "Fair price (SALE-8)", "Kind words (SALE-7)"])
    assert.deepEqual(entriesOf(files, "interaction-principles").map(({ name }) => name).sort(), ["Ask once, never twice", "Be fair", "Be kind"])
    assert.deepEqual(termsOf(files).map(({ term }) => term).sort(), ["Buyer", "Order", "Price", "Tone"])
    assert.equal(show("feature/f2", "src/app.js"), "one\ntwo\nthree\nfour\n")
  })

  test("a conflict in the code: the branch gets the same change without the merge, and a line says so", () => {
    commit(repo, { "src/app.js": "one\nmain\nthree\n" })
    git(repo, "switch", "-q", "feature/f2")
    commit(repo, { "src/app.js": "one\nfeature\nthree\n" })
    git(repo, "switch", "-q", "main")
    const tip = git(repo, "rev-parse", "feature/f2")

    const lines = apply()

    assert.ok(lines.includes(`migrated without merging ${MIGRATION}, which conflicts in src/app.js: ${repo} feature/f2`), lines.join("\n"))
    assert.equal(git(repo, "rev-parse", "feature/f2^@"), tip)
    NO_OLD(docsAt("feature/f2"))
    assert.ok(named(at("feature/f2"), "interaction-principles", "Be kind"))
    assert.equal(show("feature/f2", "src/app.js"), "one\nfeature\nthree\n")
  })

  test("the same rule changed on both sides is a conflict too: neither text is lost", () => {
    git(repo, "switch", "-q", "feature/f2")
    commit(repo, { "docs/rules/run-the-tests.md": TESTS.replace("All tests pass.", "All tests pass twice.") })
    git(repo, "switch", "-q", "main")
    commit(repo, { "docs/rules/run-the-tests.md": TESTS.replace("All tests pass.", "Every test passes.") })

    const lines = apply()

    assert.ok(lines.some((line) => line.startsWith(`migrated without merging ${MIGRATION}, which conflicts in docs/constitution/WORKFLOW.md:`)), lines.join("\n"))
    assert.equal(named(at("feature/f2"), "workflow", "Run the tests")!.statement, "All tests pass twice.")
    assert.equal(named(at(MIGRATION), "workflow", "Run the tests")!.statement, "Every test passes.")
  })

  test("a merged feature's branch stays as it is", () => {
    git(repo, "merge", "-q", "--no-ff", "-m", "merged", "feature/f2")
    const tip = git(repo, "rev-parse", "feature/f2")

    apply(plan(...OF_1, ...OF_2, { id: "be-kind", part: "interaction-principles", group: "User engagement" }))

    assert.equal(git(repo, "rev-parse", "feature/f2"), tip)
    NO_OLD(readdirSync(feature("F-2")))
  })

  test("a build that has only just begun, and a branch that is only at the remote, are moved too", () => {
    const from = git(repo, "rev-parse", "main")
    git(repo, "branch", "feature/f1")
    put(feature("F-1"), "build.md", `Docs home: app — branch feature/f1 — worktree /x — from main at ${from}\n`)
    git(root, "init", "-q", "--bare", "-b", "main", "remote.git")
    git(repo, "remote", "add", "origin", join(root, "remote.git"))
    git(repo, "push", "-q", "origin", "main", "feature/f2")
    git(repo, "branch", "-qD", "feature/f2")

    const lines = apply()

    for (const branch of ["feature/f1", "feature/f2"]) NO_OLD(docsAt(branch))
    assert.ok(lines.includes(`push: ${repo} feature/f2`) && !lines.includes(`push: ${repo} feature/f1`), lines.join("\n"))
  })

  test("the branches to push: the migration's, and a feature's that was pushed before; nothing is pushed", () => {
    git(root, "init", "-q", "--bare", "-b", "main", "remote.git")
    git(repo, "remote", "add", "origin", join(root, "remote.git"))
    git(repo, "push", "-q", "origin", "main")
    assert.deepEqual(apply().filter((line) => line.startsWith("push:")), [`push: ${repo} ${MIGRATION}`])

    newWorkspace()
    planned()
    built()
    git(root, "init", "-q", "--bare", "-b", "main", "remote.git")
    git(repo, "remote", "add", "origin", join(root, "remote.git"))
    git(repo, "push", "-q", "origin", "main", "feature/f2")
    const pushed = git(join(root, "remote.git"), "for-each-ref")
    assert.equal(list().features[1].pushed, true)
    assert.deepEqual(apply().filter((line) => line.startsWith("push:")), [`push: ${repo} ${MIGRATION}`, `push: ${repo} feature/f2`])
    assert.equal(git(join(root, "remote.git"), "for-each-ref"), pushed)
  })
})

describe("apply: moved entries are checked", () => {
  test("`due` is silent right after it and after the merge", () => {
    apply()
    assert.equal(due(), "")

    git(repo, "merge", "-q", "--no-ff", "-m", "migration", MIGRATION)
    assert.equal(due(), "")
  })
})

describe("apply stops before any change", () => {
  test("a rule without a part, an unknown ID, a wrong part or heading, and two entries of one name", () => {
    const without = (id: string) => ({ ...FULL, rules: FULL.rules.filter((rule) => rule.id !== id) })
    const changed = (id: string, change: object) => ({ ...FULL, rules: FULL.rules.map((rule) => (rule.id === id ? { ...rule, ...change } : rule)) })
    assertStops(without("run-the-tests"), /run-the-tests: .*no part/)
    assertStops(without("F-2/be-kind"), /F-2\/be-kind: .*no part/)
    assertStops(plan(...OF_1, ...OF_2, { id: "nothing", part: "workflow", group: "Before the push" }), /nothing: .*no rule/)
    assertStops(changed("keep-it-simple", { part: "glossary" }), /keep-it-simple: .*glossary/)
    assertStops(changed("run-the-tests", { group: "At noon" }), /run-the-tests: .*At noon/)
    assertStops(changed("run-the-tests", { name: "Raise the version" }), /Raise the version/)
    assertStops(changed("F-1/keep-it-simple", { part: "coding-standards" }), /F-1\/keep-it-simple: .*same rule/)
    assertStops({}, /plan\.json/)
  })

  test("a running build", () => {
    put(feature("F-2"), "build.md", `${read(feature("F-2"), "build.md")}Task 2: started — app at abc\n`)
    assertStops(FULL, /F-2.*running/)
  })

  test("a `Follows:` or `Exception:` that would name nothing: in the docs tree, in a feature's folder, on its branch", () => {
    put(feature("F-1"), "modules/pay.md", "- Quick · Follows: Be careful\n")
    assertStops(FULL, /F-1\/modules\/pay\.md:1: Follows: Be careful/)
    put(feature("F-1"), "modules/pay.md", "- Follows: is a word here\n- Exception: this is only prose\n")

    git(repo, "switch", "-q", "feature/f2")
    commit(repo, { "docs/behaviour/more.md": "# More\n\nCode: MORE\n\n### MORE-1 A\nB.\nException: Be brave: never\n" })
    git(repo, "switch", "-q", "main")
    assertStops(FULL, /feature\/f2.*docs\/behaviour\/more\.md:7: Exception: Be brave: never/)

    commit(repo, { "docs/behaviour/more.md": "# More\n\nCode: MORE\n\n### MORE-1 A\nB.\nFollows: Keep it simple, Be bold\n" })
    assertStops(FULL, /docs\/behaviour\/more\.md:7: Follows: Keep it simple, Be bold/)
  })

  test("a rule file in an unknown form, with its name", () => {
    const forms = [
      "No heading here.\n",
      "# One\n\nText.\n\n## Reasons\n\n- why\n",
      "# One\n\nText.\n\n## Generalises\n\nJust text.\n",
      "# One\n\nText.\n\n# Two\n\nText.\n",
      "# One\n\nText.\n\n### Part\n\nText.\n",
      "# One\n\n```\nnot closed\n",
      "# One\n\nText.\nremoved: **Two**\n",
      "# One\n\nText.\n\n## Comes from\n\n- a\n\n## Comes from\n\n- b\n",
    ]
    for (const text of forms) {
      put(feature("F-1"), "rules/odd.md", text)
      assertStops(plan(...OF_1, ...OF_2, { id: "F-1/odd", part: "core-principles" }), /F-1\/rules\/odd\.md/)
    }
    rmSync(join(feature("F-1"), "rules/odd.md"))
    commit(repo, { "docs/rules/picture.png": "x" })
    assertStops(FULL, /docs\/rules\/picture\.png/)
  })

  test("a file that is not UTF-8", () => {
    writeFileSync(join(feature("F-1"), "modules/latin.md"), Buffer.from([0x4b, 0xe4, 0x0a]))
    assertStops(FULL, /modules\/latin\.md/)
  })

  test("uncommitted changes in the way in the feature's worktree, or its branch in the normal folder", () => {
    const tree = join(repo, ".worktrees", "f2")
    git(repo, "worktree", "add", "-q", tree, "feature/f2")
    put(tree, "docs/rules/be-kind.md", "mine\n")
    assertStops(FULL, /\.worktrees\/f2.*docs\/rules\/be-kind\.md/)

    git(repo, "worktree", "remove", "--force", tree)
    git(repo, "switch", "-q", "feature/f2")
    assertStops(FULL, /feature\/f2 is checked out/)
  })

  test("a branch that differs from the one at the remote", () => {
    git(root, "init", "-q", "--bare", "-b", "main", "remote.git")
    git(repo, "remote", "add", "origin", join(root, "remote.git"))
    git(repo, "push", "-q", "origin", "main", "feature/f2")
    git(repo, "switch", "-q", "feature/f2")
    git(repo, "commit", "-q", "--amend", "-m", "other")
    git(repo, "switch", "-q", "main")
    assertStops(FULL, /feature\/f2 and origin\/feature\/f2 hold different commits/)
  })

  test("a rule on a feature's branch that nobody knows", () => {
    git(repo, "switch", "-q", "feature/f2")
    commit(repo, { "docs/rules/lost.md": "# Lost\n\nText.\n" })
    git(repo, "switch", "-q", "main")
    assertStops(FULL, /feature\/f2: docs\/rules\/lost\.md/)
  })

  test("a term that stands in both places with two texts", () => {
    put(feature("F-1"), "constitution/product/GLOSSARY.md", "# Glossary\n\n**Voucher**:\nAnother one.\n")
    assertStops(FULL, /F-1.*Voucher/)
  })
})

describe("apply again", () => {
  const state = () => [git(repo, "for-each-ref"), snapshot(join(workspace, "features")), read(workspace, "docs/agents/constitution-check.json")]

  test("a second run changes nothing, also after the merge", () => {
    apply()
    const before = state()

    apply()
    assert.deepEqual(state(), before)
    git(repo, "merge", "-q", "--no-ff", "-m", "migration", MIGRATION)
    const merged = state()
    apply()
    assert.deepEqual(state(), merged)
  })

  test("after a whole run its lines come again until `end`, so that another session can go on", () => {
    const lines = apply()
    assert.ok(lines.includes(`migrated: ${repo} ${MIGRATION}`))
    const journal = join(workspace, JOURNAL)
    assert.match(call("list", workspace).stderr, /constitution-migration\.json/)
    assert.deepEqual(JSON.parse(read(workspace, JOURNAL)).workflow, FULL.workflow)
    const before = snapshot(root)
    assert.equal(call("apply", workspace, journal).stdout.trim(), lines.join("\n"))
    assert.deepEqual(snapshot(root), before)
    assertStops({ ...FULL, workflow: [] }, /constitution-migration\.json/)

    const { status, stdout } = call("end", workspace)
    assert.deepEqual([status, stdout], [0, "Ended.\n"])
    assert.ok(!existsSync(journal))
    assert.equal(call("end", workspace).stdout, "Ended.\n")
  })

  /** The feature's branch can't be committed to until the hook is gone. */
  function refuse(): () => void {
    const hook = join(repo, ".git/hooks/pre-commit")
    put(repo, ".git/hooks/pre-commit", '#!/bin/sh\ntest -f src/words.js && { echo "the hook says no" >&2; exit 1; }\nexit 0\n')
    chmodSync(hook, 0o755)
    return () => rmSync(hook)
  }

  test("cut off before a branch: the second run finishes, and only the same plan goes on", () => {
    const allow = refuse()
    const tip = git(repo, "rev-parse", "feature/f2")
    const first = attempt()
    assert.equal(first.status, 1)
    assert.match(first.stderr, /the hook says no/)
    assert.match(first.stderr, /same command again/)
    assert.equal(git(repo, "rev-parse", "feature/f2"), tip)
    NO_OLD(readdirSync(feature("F-2")))
    allow()

    assertStops({ ...FULL, workflow: [] }, /constitution-migration\.json/)
    assert.match(call("list", workspace).stderr, /constitution-migration\.json/)
    const ended = call("end", workspace)
    assert.equal(ended.status, 1)
    assert.match(ended.stderr, /not finished/)
    const lines = apply()
    assert.ok(lines.includes(`migrated: ${repo} ${MIGRATION}`), "the branch is named again, or nobody would know of it")
    assert.ok(lines.includes(`migrated: ${repo} feature/f2`))
    NO_OLD(docsAt("feature/f2"))
    assert.ok(named(at("feature/f2"), "interaction-principles", "Be kind"))
    assert.equal(due(), "")
  })

  test("cut off right after the first commit: only the same plan goes on", () => {
    const state = join(workspace, "docs/agents/constitution-check.json")
    put(repo, ".git/hooks/post-commit", `#!/bin/sh\nprintf '{' > '${state}'\n`)
    chmodSync(join(repo, ".git/hooks/post-commit"), 0o755)
    assert.equal(attempt().status, 1)
    rmSync(join(repo, ".git/hooks/post-commit"))
    rmSync(state)
    assert.ok(existsSync(join(feature("F-1"), "terms.md")))

    assertStops({ ...FULL, workflow: [] }, /constitution-migration\.json/)
    apply()
    assert.equal(due(), "")
    NO_OLD(docsAt("feature/f2"))
  })

  test("the first commit is refused: nothing is changed, so another plan can follow, also when a rule came since", () => {
    put(repo, ".git/hooks/pre-commit", "#!/bin/sh\nexit 1\n")
    chmodSync(join(repo, ".git/hooks/pre-commit"), 0o755)
    const before = snapshot(join(workspace, "features"))
    assert.equal(attempt().status, 1)
    rmSync(join(repo, ".git/hooks/pre-commit"))
    assert.deepEqual(snapshot(join(workspace, "features")), before)
    assert.ok(!existsSync(join(workspace, JOURNAL)))

    commit(repo, { "docs/rules/new.md": "# New\n\nText.\n" })
    assertStops(FULL, /new: .*no part/)
  })

  test("killed before the first commit, and a rule came since: it is never dropped", () => {
    put(workspace, JOURNAL, JSON.stringify({ ...JSON.parse(JSON.stringify(FULL)), base: git(repo, "rev-parse", "main"), features: {}, said: {} }))
    commit(repo, { "docs/rules/new.md": "# New\n\nText.\n" })

    assert.match(attempt().stderr, /docs\/rules\/new\.md/)
    assert.equal(git(repo, "branch", "--list", MIGRATION), "")
    assertStops(FULL, /new: .*no part/)
  })

  test("a state of the check that can't be read stops it before any change", () => {
    put(workspace, "docs/agents/constitution-check.json", "{")
    assertStops(FULL, /constitution-check\.json/)
  })

  test("cut off after a branch that could not be merged: the second run says so again", () => {
    git(repo, "branch", "feature/f3", "feature/f2")
    git(repo, "switch", "-q", "feature/f2")
    commit(repo, { "src/app.js": "one\nfeature\nthree\n", "docs/behaviour/sales.md": TREE_OF_2.replace("No message blames.", "Be kind counts.") })
    git(repo, "switch", "-q", "feature/f3")
    commit(repo, { "src/late.js": "x\n" })
    git(repo, "switch", "-q", "main")
    commit(repo, { "src/app.js": "one\nmain\nthree\n" })
    put(feature("F-3"), "terms.md", read(feature("F-2"), "terms.md"))
    put(feature("F-3"), "rules/be-kind.md", KIND)
    put(feature("F-3"), "build.md", read(feature("F-2"), "build.md").replace("feature/f2", "feature/f3"))
    const both = plan(...OF_1, { ...OF_2[0], name: "Stay kind" }, { ...OF_2[0], id: "F-3/be-kind", name: "Stay kind" })
    put(repo, ".git/hooks/pre-commit", "#!/bin/sh\ntest ! -f src/late.js\n")
    chmodSync(join(repo, ".git/hooks/pre-commit"), 0o755)
    const notice = `migrated without merging ${MIGRATION}, which conflicts in src/app.js: ${repo} feature/f2`
    assert.equal(attempt(both).status, 1)
    NO_OLD(docsAt("feature/f2"))
    rmSync(join(repo, ".git/hooks/pre-commit"))

    const lines = apply(both)

    assert.equal(lines.filter((line) => line === notice).length, 1, lines.join("\n"))
    assert.ok(lines.includes(`migrated: ${repo} feature/f3`))
    const line = show("feature/f2", "docs/behaviour/sales.md").split("\n").indexOf("Be kind counts.") + 1
    assert.deepEqual(lines.filter((line) => line.startsWith("left:")), [`left: ${repo} feature/f2:docs/behaviour/sales.md:${line}: Be kind`])
  })

  test("cut off, and the PM merges the migration before the second run", () => {
    const allow = refuse()
    attempt()
    allow()
    git(repo, "merge", "-q", "--no-ff", "-m", "migration", MIGRATION)

    apply()

    assert.equal(due(), "")
    git(repo, "merge", "-q", "--no-ff", "-m", "feature", "feature/f2")
    NO_OLD(docsAt("main"))
    assert.ok(named(at("main"), "workflow", "Raise the version") && named(at("main"), "interaction-principles", "Be kind"))
  })

  test("cut off within a feature's folder, at every file: the second run gives the same as one run", () => {
    apply()
    // build.md names a commit, which differs with each workspace
    const folders = () => Object.entries(snapshot(join(workspace, "features"))).map(([file, text]) => [file.slice(workspace.length), text]).filter(([file]) => !file.endsWith("build.md"))
    const wanted = folders()

    newWorkspace()
    planned()
    built()
    const allow = refuse()
    attempt()
    allow()
    const journal = JSON.parse(read(workspace, JOURNAL))
    const steps = Object.entries(journal.features as Record<string, Record<string, { before: string | null; after: string | null }>>).flatMap(([id, files]) => Object.entries(files).map(([file, texts]) => ({ path: join(feature(id), file), ...texts })))
    assert.ok(steps.length > 10)
    const set = (path: string, text: string | null) => {
      if (text === null) return rmSync(path, { force: true })
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, text)
    }
    for (let done = 0; done <= steps.length; done++) {
      steps.forEach(({ path, before, after }, index) => set(path, index < done ? after : before))
      writeFileSync(join(workspace, JOURNAL), JSON.stringify(journal))
      apply()
      assert.deepEqual(folders(), wanted, `after ${done}`)
    }
  })

  test("what somebody changed in between is not overwritten", () => {
    const allow = refuse()
    attempt()
    allow()
    put(feature("F-1"), "modules/pay.md", "mine\n")

    const { status, stderr } = attempt()
    assert.equal(status, 1)
    assert.match(stderr, /F-1\/modules\/pay\.md/)
    assert.equal(read(feature("F-1"), "modules/pay.md"), "mine\n")
  })
})

describe("the command", () => {
  test("a wrong call prints the usage", () => {
    for (const args of [[], ["list"], ["apply", workspace], ["list", join(root, "nowhere")]]) assert.deepEqual([call(...args).status, /^Usage: /.test(call(...args).stderr)], [2, true], args.join(" "))
  })

  test("without rules and glossary in the docs home, only the workflow entries and the features' own things move", () => {
    newWorkspace({ "src/app.js": "one\n" })
    put(feature("F-1"), "terms.md", `# Terms\n\n${VOUCHER}`)

    assert.deepEqual(apply({ rules: [], workflow: [] }), [`migrated: ${feature("F-1")}`])
    assert.equal(git(repo, "branch", "--list", MIGRATION), "")
    call("end", workspace)
    assert.deepEqual(apply({ rules: [], workflow: [] }), ["Nothing to migrate."])
  })
})
