import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, dirname, join } from "node:path"
import { beforeEach, describe, test } from "node:test"
import { pathToFileURL } from "node:url"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "constitution-check.ts")
const PRINCIPLES = "docs/constitution/CORE_PRINCIPLES.md"
const INTERACTION = "docs/constitution/INTERACTION_PRINCIPLES.md"
const STANDARDS = "docs/constitution/CODING_STANDARDS.md"
const WORKFLOW = "docs/constitution/WORKFLOW.md"
const TEMPLATE = "docs/constitution/SPEC_TEMPLATE.md"
const GLOSSARY = "docs/constitution/GLOSSARY.md"
const DESIGN = "docs/constitution/design-system/DESIGN.md"
const TOKENS = "docs/constitution/design-system/tokens.json"
const IMPORT = "docs/constitution/design-system/import.json"
const EXCEPTIONS = "docs/constitution/EXCEPTIONS.md"
const APP = "repos:\n  - name: app\n    role: code-writing\n    docs-home: true\n"

let root: string
let workspace: string
let product: string
let global: string

const git = (dir: string, ...args: string[]): string => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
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
function newRepo(dir: string): void {
  mkdirSync(dir, { recursive: true })
  git(dir, "init", "-q", "-b", "main")
  for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"], ["core.autocrlf", "false"]]) git(dir, "config", key, value)
  git(dir, "commit", "-q", "--allow-empty", "-m", "start")
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pp check-"))
  workspace = join(root, "workspace")
  product = join(workspace, "repos", "app")
  global = join(root, "global one")
  newRepo(product)
  newRepo(global)
  put(workspace, "pipeline.yaml", APP)
})
const connect = () => put(workspace, "pipeline.yaml", `${APP}  - name: shared\n    role: code-writing\n    folder: ../global one\nglobal-constitution: shared\n`)
const disconnect = () => put(workspace, "pipeline.yaml", APP)

