import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative } from "node:path"
import { afterEach, beforeEach, test } from "node:test"

const SCRIPTS = join(import.meta.dirname, "..", "..", "scripts")

let workspace: string
let feature: string
let docs: string
beforeEach(() => {
  workspace = mkdtempSync(join(tmpdir(), "pp-list-2-"))
  feature = join(workspace, "features", "open", "F-31")
  docs = join(workspace, "docs", "behaviour")
  mkdirSync(feature, { recursive: true })
  mkdirSync(docs, { recursive: true })
})
afterEach(() => rmSync(workspace, { recursive: true, force: true }))

// --- commands

function run(script: string, ...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(SCRIPTS, script), ...args], { encoding: "utf8" })
  return { status, out: stdout.trimEnd(), err: stderr }
}
function ok(script: string, ...args: string[]): string {
  const { status, out, err } = run(script, ...args)
  assert.equal(status, 0, `${out}\n${err}`)
  return out
}
const check = (command: string, ...args: string[]) => ok("spec-check.ts", command, feature, docs, ...args)

function write(file: string, text: string) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
}
const read = (file: string) => readFileSync(file, "utf8")

/** Every file under a folder with its text. */
const snapshot = (dir: string) =>
  Object.fromEntries(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .sort()
      .map((file) => [relative(dir, file), read(file)]),
  )

// --- a feature with its tests and the drafts of a check

type Line = { id: string; marks?: string; does: string; expected: string }
const TESTS: Line[] = [
  { id: "LINK-4-1", does: "A link is 13 days old, open it", expected: "the page opens" },
  { id: "LINK-4-2", does: "A link is 14 days old, open it", expected: 'the page says "expired"' },
  { id: "LINK-4-3", does: "A link is 30 days old, open it", expected: 'the page says "expired"' },
  { id: "LINK-4-4", does: "Copy an expired link", expected: "a warning appears" },
]
const testLine = ({ id, marks, does, expected }: Line) => `- **${id}** ${marks ? `(${marks}) ` : ""}${does} → ${expected}`
const listText = (tests: Line[]) =>
  `# Tests: Links\n\nFeature: F-31 · Spec version: 1\n\n## Sharing\n\n### LINK-4 Links expire\n> After 14 days a link no longer works.\n\n${tests.map(testLine).join("\n")}\n`
const writeList = (tests: Line[] = TESTS) => write(join(feature, "tests.md"), listText(tests))

const parts = (word: string) => `\n  Says: says ${word}\n  Does: does ${word}\n  Means: means ${word}\n  Suggestion: the spec is right`
const fine = (id: string) => `- ${id} — as expected — src/link.ts:10`
const gap = (id: string) => `- ${id} — deviation — src/link.ts:${id.slice(-1)}0${parts(id)}`
const unclear = (id: string) => `- ${id} — spec unclear — src/copy.ts:3${parts(id)}`
const byHand = (id: string) => `- ${id} — can't be told from the code`

function save(lines: string[], ...which: string[]) {
  const draft = join(workspace, "draft.md")
  writeFileSync(draft, `${lines.join("\n")}\n`)
  return check("save", draft, "--state", "shop, main, abc1234", ...which)
}

const idsIn = (text: string) => [...text.matchAll(/\*\*([A-Z]+-\d+-[CO]?\d+)\*\*/g)].map((match) => match[1])
const count = (text: string, name: string) => Number(text.match(new RegExp(`^${name}: (\\d+)$`, "m"))?.[1])
/** The numbered points of what `open` printed, each with its block. */
const points = (text: string) => text.split(/\n\n/).filter((block) => /^\d+\. (gap|question),/.test(block))
/** A titled part of what `open` printed. */
const titled = (text: string, title: string) => text.split(/\n\n/).find((block) => block.startsWith(title)) ?? ""

/** One run with three gaps and one test as expected, shown to the PM. */
function threeGaps() {
  writeList()
  save([fine("LINK-4-1"), gap("LINK-4-2"), gap("LINK-4-3"), gap("LINK-4-4")])
  const shown = check("open")
  assert.equal(points(shown).length, 3)
  return shown
}

// --- CHECK-21

