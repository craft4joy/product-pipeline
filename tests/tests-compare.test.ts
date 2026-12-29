import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, beforeEach, describe, test } from "node:test"

const SCRIPTS = join(import.meta.dirname, "..", "scripts")
let root: string
let feature: string
let tree: string
let repo: string
before(() => (root = mkdtempSync(join(tmpdir(), "pp-compare-"))))
after(() => rmSync(root, { recursive: true, force: true }))
beforeEach(() => {
  const dir = mkdtempSync(join(root, "case-"))
  feature = join(dir, "features", "open", "F-31")
  repo = join(dir, "shop")
  tree = join(repo, "docs", "behaviour")
  for (const folder of [feature, join(tree, "tests"), join(repo, "tests", "functional"), join(repo, "tests", "performance")]) mkdirSync(folder, { recursive: true })
  writeFileSync(join(feature, "tests.md"), `# Tests: x

Feature: F-31 · Spec version: 1

## Sharing

### LINK-4 Links expire
> x

- **LINK-4-1** a → b
- **LINK-4-2** (performance) c → d
- **LINK-4-3** (skipped) e → f
- **LINK-4-4** g → h

## Left out

- **F-31-O1** (left out) i → none
`)
})
const functional = (text: string, name = "a.test.ts", folder = "functional") => writeFileSync(join(repo, "tests", folder, name), text)
const run = (script: string, ...args: string[]) => spawnSync(process.execPath, [join(SCRIPTS, script), ...args], { encoding: "utf8" })
const compare = (...where: string[]) => {
  const { status, stdout, stderr } = run("tests.ts", "compare", feature, tree, ...(where.length ? where : [join(repo, "tests/functional"), join(repo, "tests/performance")]))
  return { status, lines: stdout.trimEnd().split("\n"), stderr }
}
function verdicts(draft: string) {
  const file = join(feature, "..", "draft.md")
  writeFileSync(file, draft)
  const { status, stdout } = run("spec-check.ts", "save", feature, tree, file, "--state", "x", "--only", [...draft.matchAll(/^- (\S+-\d+-O?\d+)/gm)].map((match) => match[1]).join(","))
  assert.equal(status, 0, stdout)
}

describe("the list against the functional tests", () => {
  test("names every test without a result, by its text, and gives the IDs for the verdicts", () => {
    const { status, lines } = compare()
    assert.equal(status, 1)
    assert.deepEqual(lines, ["missing: LINK-4-1 a → b", "missing: LINK-4-2 c → d", "missing: LINK-4-4 g → h", "missing: F-31-O1 i → none", "without a result: LINK-4-1,LINK-4-2,LINK-4-4,F-31-O1", "run by a computer: 0", "judged by an AI: 0", "by hand: 0", "overruled: 0", "skipped: 1"])
    assert.match(run("spec-check.ts", "todo", feature, tree, "--only", "LINK-4-1,F-31-O1").stdout, /LINK-4-1[\s\S]*F-31-O1/)
    assert.doesNotMatch(run("spec-check.ts", "todo", feature, tree, "--only", "LINK-4-1,F-31-O1").stdout, /LINK-4-2/)
  })

  test("a functional or performance test, a verdict, the list for testing by hand and an overruled test each count", () => {
    functional('test("LINK-4-1 a", () => {})\n')
    functional('test("LINK-4-2 c", () => {})\n', "b.test.ts", "performance")
    verdicts("- LINK-4-4 — can't be told from the code\n- F-31-O1 — deviation — a.ts:1\n  Says: a\n  Does: b\n  Means: c\n  Suggestion: d\n")
    assert.deepEqual(compare(), { status: 0, lines: ["run by a computer: 2", "judged by an AI: 1", "by hand: 1", "overruled: 0", "skipped: 1"], stderr: "" })
    run("spec-check.ts", "open", feature, tree)
    run("spec-check.ts", "decide", feature, tree, "1=overruled")
    assert.ok(compare().lines.includes("overruled: 1"))
  })

  test("an ID counts only as a whole, also in names that take no hyphen, and only in these two buckets", () => {
    functional('test("LINK-4-12 a", () => {})\n// XLINK-4-1\n')
    writeFileSync(join(repo, "tests", "unit.test.ts"), 'test("LINK-4-1", () => {})\n')
    assert.ok(compare().lines.includes("missing: LINK-4-1 a → b"))
    functional("def test_LINK_4_1_opens():\n  pass\nfunc TestLINK_4_4_x() {}\n", "b.py")
    assert.ok(!compare().lines.some((line) => /missing: LINK-4-[14] /.test(line)))
  })

  test("a test left out or of a criterion alone needs a verdict", () => {
    functional('test("F-31-O1 i", () => {})\n')
    assert.ok(compare().lines.includes("missing: F-31-O1 i → none"))
  })

  test("names each functional test whose ID stands on no list, next to the docs tree or of any open feature", () => {
    writeFileSync(join(tree, "tests", "pages.md"), "# Tests: Pages\n\n### PAGE-1 x\n> x\n\n- **PAGE-1-1** a → b\n\nNumbers used before: 2\n")
    mkdirSync(join(feature, "..", "F-32"))
    writeFileSync(join(feature, "..", "F-32", "tests.md"), "# Tests: y\n\nFeature: F-32 · Spec version: 1\n\n## Pages\n\n### PAGE-7 y\n> y\n\n- **PAGE-7-1** a → b\n")
    functional('test("PAGE-1-1 a")\ntest("PAGE-7-1 a")\ntest("PAGE-1-2 old")\ntest("UTF-8-1 is no ID of ours")\n')
    assert.deepEqual(compare().lines.filter((line) => line.startsWith("on no list")), [`on no list: PAGE-1-2 ${join(repo, "tests/functional/a.test.ts")}`])
  })

  test("in a round of changes it names what an AI has to judge again, also with an older verdict", () => {
    functional('test("LINK-4-1 a", () => {})\n')
    functional('test("LINK-4-2 c", () => {})\n', "b.test.ts", "performance")
    verdicts("- LINK-4-4 — as expected — a.ts:1\n- F-31-O1 — as expected — a.ts:1\n")
    const { status, stdout } = run("tests.ts", "compare", feature, tree, join(repo, "tests/functional"), join(repo, "tests/performance"), "--again", "LINK-4")
    assert.equal(status, 0)
    assert.match(stdout, /^to judge again: LINK-4-4$/m)
  })

  test("takes files and patterns too, and refuses a folder that isn't there", () => {
    functional('test("LINK-4-1 a")\n', "x.spec.ts")
    assert.ok(!compare(join(repo, "tests/functional/*.spec.ts")).lines.some((line) => line.startsWith("missing: LINK-4-1")))
    assert.equal(run("tests.ts", "compare", feature, tree, join(repo, "nope")).status, 1)
    assert.ok(run("tests.ts", "compare", feature, tree).stdout.includes("missing: LINK-4-1"))
  })
})