const call = (command: string, ...args: string[]) => spawnSync(process.execPath, [SCRIPT, command, workspace, ...args], { encoding: "utf8" })
/** The lines a command prints; it always ends well. */
function run(command: string, ...args: string[]): string[] {
  const { status, stdout, stderr } = call(command, ...args)
  assert.deepEqual([status, stderr], [0, ""])
  return stdout.split("\n").filter(Boolean)
}
const MARK = / \[(\S+)\]$/
/** The lines of `due` without their marks. */
const due = () => run("due").map((line) => line.replace(MARK, ""))
/** The mark of each line, by `<level> <part>/<name>`. */
const marks = () => new Map(run("due").flatMap((line) => {
  const mark = line.match(MARK)?.[1]
  const [, level, part, name] = line.match(/^\w+: (\w+) ([\w-]+): (.+?)(?:, by the product's .+)? \[/) ?? []
  return mark && name ? [[`${level} ${part}/${name}`, mark] as const] : []
}))
type Finding = { level: string; part: string; entry: string; kind: string; place?: string; text?: string }
function result(checked: string[], findings: Finding[] = [], more: object = {}): string {
  const file = join(root, "result.json")
  writeFileSync(file, JSON.stringify({ checked, findings, ...more }))
  return file
}
/** `keys` are `<level> <part>/<name>` of entries that are due now. */
function save(keys: string[], findings: Finding[] = [], more: object = {}): string[] {
  const known = keys.length > 0 ? marks() : new Map<string, string>()
  for (const key of keys) assert.ok(known.has(key), `${key} is not due`)
  return run("save", result(keys.map((key) => known.get(key)!), findings, more))
}
const state = () => JSON.parse(readFileSync(join(workspace, "docs/agents/constitution-check.json"), "utf8"))
const open = (id: string, file = "") => join(workspace, "features/open", id, file)
const text = (id: string, file = "constitution-check.md") => readFileSync(open(id, file), "utf8")
const features = () => (existsSync(open("")) ? readdirSync(open("")).sort() : [])
const conflict = (entry: string, place: string, more: Partial<Finding> = {}): Finding => ({ level: "product", part: "core-principles", entry, kind: "conflict", place, text: "does not fit", ...more })

const file = (title: string, entries: Record<string, string>) => `# ${title}\n\n${Object.entries(entries).map(([name, body]) => `### ${name}\n${body}`).join("\n\n")}\n`
const principles = (entries: Record<string, string>) => file("Core principles", entries)
const tokens = (values: Record<string, string>) => JSON.stringify({ color: Object.fromEntries(Object.entries(values).map(([name, $value]) => [name, { $value, $type: "color" }])) })
const own = (id: string, path: string, content: string, level = "product") => put(open(id), `constitution/${level}/${path.slice("docs/constitution/".length)}`, content)
const A = "core-principles/A"

/** The product and the global constitution, both checked. */
function checked(files: { product?: Record<string, string>; global?: Record<string, string> }): void {
  if (files.product) commit(product, files.product)
  if (files.global) {
    commit(global, files.global)
    connect()
  }
  run("save", result([...marks().values()]))
  assert.deepEqual(due(), [])
}

describe("what is due in the product", () => {
  test("the entries of the first run count as checked, a new and a changed one is due until it is saved", () => {
    commit(product, { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) })
    assert.deepEqual(due(), [])
    commit(product, { [PRINCIPLES]: principles({ A: "One.", B: "Other.", C: "Three." }) })
    const lines = ["due: product core-principles: B", "due: product core-principles: C"]
    assert.deepEqual(due(), lines)
    assert.deepEqual(due(), lines)
    assert.deepEqual(save(["product core-principles/B"]), [])
    assert.deepEqual(due(), lines.slice(1))
    save(["product core-principles/C"])
    assert.deepEqual(due(), [])
    assert.deepEqual(features(), [])
    assert.deepEqual(run("notice"), [])
  })

  test("only the merged state counts, not what is checked out or uncommitted", () => {
    due()
    git(product, "checkout", "-q", "-b", "feature/x")
    commit(product, { [PRINCIPLES]: principles({ A: "One." }) })
    put(product, GLOSSARY, "# Glossary\n\n**Order**:\nPaid.\n")
    assert.deepEqual(due(), [])
  })

  test("where it comes from, what it overrules, its lists and line ends change nothing", () => {
    checked({ product: { [PRINCIPLES]: principles({ A: "One." }) } })
    commit(product, { [PRINCIPLES]: principles({ A: "One.\nOverrules: Z\n\n#### Comes from\n- \"x\" (F-1)\n\n#### Generalises\n- X (SALE-1)" }).replaceAll("\n", "\r\n") })
    assert.deepEqual(due(), [])
  })

  test("a renamed entry is not due, a changed one under its new name is", () => {
    checked({ product: { [PRINCIPLES]: principles({ A: "One." }), [GLOSSARY]: "# Glossary\n\n**Order**:\nPaid.\n" } })
    commit(product, { [PRINCIPLES]: principles({ B: "One." }), [GLOSSARY]: "# Glossary\n\n**Sale**:\nPaid.\n" })
    assert.deepEqual(due(), [])
    commit(product, { [PRINCIPLES]: principles({ B: "Other." }) })
    assert.deepEqual(due(), ["due: product core-principles: B"])
  })

  test("an entry that says everything with its name is no rename of another one", () => {
    checked({ product: { [PRINCIPLES]: principles({ "No colour": "" }) } })
    commit(product, { [PRINCIPLES]: principles({ "No sound": "" }) })
    assert.deepEqual(due(), ["due: product core-principles: No sound"])
  })

  test("workflow and spec template are never due, a removed entry neither", () => {
    checked({ product: { [PRINCIPLES]: principles({ A: "One." }) } })
    commit(product, { [PRINCIPLES]: null, [WORKFLOW]: "# Workflow\n\n## Before the push\n\n### W\nDo.\n", [TEMPLATE]: file("Spec template", { Short: "Yes." }) })
    assert.deepEqual(due(), [])
    // what was no check before is one in another part
    commit(product, { [TEMPLATE]: null, [STANDARDS]: file("Coding standards", { Short: "Yes." }) })
    assert.deepEqual(due(), ["due: product coding-standards: Short"])
  })

  test("a design system that was imported is named with its import, once", () => {
    due()
    commit(product, { [DESIGN]: "# Design system\n\nComplete.\n", [TOKENS]: tokens({ a: "#fff" }), [IMPORT]: '{ "name": "Acme", "version": "1.2", "points": {} }' })
    const lines = ["due: product design-system: token color.a", "due: product design system: import Acme 1.2"]
    assert.deepEqual(due(), lines)
    assert.deepEqual(due(), lines)
    const points: Finding = { level: "product", part: "design-system", entry: "token color.a", kind: "conflict", place: "app: a.css:1", text: "another white" }
    save(["product design-system/token color.a"], [points, conflict("A", "Order (SALE-1)")], { import: "Acme 1.2" })
    assert.match(text("F-1"), /^# Constitution alignment: Acme 1\.2, A\n/)
    assert.deepEqual(due(), [])
    commit(product, { [IMPORT]: '{ "name": "Acme", "version": "1.3", "points": {} }' })
    assert.deepEqual(due(), [])
  })
})

describe("what is due from the global constitution", () => {
  const W = "# Workflow\n\n## Before the push\n\n### W\nDo.\n"
  const five = {
    [PRINCIPLES]: principles({ A: "One." }),
    [INTERACTION]: "# Interaction principles\n\n## Learnability\n\n### I\nShow.\n",
    [TOKENS]: tokens({ a: "#fff" }),
    [STANDARDS]: file("Coding standards", { S: "Short." }),
    [GLOSSARY]: "# Glossary\n\n**Order**:\nPaid.\n",
    [WORKFLOW]: W,
    [TEMPLATE]: file("Spec template", { Short: "Yes." }),
  }

  test("a first connection: everything in the five checked parts, until it is saved", () => {
    due()
    commit(global, five)
    connect()
    const lines = due()
    assert.deepEqual(lines, ["core-principles: A", "interaction-principles: I", "design-system: token color.a", "coding-standards: S", "glossary: Order"].map((name) => `due: global ${name}`))
    save(lines.map((line) => line.slice("due: ".length).replace(": ", "/")))
    assert.deepEqual(due(), [])
    commit(global, { [PRINCIPLES]: principles({ A: "One.", New: "Yes." }) })
    assert.deepEqual(due(), ["due: global core-principles: New"])
  })

  test("a new or changed one the product overrules is shown once per change, and is due when that ends", () => {
    checked({ product: { [PRINCIPLES]: principles({ B: "Mine.\nOverrules: A" }), [WORKFLOW]: W.replace("Do.", "Mine.") } })
    commit(global, { [PRINCIPLES]: principles({ A: "One." }), [WORKFLOW]: W })
    connect()
    const lines = ["overruled: global core-principles: A, by the product's B", "overruled: global workflow: W, by the product's W"]
    assert.deepEqual(due(), lines)
    save(["global core-principles/A", "global workflow/W"])
    assert.deepEqual(due(), [])
    commit(global, { [WORKFLOW]: W.replace("Do.", "Do more.") })
    assert.deepEqual(due(), lines.slice(1))
    save(["global workflow/W"])

    commit(product, { [PRINCIPLES]: principles({ B: "Mine." }), [WORKFLOW]: null })
    assert.deepEqual(due(), ["due: global core-principles: A"])
    save(["global core-principles/A"])
    assert.deepEqual(due(), [])
  })

  test("a known one that the product overrules later is not shown, and is due when that ends", () => {
    checked({ global: { [PRINCIPLES]: principles({ A: "One." }) } })
    commit(product, { [PRINCIPLES]: principles({ A: "Mine." }) })
    assert.deepEqual(due(), ["due: product core-principles: A"])
    save([`product ${A}`])
    commit(product, { [PRINCIPLES]: null })
    assert.deepEqual(due(), ["due: global core-principles: A"])
  })

  test("a rename that no entry of the product overrules any more is due", () => {
    checked({ product: { [PRINCIPLES]: principles({ A: "Mine." }) }, global: { [PRINCIPLES]: principles({ A: "One." }) } })
    commit(global, { [PRINCIPLES]: principles({ B: "One." }) })
    assert.deepEqual(due(), ["due: global core-principles: B"])
  })

  test("a complete part of the product: no line, until it is complete no more", () => {
    checked({ product: { [DESIGN]: "# Design system\n\nComplete.\n", [TOKENS]: tokens({ b: "#000" }) } })
    commit(global, { [TOKENS]: tokens({ a: "#fff", b: "#111" }) })
    connect()
    assert.deepEqual(due(), [])
    commit(product, { [DESIGN]: null, [TOKENS]: null })
    assert.deepEqual(due(), ["due: global design-system: token color.a", "due: global design-system: token color.b"])
  })

  test("one an open feature overrules: no line while it is open, due when the feature drops it", () => {
    checked({ global: { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) } })
    own("F-1", PRINCIPLES, principles({ A: "Mine.", New: "Mine.\nOverrules: C" }))
    commit(global, { [PRINCIPLES]: principles({ A: "Changed.", B: "Two.", C: "Three." }) })
    assert.deepEqual(due(), [])
    rmSync(open("F-1"), { recursive: true })
    assert.deepEqual(due(), ["due: global core-principles: A", "due: global core-principles: C"])
  })

  test("after the feature is merged it is shown only when the PM did not see its text", () => {
    due()
    commit(global, { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) })
    connect()
    own("F-1", PRINCIPLES, principles({ A: "Mine.", B: "Mine too." }))
    put(open("F-1"), "constitution/record.json", JSON.stringify({ overruled: { [A]: "### A\nOne.", "core-principles/B": "### B\nOld." } }))
    assert.deepEqual(due(), [])
    commit(product, { [PRINCIPLES]: principles({ A: "Mine.", B: "Mine too." }) })
    rmSync(open("F-1"), { recursive: true })
    assert.deepEqual(due(), ["due: product core-principles: A", "due: product core-principles: B", "overruled: global core-principles: B, by the product's B"])
  })

  test("a feature's entry for all products is due once it is merged, also while the feature is open", () => {
    checked({ global: { [PRINCIPLES]: principles({ B: "Two." }) } })
    own("F-1", PRINCIPLES, principles({ A: "One." }), "global")
    assert.deepEqual(due(), [])
    commit(global, { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) })
    assert.deepEqual(due(), ["due: global core-principles: A"])
  })

  test("a global constitution that can't be read: the product's lines come, and nothing about it is saved", () => {
    checked({ global: { [PRINCIPLES]: principles({ A: "One." }) } })
    const before = state()
    renameSync(global, `${global} moved`)
    commit(product, { [PRINCIPLES]: principles({ P: "Mine." }) })
    assert.deepEqual(due(), ["due: product core-principles: P"])
    save(["product core-principles/P"])
    assert.deepEqual([state().global, state().designSystem], [before.global, before.designSystem])
  })

  test("without a docs home that can be read there is an error, and no state", () => {
    rmSync(product, { recursive: true })
    const { status, stdout, stderr } = call("due")
    assert.deepEqual([status, stdout], [2, ""])
    assert.match(stderr, /folder is missing/)
    assert.ok(!existsSync(join(workspace, "docs")))
  })
})