test('CHECK-21-1 with three gaps, the answer "1 2 spec, 3 build" settles all three as said', () => {
  threeGaps()
  check("decide", "1=spec", "2=spec", "3=build")
  const after = check("open")
  assert.equal(count(after, "points open"), 0)
  assert.equal(count(after, "with the devs"), 2)
  const devs = titled(after, "With the devs:")
  assert.match(devs, /does LINK-4-2/)
  assert.match(devs, /does LINK-4-3/)
  assert.doesNotMatch(devs, /does LINK-4-4/)
})

test('CHECK-21-3 with three gaps, the answer "1 spec, 7 spec" settles 1 and names that there is no 7', () => {
  threeGaps()
  const { status, out, err } = run("spec-check.ts", "decide", feature, docs, "1=spec", "7=spec")
  assert.match(`${out}\n${err}`, /7: there is no such point/)
  assert.equal(status, 1)
  const after = check("open")
  assert.equal(count(after, "with the devs"), 1)
  assert.equal(count(after, "points open"), 2)
  assert.match(titled(after, "With the devs:"), /does LINK-4-2/)
})

test('CHECK-21-4 after "1 spec" gap 1 stands on a list for the devs with what is expected and where the code differs, and is not open', () => {
  threeGaps()
  check("decide", "1=spec")
  const after = check("open")
  const devs = titled(after, "With the devs:")
  assert.match(devs, /A link is 14 days old, open it → the page says "expired"/)
  assert.match(devs, /does LINK-4-2/)
  assert.match(devs, /src\/link\.ts:20/)
  assert.equal(count(after, "with the devs"), 1)
  assert.equal(count(after, "points open"), 2)
  assert.ok(points(after).every((point) => !point.includes("does LINK-4-2")))
})

test("CHECK-21-7 a gap the PM did not answer comes again in the next check and at the release", () => {
  writeList()
  save([fine("LINK-4-1"), gap("LINK-4-2"), gap("LINK-4-3"), fine("LINK-4-4")])
  assert.equal(points(check("open")).length, 2)
  check("decide", "1=spec")

  assert.deepEqual(idsIn(check("todo")), ["LINK-4-2", "LINK-4-3"])
  save([gap("LINK-4-2"), gap("LINK-4-3")])
  const next = check("open")
  assert.ok(points(next).some((point) => point.includes("does LINK-4-3")), next)

  // at the release the feature's check is looked at once more
  const release = check("open")
  assert.ok(points(release).some((point) => point.includes("does LINK-4-3")), release)
})

test("CHECK-21-8 a question of the check that stays unanswered comes again", () => {
  writeList()
  const draft = [fine("LINK-4-1"), fine("LINK-4-2"), fine("LINK-4-3"), unclear("LINK-4-4")]
  save(draft)
  assert.match(points(check("open"))[0], /^1\. question/)
  assert.deepEqual(idsIn(check("todo")), ["LINK-4-4"])
  save([unclear("LINK-4-4")])
  const again = points(check("open"))
  assert.equal(again.length, 1)
  assert.match(again[0], /^1\. question[\s\S]*does LINK-4-4/)
})

test('CHECK-21-9 in an own build "1 spec" makes no list for the devs, and the gap stays open until the fix passed', () => {
  threeGaps()
  check("decide", "--own", "1=spec")
  const after = check("open")
  assert.equal(count(after, "with the devs"), 0)
  assert.doesNotMatch(after, /With the devs:/)
  assert.equal(count(after, "points open"), 3)
  assert.ok(points(after).some((point) => point.includes("does LINK-4-2")))

  save([fine("LINK-4-2"), gap("LINK-4-3"), gap("LINK-4-4")])
  const fixed = check("open")
  assert.equal(count(fixed, "points open"), 2)
  assert.ok(points(fixed).every((point) => !point.includes("does LINK-4-2")))
})

// --- CHECK-22

test('CHECK-22-1 "4 is built by now" counts test 4 as fulfilled, without a new check and without a reason', () => {
  writeList()
  save([gap("LINK-4-1"), gap("LINK-4-2"), gap("LINK-4-3"), gap("LINK-4-4")])
  assert.match(points(check("open"))[3], /does LINK-4-4/)
  const runs = readdirSync(join(feature, "checks")).filter((name) => name.startsWith("run-"))
  check("decide", "4=overruled")
  const after = check("open")
  assert.equal(count(after, "as expected"), 1)
  assert.equal(count(after, "points open"), 3)
  assert.deepEqual(readdirSync(join(feature, "checks")).filter((name) => name.startsWith("run-")), runs)
})

