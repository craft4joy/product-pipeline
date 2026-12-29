import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, beforeEach, describe, test } from "node:test"
import { fingerprint, parseList, renderList } from "../scripts/test-list.ts"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "tests.ts")

const SAMPLE = `# Tests: Links that expire

Feature: F-31 · Spec version: 2

## Sharing

### LINK-4 Links expire
> After 14 days a link no longer works.

- **LINK-4-1** A link is 13 days old, open it → the page opens
- **LINK-4-2** A link is 14 days old, open it → the page says "This link has **expired**" — nothing else → no way back
- **LINK-4-5** (performance) Open the list with 3000 links → it stands there within 3 seconds
- **LINK-4-6** (unclear) Open a link of a deleted page → ? What does the visitor see?

Numbers used before: 3, 4

### LINK-7 Copy a link
> A link can be copied with one click.

Affected: the copied link can have expired

- **LINK-7-1** Copy an expired link → the message says that it has expired

## Acceptance criteria

- An expired link never shows the page — LINK-4-2, LINK-7-1
- The help names the 14 days — also in print — F-31-C1

### Tests of a criterion alone

- **F-31-C1** Open the help → it says "14 days"

## Left out

- **F-31-O1** (left out) Look for a setting for the number of days → there is none
`

const TREE = `# Sharing

Code: LINK

### LINK-4 Links expire
Links last for ever.

### LINK-7 Copy a link
A link can be copied with one click.

### LINK-8 Short links
A link can be shortened.
Reason: long ones break in mails.
`
const CHANGE = `# Change: Links that expire

Feature: F-31

## ADDED

### LINK-9 Expired links are listed
The PM sees all expired links in one list.

## MODIFIED

### LINK-4 Links expire
After 14 days a link no longer works.
Reason: old links leak.

## REMOVED

### LINK-8 Short links
Reason: nobody used them.
`
const spec = (version: number, criteria: string) => `# Spec: Links that expire

Feature: F-31 · Version: ${version}

## Changed behaviours

## Acceptance criteria

${criteria}

## Out of scope

## Open questions
`
const CRITERIA = "- An expired link never shows\n  the page\n- The help names the 14 days"
const DRAFT = `## Sharing

### LINK-4 Links expire

- **new-1** A link is 13 days old, open it → the page opens
- **new-2** A link is 14 days old, open it → the page says "expired"

### LINK-7

Affected: the copied link can have expired

- **new** Copy an expired link → the message says that it has expired

### LINK-8
- **new** (gone) Look for a way to shorten a link → there is none

### LINK-9
- **new** One link has expired, open the list → it stands there

## Acceptance criteria

- An expired link never shows the page — new-2
- The help names the 14 days — new-3

### Tests of a criterion alone

- **new-3** Open the help → it says "14 days"

## Left out

- **new** (left out) Look for a setting for the days → there is none
`

let root: string
let feature: string
let tree: string
before(() => (root = mkdtempSync(join(tmpdir(), "pp list-"))))
after(() => rmSync(root, { recursive: true, force: true }))
beforeEach(() => {
  const dir = mkdtempSync(join(root, "case-"))
  feature = join(dir, "F-31")
  tree = join(dir, "docs", "behaviour")
  mkdirSync(feature)
  mkdirSync(tree, { recursive: true })
  writeFileSync(join(tree, "sharing.md"), TREE)
  writeFileSync(join(feature, "change.md"), CHANGE)
  writeFileSync(join(feature, "spec.md"), spec(1, CRITERIA))
  writeFileSync(join(feature, "out-of-scope.md"), "# Out of scope\n\n- **A setting for the days** — not done\n")
})

function run(command: string, ...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, command, ...args], { encoding: "utf8" })
  return { status, out: stdout.trimEnd(), err: stderr }
}
function take(draft: string) {
  const file = join(root, "draft.md")
  writeFileSync(file, draft)
  return run("take", feature, tree, file)
}
const listText = () => readFileSync(join(feature, "tests.md"), "utf8")
const edit = (file: string, from: string | RegExp, to: string) => writeFileSync(file, readFileSync(file, "utf8").replace(from, to))