describe("marked entries", () => {
  function onBranch(repo: string, branch: string, files: Record<string, string>): void {
    git(repo, "checkout", "-q", "-b", branch)
    commit(repo, files)
    git(repo, "checkout", "-q", "main")
  }

  for (const [level, repo, branch] of [["product", () => product, "constitution-migration"], ["global", () => global, "constitution/move-up"]] as const) {
    test(`${level}: not due after the merge, unless the text changed before it`, () => {
      connect()
      due()
      commit(repo(), { [GLOSSARY]: "# Glossary\n\n**Order**:\nPaid.\n" })
      onBranch(repo(), branch, { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) })
      run("mark", level, repo(), branch)
      assert.equal(state()[level][A].waits, true)
      // what the base has already is not marked
      const order = [`due: ${level} glossary: Order`]
      assert.deepEqual(due(), order)
      git(repo(), "checkout", "-q", branch)
      commit(repo(), { [PRINCIPLES]: principles({ A: "One.", B: "Changed." }) })
      git(repo(), "checkout", "-q", "main")
      git(repo(), "merge", "-q", branch)
      assert.deepEqual(due(), [`due: ${level} core-principles: B`, ...order])
      assert.equal(state()[level][A].waits, undefined)
    })
  }

  test("before the first check the product's own entries count as checked too", () => {
    commit(product, { [GLOSSARY]: "# Glossary\n\n**Order**:\nPaid.\n" })
    onBranch(product, "constitution-migration", { [PRINCIPLES]: principles({ A: "One." }) })
    run("mark", "product", product, "constitution-migration")
    git(product, "merge", "-q", "constitution-migration")
    assert.deepEqual(due(), [])
  })

  test("an entry that moves up is not due, whichever branch is merged first", () => {
    checked({ product: { [PRINCIPLES]: principles({ A: "One.\n\n#### Comes from\n- \"x\" (F-1)" }) }, global: {} })
    onBranch(global, "constitution/move-up", { [PRINCIPLES]: principles({ A: "One." }) })
    run("mark", "global", global, "constitution/move-up")
    git(global, "merge", "-q", "constitution/move-up")
    assert.deepEqual(due(), [])
    assert.deepEqual(due(), [])
    commit(product, { [PRINCIPLES]: null })
    assert.deepEqual(due(), [])
  })

  test("two products move entries up at the same time: each hears of the other's", () => {
    const script = join(import.meta.dirname, "..", "scripts", "feature-constitution.ts")
    checked({ product: { [PRINCIPLES]: principles({ Z: "Two." }) }, global: { [PRINCIPLES]: principles({ M: "Between." }) } })
    const first = join(root, "first")
    newRepo(first)
    commit(first, { [PRINCIPLES]: principles({ A: "One." }) })
    const moveUp = (repo: string, name: string) => {
      put(root, "names.txt", name)
      return execFileSync(process.execPath, [script, "move-up", repo, global, join(root, "names.txt")], { encoding: "utf8" }).match(/^branch: .*global one (\S+)$/m)![1]
    }
    const branches = [moveUp(first, "A"), moveUp(product, "Z")]
    assert.deepEqual(branches, ["constitution/move-up", "constitution/move-up-2"])
    run("mark", "global", global, branches[1])
    for (const branch of branches) git(global, "merge", "-q", "-m", "merge", branch)
    assert.deepEqual(due(), ["due: global core-principles: A"])
  })

  test("a global entry that says the same as the product's own is due like every other, not overruled", () => {
    checked({ product: { [PRINCIPLES]: principles({ A: "One." }) } })
    commit(global, { [PRINCIPLES]: principles({ A: "One." }) })
    connect()
    assert.deepEqual(due(), ["due: global core-principles: A"])
    save([`global ${A}`])
    assert.deepEqual(due(), [])
    assert.equal(state().global[A].overruled, false)
  })

  test("a branch that is not there is an error", () => {
    assert.equal(call("mark", "product", product, "nowhere").status, 2)
  })
})