test('CHECK-22-2 after overruling test 4, "check everything" does not check test 4 again', () => {
  writeList()
  save([gap("LINK-4-1"), gap("LINK-4-2"), gap("LINK-4-3"), gap("LINK-4-4")])
  check("open")
  assert.deepEqual(idsIn(check("todo", "--all")), ["LINK-4-1", "LINK-4-2", "LINK-4-3", "LINK-4-4"])
  check("decide", "4=overruled")
  assert.deepEqual(idsIn(check("todo", "--all")), ["LINK-4-1", "LINK-4-2", "LINK-4-3"])
})

const TREE = "# Sharing\n\nCode: LINK\n\nLinks.\n\n### LINK-4 Links expire\nAfter 14 days a link no longer works.\n"

/** A feature with its change and tests, checked once, test 4-2 overruled. */
function checkedFeature() {
  write(join(docs, "sharing.md"), TREE.replace("14 days", "7 days"))
  writeList(TESTS.slice(0, 2))
  write(join(feature, "change.md"), "# Change: x\n\n## MODIFIED\n\n### LINK-4 Links expire\nAfter 14 days a link no longer works.\n")
  save([fine("LINK-4-1"), gap("LINK-4-2")])
  check("open")
  check("decide", "1=overruled")
}
function release() {
  ok("merge-change.ts", feature, docs)
  ok("spec-check.ts", "hand-over", feature, workspace, docs)
}

test("CHECK-22-3 after the release, checking the capability again leaves the overruled test out", () => {
  checkedFeature()
  release()
  assert.deepEqual(idsIn(ok("spec-check.ts", "todo", workspace, docs, "--all", "--only", "Sharing")), ["LINK-4-1"])
})

test("CHECK-22-4 an overruled test that changed with its behaviour is checked again", () => {
  writeList()
  save([fine("LINK-4-1"), gap("LINK-4-2"), fine("LINK-4-3"), fine("LINK-4-4")])
  check("open")
  check("decide", "1=overruled")
  assert.equal(check("todo"), "Nothing to check.")
  writeList(TESTS.map((one) => (one.id === "LINK-4-2" ? { ...one, expected: 'the page says "gone for good"' } : one)))
  assert.deepEqual(idsIn(check("todo")), ["LINK-4-2"])
})

// --- CHECK-23

test("CHECK-23-1 a test that neither a computer nor reading the code settles stands on the list for testing by hand", () => {
  writeList()
  save([fine("LINK-4-1"), fine("LINK-4-2"), fine("LINK-4-3"), byHand("LINK-4-4")])
  const shown = check("open")
  assert.match(titled(shown, "Test by hand:"), /Copy an expired link → a warning appears/)
  assert.equal(count(shown, "points open"), 0)
})

// --- CHECK-24

const today = () => new Date().toLocaleDateString("sv")

test("CHECK-24-1 a run is saved with its date, the state of the code and all verdicts", () => {
  writeList()
  const before = today()
  save([fine("LINK-4-1"), gap("LINK-4-2"), unclear("LINK-4-3"), byHand("LINK-4-4")])
  const saved = read(join(feature, "checks", "run-1.md"))
  assert.ok([before, today()].some((day) => saved.includes(`Date: ${day}`)), saved)
  assert.match(saved, /Checked: shop, main, abc1234/)
  for (const [id, verdict] of [["LINK-4-1", "as expected"], ["LINK-4-2", "deviation"], ["LINK-4-3", "spec unclear"], ["LINK-4-4", "can't be told from the code"]])
    assert.match(saved, new RegExp(`${id} .*— ${verdict}`))
})

test("CHECK-24-2 a second run leaves the file of the first run unchanged", () => {
  writeList()
  save([fine("LINK-4-1"), gap("LINK-4-2"), fine("LINK-4-3"), fine("LINK-4-4")])
  const first = read(join(feature, "checks", "run-1.md"))
  save([fine("LINK-4-2")])
  assert.equal(read(join(feature, "checks", "run-1.md")), first)
  assert.ok(existsSync(join(feature, "checks", "run-2.md")))
})