describe("the form of the list", () => {
  test("a list is read and written unchanged", () => assert.equal(renderList(parseList(SAMPLE)), SAMPLE))

  test("only the first arrow splits, and a criterion ends where only test IDs follow", () => {
    const list = parseList(SAMPLE)
    const [section] = list.capabilities[0].sections
    assert.deepEqual(section.tests[1], { id: "LINK-4-2", marks: [], does: "A link is 14 days old, open it", expected: 'the page says "This link has **expired**" — nothing else → no way back' })
    assert.deepEqual(section.used, [3, 4])
    assert.deepEqual(section.tests[2].marks, ["performance"])
    assert.deepEqual(list.criteria[1], { text: "The help names the 14 days — also in print", tests: ["F-31-C1"] })
  })

  test("the fingerprint goes by the text and not by marks of the build", () => {
    const one = { id: "LINK-4-1", marks: [], does: "a", expected: "b" }
    assert.match(fingerprint(one), /^[0-9a-f]{8}$/)
    assert.equal(fingerprint(one), fingerprint({ ...one, marks: ["skipped"] }))
    assert.notEqual(fingerprint(one), fingerprint({ ...one, expected: "c" }))
  })
})

describe("taking a draft", () => {
  test("gives numbers, names and texts, and covers everything", () => {
    assert.deepEqual(take(DRAFT), { status: 0, out: "Written: 7 tests.", err: "" })
    const text = listText()
    for (const line of [
      "Feature: F-31 · Spec version: 1",
      "### LINK-4 Links expire\n> After 14 days a link no longer works.\n\n- **LINK-4-1** A link is 13",
      "- **LINK-4-2** A link is 14 days old, open it → the page says \"expired\"",
      "### LINK-8 Short links\n> A link can be shortened.\n\n- **LINK-8-1** (gone)",
      "- An expired link never shows the page — LINK-4-2",
      "- The help names the 14 days — F-31-C1",
      "- **F-31-O1** (left out)",
    ]) assert.ok(text.includes(line), `${line}\n---\n${text}`)
    assert.doesNotMatch(text.replace(/<!-- new here: .* -->/, ""), /old links leak|new/)
    assert.deepEqual(run("check", feature, tree), { status: 0, out: "", err: "" })
    assert.equal(run("due", feature, tree).out, "Nothing to write.")
  })

  test("a changed behaviour starts from its tests next to the docs tree", () => {
    mkdirSync(join(tree, "tests"))
    writeFileSync(join(tree, "tests", "sharing.md"), "# Tests: Sharing\n\n### LINK-4 Links expire\n> Links last for ever.\n\n- **LINK-4-3** Open an old link → the page opens\n\nNumbers used before: 1, 2\n")
    assert.match(run("due", feature, tree).out, /LINK-4-3\*\* Open an old link/)
    assert.equal(take(DRAFT).status, 0)
    assert.match(listText(), /- \*\*LINK-4-4\*\* A link is 13[^\n]*\n- \*\*LINK-4-5\*\*[^\n]*\n\nNumbers used before: 1, 2, 3\n/)
  })

  test("only what changed is due, and all other sections stay as they are", () => {
    take(DRAFT)
    const first = listText()
    edit(join(feature, "change.md"), "The PM sees all expired links in one list.", "The PM sees all expired links in one list, newest first.")
    writeFileSync(join(feature, "spec.md"), spec(2, CRITERIA))
    const due = run("due", feature, tree).out
    assert.match(due, /LINK-9/)
    assert.doesNotMatch(due, /### LINK-4|### LINK-8/)
    assert.equal(take("### LINK-9\n- **LINK-9-1** One link has expired, open the list → it stands there\n- **new** Two have expired → the newer one stands first\n").status, 0)
    const cut = (text: string) => text.replace(/### LINK-9[\s\S]*?(?=\n## )/, "").replace(/Spec version: \d/, "").replace(/<!-- new here: .* -->/, "")
    assert.equal(cut(listText()), cut(first))
    assert.match(listText(), /LINK-9-2\*\* Two/)
    assert.match(listText(), /Spec version: 2/)
  })

  test("a number is never given twice, neither for a behaviour nor for a criterion", () => {
    take(DRAFT)
    edit(join(feature, "change.md"), "After 14 days a link", "After 15 days a link")
    writeFileSync(join(feature, "spec.md"), spec(2, "- An expired link never shows the page\n- The help says 15"))
    const { status, out } = take("### LINK-4\n- **new-1** 15 days old → expired\n## Acceptance criteria\n- An expired link never shows the page — new-1\n- The help says 15 — new-2\n### Tests of a criterion alone\n- **new-2** Open the help → 15\n")
    assert.equal(status, 0, out)
    assert.match(listText(), /\*\*LINK-4-3\*\* 15 days old → expired\n\nNumbers used before: 1, 2\n/)
    assert.match(listText(), /The help says 15 — F-31-C2/)
    assert.match(listText(), /Numbers used before: F-31-C1/)
  })

  test("a behaviour that left the change leaves the list, and its numbers are not given again", () => {
    take(DRAFT)
    const text = readFileSync(join(feature, "change.md"), "utf8")
    edit(join(feature, "change.md"), /### LINK-9[\s\S]*?(?=## MODIFIED)/, "")
    assert.equal(take("").status, 0)
    assert.doesNotMatch(listText(), /### LINK-9/)
    writeFileSync(join(feature, "change.md"), text)
    assert.equal(take("### LINK-9\n- **new** a → b\n").status, 0)
    assert.match(listText(), /LINK-9-2\*\* a → b/)
  })

  test("when a behaviour leaves the change, the list follows also when nothing else is due", () => {
    assert.equal(take(DRAFT.replace(/### LINK-7[\s\S]*?(?=### LINK-8)/, "")).status, 0)
    edit(join(feature, "change.md"), /### LINK-9[\s\S]*?(?=## MODIFIED)/, "")
    writeFileSync(join(feature, "spec.md"), spec(2, CRITERIA))
    assert.equal(run("due", feature, tree).out, "Nothing to write.")
    assert.doesNotMatch(listText(), /### LINK-9/)
    assert.match(listText(), /Spec version: 2/)
  })

  test("an affected behaviour is asked about again when the change moved, and can leave the list", () => {
    take(DRAFT)
    assert.doesNotMatch(run("due", feature, tree).out, /LINK-7/)
    edit(join(feature, "change.md"), "After 14 days a link", "After 15 days a link")
    const { out } = run("due", feature, tree)
    assert.match(out, /affected until now[^\n]*\n### LINK-7[\s\S]*Affected: the copied link can have expired/)
    const link4 = "### LINK-4\n- **LINK-4-1** 15 days old → expired\n"
    assert.equal(take(link4 + "### LINK-7\nAffected: no longer\n## Acceptance criteria\n- An expired link never shows the page — LINK-4-1\n").status, 0)
    assert.doesNotMatch(listText(), /### LINK-7/)
    assert.equal(run("due", feature, tree).out, "Nothing to write.")
  })

  test("a changed behaviour that was not built leaves the list by itself, and its numbers stay used", () => {
    take(DRAFT.replace(/### LINK-7[\s\S]*?(?=### LINK-8)/, ""))
    run("mark", feature, "LINK-4-1", "skipped")
    const change = readFileSync(join(feature, "change.md"), "utf8")
    edit(join(feature, "change.md"), /## MODIFIED[\s\S]*?(?=## REMOVED)/, "")
    writeFileSync(join(feature, "spec.md"), spec(2, "- The help names the 14 days"))
    assert.doesNotMatch(run("due", feature, tree).out, /LINK-4/)
    assert.doesNotMatch(listText(), /### LINK-4/)
    assert.deepEqual(run("check", feature, tree), { status: 0, out: "", err: "" })
    writeFileSync(join(feature, "change.md"), change)
    assert.equal(take("### LINK-4\n- **new** a → b\n").status, 0)
    assert.match(listText(), /LINK-4-3\*\* a → b/)
  })

  test("a number used before stays used when an affected behaviour leaves and comes back", () => {
    const seven = (tests: string) => `### LINK-7\nAffected: x\n${tests}`
    take(DRAFT)
    take(seven("- **LINK-7-1** a → b\n- **new** c → d\n"))
    take(seven("- **LINK-7-1** a → b\n"))
    take(seven("").replace("Affected: x", "Affected: no longer"))
    assert.doesNotMatch(listText(), /### LINK-7/)
    assert.equal(take(seven("- **new** e → f\n")).status, 0)
    assert.match(listText(), /LINK-7-3\*\* e → f/)
  })

  test("the last test for something left out goes with its point", () => {
    take(DRAFT)
    writeFileSync(join(feature, "out-of-scope.md"), "# Out of scope\n")
    run("due", feature, tree)
    assert.equal(take("## Left out\n").status, 0)
    assert.doesNotMatch(listText(), /F-31-O1\*\*/)
  })

  test("a wrong test is due again although its behaviour stays as it is", () => {
    take(DRAFT)
    const { out } = run("due", feature, tree, "--again", "LINK-4")
    assert.match(out, /### LINK-4[\s\S]*LINK-4-2\*\*/)
    assert.doesNotMatch(out, /### LINK-9/)
    assert.equal(take('### LINK-4\n- **LINK-4-1** A link is 13 days old, open it → the page opens\n- **LINK-4-2** A link is 14 days old, open it → the page says "gone"\n').status, 0)
    assert.match(listText(), /LINK-4-2\*\*[^\n]*"gone"/)
    const unknown = run("due", feature, tree, "--again", "LINK-99")
    assert.deepEqual([unknown.status, unknown.out], [1, "LINK-99: neither the change nor the docs tree knows this behaviour"])
  })

  test("a wrong test of a criterion alone or of a point left out is due again too", () => {
    take(DRAFT)
    const criterion = run("due", feature, tree, "--again", "F-31-C1").out
    assert.match(criterion, /- The help names the 14 days — F-31-C1\n[\s\S]*- \*\*F-31-C1\*\* Open the help/)
    assert.doesNotMatch(criterion, /LINK-4|F-31-O1/)
    assert.equal(take('### Tests of a criterion alone\n- **F-31-C1** Open the help → it says "two weeks"\n').status, 0)
    assert.match(listText(), /F-31-C1\*\* Open the help → it says "two weeks"/)
    assert.match(run("due", feature, tree, "--again", "F-31-O1").out, /- \*\*F-31-O1\*\* \(left out\) Look[\s\S]*A setting for the days/)
    assert.equal(take("## Left out\n- **F-31-O1** (left out) Look for the days in the settings → there are none\n").status, 0)
    assert.match(listText(), /F-31-O1\*\* \(left out\) Look for the days/)
    const unknown = run("due", feature, tree, "--again", "F-31-C9")
    assert.deepEqual([unknown.status, unknown.out], [1, "F-31-C9: no such test in tests.md"])
  })

  test("a feature without a change of behaviour has only its criteria", () => {
    writeFileSync(join(feature, "change.md"), "# Change: x\n\nFeature: F-31\n\nNo behaviour changes.\n")
    const due = run("due", feature, tree).out
    assert.doesNotMatch(due, /LINK/)
    assert.match(due, /The help names the 14 days/)
    assert.equal(take("## Acceptance criteria\n- An expired link never shows the page — new-1\n- The help names the 14 days — new-2\n### Tests of a criterion alone\n- **new-1** a → b\n- **new-2** c → d\n").status, 0)
  })

  test("a new point that is left out is due", () => {
    take(DRAFT)
    writeFileSync(join(feature, "out-of-scope.md"), "# Out of scope\n\n- **A setting for the days** — not done\n- **A mail** — not done\n")
    assert.match(run("due", feature, tree).out, /\*\*A mail\*\*/)
  })
})

describe("problems", () => {
  const broken: [string, string | RegExp, string, RegExp][] = [
    ["a changed behaviour without a test", /- \*\*new-1\*\* A link is 13.*\n- \*\*new-2.*\n/, "", /LINK-4 Links expire: has no test/],
    ["a removed one without a test that it is gone", "(gone) ", "", /LINK-8 Short links: .*gone/],
    ["a due behaviour the draft leaves out", /### LINK-9\n.*\n/, "", /LINK-9 Expired links are listed: not written/],
    ["a criterion without a test", " — new-3", "", /"The help names the 14 days": has no test/],
    ["a criterion that names a test that is not there", "— new-3", "— LINK-4-77", /"The help names the 14 days": names LINK-4-77/],
    ["a test without a result", " → it stands there", "", /LINK-9-1 Expired links are listed: .*result/],
    ["an ID nobody gave", "**new** One link", "**LINK-9-7** One link", /LINK-9-7/],
    ["a behaviour nobody knows", "### LINK-9", "### LINK-99", /LINK-99: /],
    ["an unchanged behaviour without the reason", "Affected: the copied link can have expired", "", /LINK-7 Copy a link: .*Affected/],
    ["a line that is no test", "- **new** One link", "- One link", /not understood: - One link/],
  ]
  for (const [name, from, to, message] of broken)
    test(name, () => {
      assert.ok(from instanceof RegExp ? from.test(DRAFT) : DRAFT.includes(from))
      const { status, out } = take(DRAFT.replace(from, to))
      assert.equal(status, 1, out)
      assert.match(out, message)
      assert.equal(existsSync(join(feature, "tests.md")), false)
    })

  test("a draft with a problem, or one that was cut off, leaves the list as it was", () => {
    take(DRAFT)
    edit(join(feature, "change.md"), "in one list.", "in a list.")
    const before = listText()
    assert.equal(take("### LINK-9\n- **LINK-9-1** One link has exp").status, 1)
    assert.equal(listText(), before)
  })

  test("a second arrow is refused, because nobody could tell the result from the action", () => {
    const { status, out } = take(DRAFT.replace("One link has expired, open the list →", "Open File → Export →"))
    assert.equal(status, 1)
    assert.match(out, /Open File[^\n]*more than one "→"/)
  })

  test("criteria count in every form of a list, and text without one is a problem", () => {
    take(DRAFT)
    writeFileSync(join(feature, "spec.md"), spec(2, "1. An expired link never shows the page\n2) The help names the 14 days\n* A new one"))
    assert.match(run("check", feature, tree).out, /^the criterion "A new one": has no test$/)
    writeFileSync(join(feature, "spec.md"), spec(2, "The page never shows an expired link."))
    assert.match(run("check", feature, tree).out, /acceptance criteria can't be read[^\n]*"- "/)
    assert.equal(run("due", feature, tree).status, 1)
  })

  test("an ID twice", () => {
    take(DRAFT)
    const { status, out } = take("### LINK-9\n- **LINK-9-1** a → b\n- **LINK-9-1** c → d\n")
    assert.equal(status, 1)
    assert.match(out, /LINK-9-1.*twice/)
  })

  test("the check names what the spec has and the list has not", () => {
    assert.deepEqual([run("check", feature, tree).status, run("check", feature, tree).out], [1, "tests.md: missing"])
    take(DRAFT)
    writeFileSync(join(feature, "spec.md"), spec(2, `${CRITERIA}\n- A new one`))
    assert.match(run("check", feature, tree).out, /"A new one": has no test/)
  })
})

describe("marks", () => {
  test("a task built after all takes its mark off again", () => {
    take(DRAFT)
    const before = listText()
    run("mark", feature, "LINK-4-1", "skipped")
    assert.equal(run("unmark", feature, "LINK-4-1").status, 0)
    assert.equal(listText(), before)
    assert.equal(run("unmark", feature, "LINK-4-9").status, 1)
  })

  test("a discarded build leaves nothing it marked or decided, and none of its runs; what the PM overruled stays", () => {
    take(DRAFT)
    run("mark", feature, "LINK-4-1", "skipped")
    run("mark", feature, "LINK-9-1", "decided by the build", 'it says "none"')
    mkdirSync(join(feature, "checks"))
    for (const name of ["run-1.md", "numbers.json"]) writeFileSync(join(feature, "checks", name), "x")
    writeFileSync(join(feature, "checks", "decisions.md"), "kept")
    const { status, out } = run("discard", feature)
    assert.equal(status, 0, out)
    assert.match(listText(), /\*\*LINK-4-1\*\* A link/)
    assert.match(listText(), /\*\*LINK-9-1\*\* \(unclear\) [^\n]* → \? it says "none"/)
    assert.deepEqual([existsSync(join(feature, "checks", "run-1.md")), existsSync(join(feature, "checks", "discarded-1", "run-1.md")), existsSync(join(feature, "checks", "decisions.md"))], [false, true, true])
    assert.equal(run("discard", feature).status, 0)
    assert.equal(existsSync(join(feature, "checks", "discarded-2")), false)
  })

  test("what the PM overruled holds after a discarded build, also with a result the build had decided", () => {
    take(DRAFT)
    run("mark", feature, "LINK-9-1", "decided by the build", 'it says "none"')
    const mark = fingerprint(parseList(listText()).capabilities.flatMap(({ sections }) => sections).flatMap(({ tests }) => tests).find(({ id }) => id === "LINK-9-1")!)
    mkdirSync(join(feature, "checks"))
    writeFileSync(join(feature, "checks", "decisions.md"), `- 2026-12-29 after run 1: LINK-9-1 @${mark} — overruled\n`)
    run("discard", feature)
    assert.match(listText(), /\*\*LINK-9-1\*\* One link[^\n]* → it says "none"/)
  })

  test("a test without an answer covers its behaviour, and the build can decide it", () => {
    assert.equal(take(DRAFT.replace("**new** One link has expired, open the list → it stands there", "**new** (unclear) Open the empty list → ? What stands there?")).status, 0)
    assert.equal(run("mark", feature, "LINK-9-1", "decided by the build", 'it says "none"').status, 0)
    assert.match(listText(), /- \*\*LINK-9-1\*\* \(decided by the build\) Open the empty list → it says "none"\n/)
    assert.equal(run("mark", feature, "LINK-4-1", "skipped").status, 0)
    assert.match(listText(), /- \*\*LINK-4-1\*\* \(skipped\) A link is 13/)
    assert.equal(run("mark", feature, "LINK-4-9", "skipped").status, 1)
    assert.equal(run("mark", feature, "LINK-4-1", "fine").status, 2)
  })
})