describe("files made from the design system", () => {
  const marked = (sum: string, lines = 0) => `${"\n".repeat(lines)}/* product-pipeline design system: ${sum} */\n:root {}\n`

  test("those from another state are named when the design system changed, until the check is saved", () => {
    commit(product, { [TOKENS]: tokens({ a: "#fff" }), "src/none.css": "a {}\n" })
    due()
    const sum = state().designSystem
    commit(product, { "src/new.css": marked(sum), "src/old.css": marked("0123456789ab", 4), "src/late.css": marked("0123456789ab", 5) })
    // the design system is the same, so nothing is looked for
    assert.deepEqual(due(), [])
    commit(product, { [TOKENS]: null })
    const lines = ["out of date: app: src/new.css", "out of date: app: src/old.css"]
    assert.deepEqual(due(), lines)
    assert.deepEqual(due(), lines)
    const old = (path: string): Finding => ({ level: "product", part: "design-system", entry: "token color.a", kind: "out of date", place: `app: ${path}`, text: "made from an older design system" })
    // one is not found yet, and what else is found says nothing about it
    save([], [old("src/new.css"), conflict("A", "app: src/old.css")])
    assert.match(text("F-1"), /- out of date: app: src\/new\.css: made from an older design system/)
    assert.deepEqual(due(), lines)
    assert.equal(state().designSystem, sum)
    // the other one stands in the open alignment
    save([], [old("src/old.css:5")])
    assert.deepEqual(due(), [])
    assert.equal(state().designSystem, "none")
  })

  test("while a code repo can't be read, the design system does not count as compared", () => {
    const other = join(workspace, "repos", "other")
    newRepo(other)
    commit(other, { "old.css": marked("0123456789ab") })
    put(workspace, "pipeline.yaml", `${APP}  - name: other\n    role: code-writing\n`)
    commit(product, { [TOKENS]: tokens({ a: "#fff" }) })
    renameSync(other, `${other} moved`)
    assert.deepEqual(due(), [])
    save([])
    renameSync(`${other} moved`, other)
    assert.deepEqual(due(), ["out of date: other: old.css"])
  })
})