test("CHECK-24-3 a later run checks only what is not as expected, never checked or changed, and says what is closed and what is open", () => {
  writeList()
  save([fine("LINK-4-1"), gap("LINK-4-2"), gap("LINK-4-3"), fine("LINK-4-4")])
  check("open")
  check("decide", "1=spec", "2=spec")
  const added: Line = { id: "LINK-4-5", does: "A link is new, open it", expected: "the page opens" }
  writeList([...TESTS.map((one) => (one.id === "LINK-4-4" ? { ...one, expected: "a red warning appears" } : one)), added])

  assert.deepEqual(idsIn(check("todo")), ["LINK-4-2", "LINK-4-3", "LINK-4-4", "LINK-4-5"])
  save([fine("LINK-4-2"), gap("LINK-4-3"), fine("LINK-4-4"), fine("LINK-4-5")])
  const shown = check("open")
  const closed = titled(shown, "Closed since the last run:")
  assert.match(closed, /A link is 14 days old/)
  assert.doesNotMatch(closed, /A link is 30 days old/)
  const stillOpen = [...points(shown), titled(shown, "With the devs:")].join("\n")
  assert.match(stillOpen, /does LINK-4-3/)
  assert.doesNotMatch(stillOpen, /does LINK-4-2/)
})

test('CHECK-24-4 "check everything" checks all tests that are not overruled', () => {
  writeList()
  save([fine("LINK-4-1"), gap("LINK-4-2"), fine("LINK-4-3"), byHand("LINK-4-4")])
  check("open")
  check("decide", "1=overruled")
  assert.deepEqual(idsIn(check("todo", "--all")), ["LINK-4-1", "LINK-4-3", "LINK-4-4"])
})

test("CHECK-24-5 the release puts the last results into the workspace, and the runs stay in the feature folder", () => {
  checkedFeature()
  assert.ok(existsSync(join(feature, "checks", "run-1.md")))
  assert.ok(!existsSync(join(workspace, "checks")))
  release()
  assert.ok(existsSync(join(feature, "checks", "run-1.md")))
  const taken = read(join(workspace, "checks", "run-1.md"))
  assert.match(taken, /LINK-4-1 .*— as expected/)
  assert.match(taken, /LINK-4-2 .*— deviation/)
  assert.match(read(join(workspace, "checks", "decisions.md")), /LINK-4-2 .*overruled/)
})

// --- CHECK-26

/** A list with one test of each way of being covered, and one with a functional test. */
function coveredFeature() {
  const tests = TESTS.map((one) => (one.id === "LINK-4-4" ? { ...one, marks: "skipped" } : one))
  writeList(tests)
  write(join(workspace, "code", "tests", "functional", "link.test.ts"), 'test("LINK-4-1 13 days old the page opens", () => {})\n')
  save([fine("LINK-4-2"), byHand("LINK-4-3")], "--only", "LINK-4-2,LINK-4-3")
  return join(workspace, "code", "tests", "functional")
}
const compare = (tests: string) => run("tests.ts", "compare", feature, docs, tests)

test("CHECK-26-6 a test with no functional test, verdict, place on the list by hand or mark is reported as not covered", () => {
  const tests = coveredFeature()
  const complete = compare(tests)
  assert.equal(complete.status, 0, complete.out + complete.err)
  writeList([...TESTS.map((one) => (one.id === "LINK-4-4" ? { ...one, marks: "skipped" } : one)), { id: "LINK-4-5", does: "Rename a link", expected: "it keeps its age" }])
  const { status, out } = compare(tests)
  assert.equal(status, 1, out)
  assert.match(out, /^missing: LINK-4-5 /m)
  assert.match(out, /^without a result: LINK-4-5$/m)
})

test("CHECK-26-7 a functional test in the repo whose ID stands on no list is named", () => {
  const tests = coveredFeature()
  assert.doesNotMatch(compare(tests).out, /on no list/)
  write(join(tests, "stray.test.ts"), 'test("LINK-9-1 nobody asked for this", () => {})\n')
  const { out } = compare(tests)
  assert.match(out, /^on no list: LINK-9-1 .*stray\.test\.ts$/m)
  assert.doesNotMatch(out, /on no list: LINK-4-1/)
})

// --- CHECK-31

test("CHECK-31-4 a result the build decided stands on the list, marked as decided by the build", () => {
  writeList([...TESTS.slice(0, 2), { id: "LINK-4-3", marks: "unclear", does: "Open a link of a deleted page", expected: "? What does the visitor see?" }])
  ok("tests.ts", "mark", feature, "LINK-4-3", "decided by the build", "the visitor sees that the page is gone")
  assert.match(read(join(feature, "tests.md")), /^- \*\*LINK-4-3\*\* \(decided by the build\) Open a link of a deleted page → the visitor sees that the page is gone$/m)
})