describe("the alignment", () => {
  test("three conflicts of two entries: one feature with the next free ID, then one notice", () => {
    due()
    mkdirSync(open("F-3"), { recursive: true })
    mkdirSync(join(workspace, "features/closed/F-12"), { recursive: true })
    commit(product, { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) })
    const found = [conflict("A", "Order (SALE-1)"), conflict("B", "app: a.ts:3", { text: "two\nlines" }), conflict("A", "Pay (SALE-2)"), { level: "product", part: "core-principles", entry: "B", kind: "look" }]
    assert.deepEqual(save([`product ${A}`, "product core-principles/B"], found), ["opened: F-13"])
    assert.equal(text("F-13"), `# Constitution alignment: A, B

## product core-principles: A

- conflict: Order (SALE-1): does not fit
- conflict: Pay (SALE-2): does not fit

## product core-principles: B

- conflict: app: a.ts:3: two lines
- needs a look at the code
`)
    assert.match(text("F-13", "progress.md"), /^\d{4}-\d{2}-\d{2} constitution alignment opened\n$/)
    assert.deepEqual(due(), [])
    const [line, ...others] = run("notice")
    assert.match(line, /F-13, "Constitution alignment: A, B"/)
    assert.deepEqual(others, [])
    assert.deepEqual(run("notice"), [])
  })

  test("before it is started a later check adds to it, after that it opens a new one", () => {
    due()
    commit(product, { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) })
    save([`product ${A}`, "product core-principles/B"], [conflict("A", "app: a.ts:1"), conflict("B", "app: b.ts:12"), conflict("B", "app: b.ts:1")])
    commit(product, { [PRINCIPLES]: principles({ A: "Other.", B: "Two.", C: "Three." }) })
    assert.deepEqual(save([`product ${A}`, "product core-principles/C"], [conflict("A", "app: a.ts:5"), conflict("C", "app: c.ts:1"), conflict("B", "app: b.ts:2"), conflict("B", "app: b.ts:1", { text: "newer words" })]), ["changed: F-1"])
    // the new text of A takes the place of its findings; B was not due, so what was found for it stays
    assert.equal(text("F-1"), `# Constitution alignment: B, A, C

## product core-principles: B

- conflict: app: b.ts:12: does not fit
- conflict: app: b.ts:2: does not fit
- conflict: app: b.ts:1: newer words

## product core-principles: A

- conflict: app: a.ts:5: does not fit

## product core-principles: C

- conflict: app: c.ts:1: does not fit
`)
    commit(product, { [PRINCIPLES]: principles({ A: "Other.", B: "Two.", C: "Fits now." }) })
    assert.deepEqual(save(["product core-principles/C"]), ["changed: F-1"])
    assert.match(text("F-1"), /^# Constitution alignment: B, A\n(?![^]*c\.ts)/)

    put(open("F-1"), "progress.md", text("F-1", "progress.md") + "2026-12-27 capability map written\n")
    commit(product, { [PRINCIPLES]: principles({ A: "Third.", B: "Two." }) })
    assert.deepEqual(save([`product ${A}`], [conflict("A", "app: a.ts:7")]), ["opened: F-2"])
    assert.doesNotMatch(text("F-1"), /a\.ts:7/)
  })

  test("an overruled entry stands with both texts and comes again only with a new global text", () => {
    checked({ product: { [PRINCIPLES]: principles({ B: "Mine.\nOverrules: A" }) } })
    commit(global, { [PRINCIPLES]: principles({ A: "One\nthing." }) })
    connect()
    save([`global ${A}`], [{ level: "global", part: "core-principles", entry: "A", kind: "overruled", place: "", text: "" }])
    assert.match(text("F-1"), /## global core-principles: A\n\n- overruled\n {2}- the global A: One thing\.\n {2}- the product's B: Mine\.\n$/)
    assert.deepEqual(due(), [])
    commit(global, { [PRINCIPLES]: principles({ A: "Two." }) })
    assert.deepEqual(due(), ["overruled: global core-principles: A, by the product's B"])
    save([`global ${A}`], [{ level: "global", part: "core-principles", entry: "A", kind: "overruled" }])
    assert.match(text("F-1"), /the global A: Two\./)
    assert.doesNotMatch(text("F-1"), /One thing/)
  })

  test("a check that is cut off before the state is saved stays due, and brings nothing twice", () => {
    due()
    const before = readFileSync(join(workspace, "docs/agents/constitution-check.json"), "utf8")
    commit(product, { [PRINCIPLES]: principles({ A: "One." }) })
    save([`product ${A}`], [conflict("A", "app: a.ts:1")])
    const once = text("F-1")
    put(workspace, "docs/agents/constitution-check.json", before)
    assert.deepEqual(due(), ["due: product core-principles: A"])
    save([`product ${A}`], [conflict("A", "app: a.ts:1")])
    assert.deepEqual([text("F-1"), features()], [once, ["F-1"]])
  })

  test("a result that is not as described changes nothing", () => {
    for (const [index, result] of ["{", "[]", JSON.stringify({ checked: [], findings: [conflict("A", "x", { kind: "odd" })] }), JSON.stringify({ checked: [{ level: "product", key: "x" }], findings: [] })].entries()) {
      put(root, `${index}.json`, result)
      const { status, stderr } = call("save", join(root, `${index}.json`))
      assert.equal(status, 2)
      assert.match(stderr, new RegExp(`${index}\\.json: `))
    }
    assert.deepEqual(features(), [])
    assert.ok(!existsSync(join(workspace, "docs")))
  })

  test("a mark stands for one text: an entry that changed after `due` stays due, with its findings saved", () => {
    checked({ product: { [PRINCIPLES]: principles({ Mine: "No.\nOverrules: G" }) } })
    commit(global, { [PRINCIPLES]: principles({ G: "One.", H: "Two." }) })
    connect()
    commit(product, { [PRINCIPLES]: principles({ A: "One.", "B [new] (50%), all": "Two.", Mine: "No.\nOverrules: G" }) })
    const lines = run("due")
    assert.equal(lines.length, 4)
    for (const line of lines) assert.match(line, /^(?:due|overruled): .+ \[[^\s[\]]+\]$/)
    const all = [...marks().values()]
    assert.equal(all.length, 4)

    commit(product, { [PRINCIPLES]: principles({ A: "Changed.", "B [new] (50%), all": "Two.", Mine: "Never.\nOverrules: G", Late: "\nOverrules: H" }) })
    save([])
    assert.deepEqual(run("save", result(all, [conflict("A", "app: a.ts:1")])), ["opened: F-1"])
    assert.match(text("F-1"), /a\.ts:1/)
    // the product's text of an overruled one counts too, and H was to be checked, not to be shown
    assert.deepEqual(due().sort(), [
      "due: product core-principles: A", "due: product core-principles: Late", "due: product core-principles: Mine",
      "overruled: global core-principles: G, by the product's Mine", "overruled: global core-principles: H, by the product's Late",
    ])
  })

  test("a mark that is malformed or names no entry is named, and nothing is written", () => {
    commit(product, { [PRINCIPLES]: principles({ A: "One." }) })
    due()
    commit(product, { [PRINCIPLES]: principles({ A: "Two." }) })
    const before = JSON.stringify(state())
    const [mark] = marks().values()
    for (const wrong of ["core-principles/A", `${mark}0`, mark.replace("/A", "/Z"), mark.replace("product", "global"), ""]) {
      const { status, stderr } = call("save", result([mark, wrong], [conflict("A", "app: a.ts:1")]))
      assert.equal(status, 2, wrong)
      assert.ok(stderr.includes(JSON.stringify(wrong)), stderr)
    }
    assert.deepEqual([features(), JSON.stringify(state())], [[], before])
  })

  test("a mark of the global constitution, which can't be read any more, stays due", () => {
    checked({ global: { [PRINCIPLES]: principles({ A: "One." }) } })
    commit(global, { [PRINCIPLES]: principles({ A: "Two." }) })
    const all = [...marks().values()]
    renameSync(global, `${global} moved`)
    run("save", result(all))
    renameSync(`${global} moved`, global)
    assert.deepEqual(due(), ["due: global core-principles: A"])
  })

  /** Runs the script so that it ends halfway through writing the first file whose path fits. */
  function cutOff(path: RegExp, ...args: string[]): void {
    put(root, "cut-off.mjs", `import fs from "node:fs"
import { syncBuiltinESMExports } from "node:module"
const write = fs.writeFileSync
fs.writeFileSync = (file, text, ...more) => {
  const isIt = ${path}.test(file)
  write(file, isIt ? String(text).slice(0, String(text).length / 2) : text, ...more)
  if (isIt) process.exit(9)
}
syncBuiltinESMExports()
`)
    const [command, ...rest] = args
    const { status } = spawnSync(process.execPath, ["--import", pathToFileURL(join(root, "cut-off.mjs")).href, SCRIPT, command, workspace, ...rest], { encoding: "utf8" })
    assert.equal(status, 9)
  }

  test("a new alignment that is cut off leaves no feature, and one that is added to keeps its text", () => {
    due()
    cutOff(/progress\.md/, "save", result([], [conflict("A", "app: a.ts:1")]))
    assert.deepEqual(features(), [])
    assert.deepEqual(save([], [conflict("A", "app: a.ts:1")]), ["opened: F-1"])
    assert.deepEqual(readdirSync(open("F-1")).sort(), ["constitution-check.md", "progress.md"])
    assert.ok(!existsSync(open("F-2")))
    const before = text("F-1")
    cutOff(/constitution-check\.md/, "save", result([], [conflict("B", "app: b.ts:1")]))
    assert.equal(text("F-1"), before)
    cutOff(/constitution-check\.md/, "split", open("F-1"), "A")
    assert.equal(text("F-1"), before)
  })

  test("split opens a feature with the conflicts of one entry and takes them out", () => {
    due()
    save([], [conflict("A", "app: a.ts:1"), conflict("B", "app: b.ts:1")])
    assert.deepEqual(run("split", open("F-1"), "A"), ["F-2"])
    assert.equal(text("F-2", "constitution-conflicts.md"), "# Constitution conflicts: A\n\n## product core-principles: A\n\n- conflict: app: a.ts:1: does not fit\n")
    assert.deepEqual(readdirSync(open("F-2")), ["constitution-conflicts.md"])
    assert.equal(text("F-1"), "# Constitution alignment: B\n\n## product core-principles: B\n\n- conflict: app: b.ts:1: does not fit\n")
    const { status, stderr } = call("split", open("F-1"), "A")
    assert.equal(status, 2)
    assert.match(stderr, /no entry "A"/)
    assert.deepEqual(features(), ["F-1", "F-2"])
  })
})

describe("what came since a feature's plan", () => {
  test("new and changed entries of both levels, without the feature's own and what does not hold for it", () => {
    checked({ product: { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) }, global: { [PRINCIPLES]: principles({ G: "Yes." }) } })
    mkdirSync(open("F-1"), { recursive: true })
    assert.deepEqual(run("since", open("F-1")), [])
    run("snapshot", open("F-1"))
    assert.deepEqual(run("since", open("F-1")), [])
    own("F-1", PRINCIPLES, principles({ Own: "Mine.", Mine: "Mine.\nOverrules: H" }))
    commit(product, { [PRINCIPLES]: principles({ A: "Other.", Own: "Mine.", C: "Three.", Renamed: "Two." }), [WORKFLOW]: "# Workflow\n\n## Before the push\n\n### W\nDo.\n" })
    commit(global, { [PRINCIPLES]: principles({ G: "No.", H: "Hm." }) })
    const lines = ["since: product core-principles: A", "since: product core-principles: C", "since: global core-principles: G"]
    assert.deepEqual(run("since", open("F-1")), lines)
    // checked by another session or not: it is the feature that is compared
    save(["product core-principles/A", "product core-principles/C", "global core-principles/G"])
    assert.deepEqual(run("since", open("F-1")), lines)
  })

  test("a global constitution that could not be read at the plan brings none of its entries", () => {
    commit(global, { [PRINCIPLES]: principles({ G: "Yes." }) })
    connect()
    renameSync(global, `${global} moved`)
    mkdirSync(open("F-1"), { recursive: true })
    run("snapshot", open("F-1"))
    renameSync(`${global} moved`, global)
    assert.deepEqual(run("since", open("F-1")), [])
  })
})

describe("lines that name a global entry that is gone", () => {
  const behaviour = (...lines: string[]) => ({ "docs/behaviour/sales.md": `# Sales\n\nCode: SALE\n\n### SALE-1 Order\n\nIt works.\n\n${lines.join("\n")}\n` })
  const gone = () => run("gone", product)
  const FOLLOWS = "docs/behaviour/sales.md:9: Follows: A"

  test("a gone one, in all three kinds of lines, also when it was overruled", () => {
    checked({ product: { [PRINCIPLES]: principles({ Mine: "No.\nOverrules: A" }) }, global: { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) } })
    commit(product, { ...behaviour("Follows: B, A", "Exception: A: not here", "Reason: A"), [EXCEPTIONS]: "# Exceptions\n\n### A\n- `src/a.ts`\n" })
    assert.deepEqual(gone(), [])
    commit(global, { [PRINCIPLES]: principles({ B: "Two." }) })
    assert.deepEqual(gone(), ["gone: A: docs/behaviour/sales.md:9: Follows: B, A", "gone: A: docs/behaviour/sales.md:10: Exception: A: not here", `gone: A: ${EXCEPTIONS}:3: ### A`])
  })

  test("a renamed one, before and after the next check, and when its text changed after that", () => {
    checked({ global: { [PRINCIPLES]: principles({ A: "One." }) } })
    commit(product, behaviour("Follows: A"))
    commit(global, { [PRINCIPLES]: principles({ B: "One." }) })
    assert.deepEqual(gone(), [`renamed: A, now B: ${FOLLOWS}`])
    due()
    commit(global, { [PRINCIPLES]: principles({ B: "Other." }) })
    save(["global core-principles/B"])
    assert.deepEqual(gone(), [`renamed: A, now B: ${FOLLOWS}`])
    commit(global, { [PRINCIPLES]: principles({ C: "Other." }) })
    assert.deepEqual(gone(), [`renamed: A, now C: ${FOLLOWS}`])
    due()
    commit(global, { [PRINCIPLES]: principles({ D: "New." }) })
    assert.deepEqual(gone(), [`gone: ${FOLLOWS.replace("docs", "A: docs")}`])
  })

  test("one that the product took over since the worktree branched off: nothing", () => {
    checked({ global: { [PRINCIPLES]: principles({ A: "One." }) } })
    commit(product, behaviour("Follows: A"))
    const worktree = join(root, "worktree")
    git(product, "worktree", "add", "-q", "-b", "feature/x", worktree)
    commit(global, { [PRINCIPLES]: null })
    assert.equal(run("gone", worktree).length, 1)
    commit(product, { [PRINCIPLES]: principles({ A: "Mine now." }) })
    assert.deepEqual(run("gone", worktree), [])
  })

  test("a new name that is not certain: nothing", () => {
    checked({ global: { [PRINCIPLES]: principles({ A: "One." }) } })
    commit(product, behaviour("Follows: A"))
    commit(global, { [PRINCIPLES]: principles({ B: "One.", C: "One." }) })
    assert.deepEqual(gone(), [])
    due()
    assert.deepEqual(gone(), [])
  })

  test("an entry that waits for its merge: nothing, marked or not", () => {
    checked({ global: { [PRINCIPLES]: principles({ B: "Two." }) } })
    commit(product, behaviour("Follows: A"))
    git(global, "checkout", "-q", "-b", "constitution/f1")
    commit(global, { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) })
    git(global, "checkout", "-q", "main")
    assert.deepEqual(gone(), [])
    run("mark", "global", global, "constitution/f1")
    assert.deepEqual(gone(), [])
    // also when the branch is not on this computer
    git(global, "branch", "-q", "-D", "constitution/f1")
    assert.deepEqual(gone(), [])
    // nothing connected can bring it any more
    disconnect()
    assert.deepEqual(gone(), [`gone: A: ${FOLLOWS}`])
    connect()
    // it was renamed before the merge
    commit(global, { [PRINCIPLES]: principles({ B: "Two.", C: "One." }) })
    assert.deepEqual(gone(), [`renamed: A, now C: ${FOLLOWS}`])
  })

  test("one that was there before and comes back on a branch, in an open feature or in the product: nothing", () => {
    checked({ global: { [PRINCIPLES]: principles({ A: "One.", B: "Two." }) } })
    commit(product, behaviour("Follows: A"))
    commit(global, { [PRINCIPLES]: principles({ B: "Two." }) })
    assert.equal(gone().length, 1)

    git(global, "checkout", "-q", "-b", "constitution/f1")
    commit(global, { [PRINCIPLES]: principles({ A: "Again.", B: "Two." }) })
    git(global, "checkout", "-q", "main")
    assert.deepEqual(gone(), [])
    git(global, "branch", "-q", "-D", "constitution/f1")
    assert.equal(gone().length, 1)

    own("F-1", PRINCIPLES, principles({ A: "Again." }), "global")
    assert.deepEqual(gone(), [])
    own("F-1", PRINCIPLES, "# Core principles\n\nremoved: **A**\n", "global")
    assert.equal(gone().length, 1)

    put(product, STANDARDS, file("Coding standards", { A: "Mine." }))
    assert.deepEqual(gone(), [])
  })

  test("a global constitution that can't be read: nothing; the connection ended: every name it had", () => {
    checked({ global: { [PRINCIPLES]: principles({ A: "One." }) } })
    commit(product, behaviour("Follows: A, Own", "Follows: Never known"))
    renameSync(global, `${global} moved`)
    assert.deepEqual(gone(), [])
    put(workspace, "pipeline.yaml", `${APP}global-constitution: other\n`)
    assert.deepEqual(gone(), [])
    disconnect()
    assert.deepEqual(gone(), [`gone: A: ${FOLLOWS}, Own`])
    due()
    assert.deepEqual(gone(), [`gone: A: ${FOLLOWS}, Own`])
  })

  test("without a state file nothing is known, so nothing is printed", () => {
    commit(global, { [PRINCIPLES]: principles({ B: "Two." }) })
    connect()
    commit(product, behaviour("Follows: A"))
    assert.deepEqual(gone(), [])
    disconnect()
    assert.deepEqual(gone(), [])
  })

  test("a name within another entry's name is not meant", () => {
    checked({ global: { [PRINCIPLES]: principles({ A: "One.", "Fast, A": "Two.", "A: always": "Three." }) } })
    commit(product, behaviour("Follows: Fast, A", "Exception: A: always: not here"))
    commit(global, { [PRINCIPLES]: principles({ "Fast, A": "Two.", "A: always": "Three." }) })
    assert.deepEqual(gone(), [])
    commit(product, behaviour("Follows: Fast, A, A"))
    assert.equal(gone().length, 1)
  })
})

describe("searching the code", () => {
  test("places in the merged code of every code repo, without the constitution, the docs tree and binary files", () => {
    const other = join(workspace, "repos", "other")
    newRepo(other)
    put(workspace, "pipeline.yaml", `${APP}  - name: other\n    role: read-only\n  - name: notes\n    role: external-source\n`)
    commit(product, { "src/a b.css": "x {}\n  color: #fff;\r\n", [PRINCIPLES]: principles({ A: "#fff" }), "docs/behaviour/x.md": "#fff\n", "docs/guide.md": "#fff\n", "a.bin": "#fff\0\n" })
    commit(other, { "ä.ts": "const a = '#FFF', b = 12\n" })
    put(product, "src/new.css", "#fff\n")
    assert.deepEqual(run("search", "--text", "#fff"), ["app: docs/guide.md:1: #fff", "app: src/a b.css:2: color: #fff;"])
    assert.deepEqual(run("search", "--regex", "#[fF]{3}", "--regex", "= \\d+$"), ["app: docs/guide.md:1: #fff", "app: src/a b.css:2: color: #fff;", "other: ä.ts:1: const a = '#FFF', b = 12", "other: ä.ts:1: const a = '#FFF', b = 12"])
    assert.deepEqual(run("search", "--text", "nowhere"), [])
    assert.equal(call("search", "--regex", "(").status, 2)
  })

  test("5000 hits in a minified file: 50 lines and how many more, each with its place", () => {
    commit(product, { "dist/app.min.js": `${"x".repeat(300)}${"a='#fff';".repeat(5000)}` })
    for (const pattern of [["--text", "#fff"], ["--regex", "#f{3}"]]) {
      const lines = run("search", ...pattern)
      assert.equal(lines.length, 51)
      assert.equal(lines.at(-1), "… and 4950 more")
      for (const line of lines.slice(0, 50)) {
        assert.match(line, /^app: dist\/app\.min\.js:1: .*#fff/)
        assert.ok(line.length <= "app: dist/app.min.js:1: ".length + 200)
      }
    }
  })

  test("5000 lines with a hit: the same", () => {
    commit(product, { "a.css": "a { color: #fff }\n".repeat(5000) })
    const lines = run("search", "--text", "#fff")
    assert.deepEqual([lines.length, lines.at(-1)], [51, "… and 4950 more"])
  })

  test("--in searches the end of a range, in the files it changed only", () => {
    commit(product, { "a.ts": "word\n", "b.ts": "word\n", "c.ts": "word\n" })
    git(product, "checkout", "-q", "-b", "feature/x")
    commit(product, { "b.ts": "new\nword\n", "c.ts": null })
    git(product, "checkout", "-q", "main")
    assert.deepEqual(run("search", "--text", "word", "--in", "app", "main..feature/x"), ["app: b.ts:2: word"])
    assert.deepEqual(run("search", "--text", "word", "--in", "app", "main..main"), [])
    assert.equal(call("search", "--text", "word", "--in", "app", "main").status, 2)
    assert.equal(call("search", "--text", "word", "--in", "other", "main..feature/x").status, 2)
  })

  test("a code repo that can't be read is named, and the others are searched", () => {
    put(workspace, "pipeline.yaml", `${APP}  - name: other\n    role: code-writing\n`)
    commit(product, { "a.ts": "word\n" })
    const [problem, ...places] = run("search", "--text", "word")
    assert.match(problem, /^other: not searched: .*folder is missing/)
    assert.deepEqual(places, ["app: a.ts:1: word"])
  })
})

test("what another session saves while `due` searches stays", { skip: process.platform === "win32" }, () => {
  checked({ product: { [PRINCIPLES]: principles({ A: "One." }) } })
  commit(product, { [PRINCIPLES]: principles({ B: "One.", C: "New." }), [TOKENS]: tokens({ a: "#fff" }) })
  const file = join(workspace, "docs/agents/constitution-check.json")
  const other = { ...state(), notice: "From the other one." }
  other.product["core-principles/C"] = { checksum: "0123456789ab", name: "C" }
  put(root, "other.json", JSON.stringify(other))
  // a git that lets the other session save in the middle of the search
  put(root, "bin/git", `#!/bin/sh\ncase " $* " in *" grep "*) cp '${join(root, "other.json")}' '${file}';; esac\nPATH="\${PATH#*:}" exec git "$@"\n`)
  chmodSync(join(root, "bin/git"), 0o755)
  const { status, stdout } = spawnSync(process.execPath, [SCRIPT, "due", workspace], { encoding: "utf8", env: { ...process.env, PATH: `${join(root, "bin")}${delimiter}${process.env.PATH}` } })
  assert.equal(status, 0)
  assert.match(stdout, /core-principles: C/)
  const { product: known, notice, designSystem } = state()
  assert.equal(notice, "From the other one.")
  assert.equal(known["core-principles/C"].checksum, "0123456789ab")
  // what `due` decided itself is there too
  assert.equal(known["core-principles/B"].name, "B")
  assert.notEqual(designSystem, other.designSystem)
})

test("a wrong call prints the usage", () => {
  for (const args of [["due", "more"], ["search"], ["search", "--text"], ["save"], ["mark", "feature", product, "x"], ["split", workspace], ["gone", join(root, "nowhere")], ["other"]]) {
    const { status, stderr } = call(args[0], ...args.slice(1))
    assert.equal(status, 2, args.join(" "))
    assert.match(stderr, /^Usage/)
  }
})
