// CHECK-3, CHECK-5 and CHECK-12, as far as the commands decide them: the IDs, what stays and what goes next to the docs tree.
// The drafts stand for what the test engineer hands to `tests.ts take`.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, test } from "node:test"

const SCRIPTS = join(import.meta.dirname, "..", "..", "scripts")

const TREE = `# Sharing

Code: LINK

### LINK-4 Links expire
Links last for ever.

### LINK-7 Copy a link
A link can be copied with one click.

### LINK-8 Short links
A link can be shortened.
`
const DAYS = (days: number) => `### LINK-4 Links expire\nAfter ${days} days a link no longer works.\nReason: old links leak.`
const change = (feature: string, body: string) => `# Change: Links\n\nFeature: ${feature}\n\n${body}\n`
const spec = (feature: string, version: number, criteria: string[] = []) =>
  `# Spec: Links\n\nFeature: ${feature} · Version: ${version}\n\n## Changed behaviours\n\n## Acceptance criteria\n\n${criteria.map((one) => `- ${one}`).join("\n")}\n\n## Out of scope\n\n## Open questions\n`
const section = (id: string, ...tests: string[]) => `### ${id}\n\n${tests.join("\n")}\n`
const DRAFT = `## Sharing

${section("LINK-4", "- **new** A link is 13 days old, open it → the page opens", "- **new** A link is 14 days old, open it → the page says \"expired\"")}`

let root: string
let tree: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pp list1-"))
  tree = join(root, "docs", "behaviour")
  mkdirSync(tree, { recursive: true })
  writeFileSync(join(tree, "sharing.md"), TREE)
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

function node(script: string, ...args: string[]): string {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(SCRIPTS, script), ...args], { encoding: "utf8" })
  assert.equal(status, 0, `${script} ${args[0]}: ${stdout}${stderr}`)
  return stdout
}
function feature(id: string, body: string, { criteria = [] as string[], outOfScope = "", version = 1 } = {}): string {
  const dir = join(root, "features", id)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, "change.md"), change(id, body))
  writeFileSync(join(dir, "spec.md"), spec(id, version, criteria))
  if (outOfScope) writeFileSync(join(dir, "out-of-scope.md"), outOfScope)
  return dir
}
function take(dir: string, draft: string): string {
  const file = join(root, "draft.md")
  writeFileSync(file, draft)
  node("tests.ts", "take", dir, tree, file)
  return readFileSync(join(dir, "tests.md"), "utf8")
}
/** Each test line of a list, by its ID. */
const lines = (list: string) => new Map([...list.matchAll(/^- \*\*([A-Z]+-\d+-[CO]?\d+)\*\* (.*)$/gm)].map(([, id, text]) => [id, text]))
const idOf = (list: string, part: string) => [...lines(list)].find(([, text]) => text.includes(part))?.[0]

test("CHECK-3-3 after the release, the tests gone, left out and of a criterion alone are only in the feature folder", () => {
  const dir = feature("F-31", `## MODIFIED\n\n${DAYS(14)}\n\n## REMOVED\n\n### LINK-8 Short links\nReason: nobody used them.`, {
    criteria: ["The help names the 14 days"],
    outOfScope: "# Out of scope\n\n- **A setting for the days** — not done\n",
  })
  const list = take(dir, `${DRAFT}
${section("LINK-8", "- **new** (gone) Look for a way to shorten a link → there is none")}
## Acceptance criteria

- The help names the 14 days — new-1

### Tests of a criterion alone

- **new-1** Open the help → it says "14 days"

## Left out

- **new** (left out) Look for a setting for the days → there is no such setting
`)
  node("merge-change.ts", dir, tree)

  const beside = join(tree, "tests")
  const released = readdirSync(beside).map((name) => readFileSync(join(beside, name), "utf8")).join("\n")
  assert.match(released, /LINK-4-1\*\*/, "a lasting test goes next to the documentation")
  const kept = readFileSync(join(dir, "tests.md"), "utf8")
  for (const part of ["way to shorten a link", "Open the help", "setting for the days"]) {
    const id = idOf(list, part)!
    assert.ok(id, part)
    assert.ok(kept.includes(part), `${part}: in the feature folder`)
    assert.ok(!released.includes(part), `${part}: not next to the documentation`)
    assert.ok(!released.includes(`**${id}**`), `${id}: not next to the documentation`)
  }
})

test("CHECK-5-1 the tests of LINK-4 have IDs made of LINK-4 and a number", () => {
  const list = take(feature("F-31", `## MODIFIED\n\n${DAYS(14)}`), DRAFT)
  assert.deepEqual([...lines(list).keys()], ["LINK-4-1", "LINK-4-2"])
})

test("CHECK-5-2 a test of a criterion alone and one left out have IDs made of F-31 and a number", () => {
  const dir = feature("F-31", `## MODIFIED\n\n${DAYS(14)}`, { criteria: ["The help names the 14 days"], outOfScope: "# Out of scope\n\n- **A setting for the days** — not done\n" })
  const list = take(dir, `${DRAFT}
## Acceptance criteria

- The help names the 14 days — new-1

### Tests of a criterion alone

- **new-1** Open the help → it says "14 days"

## Left out

- **new** (left out) Look for a setting for the days → there is none
`)
  assert.match(list, /^- \*\*F-31-C1\*\* Open the help/m)
  assert.match(list, /^- \*\*F-31-O1\*\* \(left out\) Look for a setting/m)
  assert.match(list, /^- The help names the 14 days — F-31-C1$/m)
})

test("CHECK-5-3 a test whose text changed keeps its ID when the list is generated again", () => {
  const dir = feature("F-31", `## MODIFIED\n\n${DAYS(14)}`)
  take(dir, DRAFT)
  feature("F-31", `## MODIFIED\n\n${DAYS(10)}`, { version: 2 })
  const list = take(dir, section("LINK-4", "- **LINK-4-1** A link is 9 days old, open it → the page opens", "- **LINK-4-2** A link is 10 days old, open it → the page says \"expired\""))
  assert.equal(idOf(list, "10 days old"), "LINK-4-2")
  assert.equal(idOf(list, "9 days old"), "LINK-4-1")
  assert.equal(lines(list).size, 2)
})

test("CHECK-5-4 a new test after a removed one gets a number never used before", () => {
  const dir = feature("F-31", `## MODIFIED\n\n${DAYS(14)}`)
  take(dir, DRAFT)
  feature("F-31", `## MODIFIED\n\n${DAYS(10)}`, { version: 2 })
  const removed = take(dir, section("LINK-4", "- **LINK-4-1** A link is 9 days old, open it → the page opens"))
  assert.deepEqual([...lines(removed).keys()], ["LINK-4-1"])
  feature("F-31", `## MODIFIED\n\n${DAYS(7)}`, { version: 3 })
  const list = take(dir, section("LINK-4", "- **LINK-4-1** A link is 6 days old, open it → the page opens", "- **new** A link is 7 days old, open it → the page says \"expired\""))
  assert.equal(idOf(list, "7 days old"), "LINK-4-3")
})

test("CHECK-12-1 after one behaviour changed, only its tests differ; all others keep text and ID", () => {
  const body = (days: number) => `## ADDED\n\n### LINK-9 Expired links are listed\nThe PM sees all expired links in one list.\n\n## MODIFIED\n\n${DAYS(days)}\n\n### LINK-7 Copy a link\nA link is copied with a double click.`
  const dir = feature("F-31", body(14))
  const before = take(dir, `${DRAFT}
${section("LINK-7", "- **new** Double click a link → it is copied")}
${section("LINK-9", "- **new** One link has expired, open the list → it stands there")}`)
  feature("F-31", body(10), { version: 2 })
  const due = node("tests.ts", "due", dir, tree)
  assert.match(due, /### LINK-4 /)
  assert.doesNotMatch(due, /### LINK-(7|9) /, "nothing else is to be written again")
  const after = take(dir, section("LINK-4", "- **LINK-4-1** A link is 9 days old, open it → the page opens", "- **LINK-4-2** A link is 10 days old, open it → the page says \"expired\""))
  assert.deepEqual([...lines(after).keys()].sort(), [...lines(before).keys()].sort())
  for (const id of ["LINK-7-1", "LINK-9-1"]) assert.equal(lines(after).get(id), lines(before).get(id), id)
  for (const id of ["LINK-4-1", "LINK-4-2"]) assert.notEqual(lines(after).get(id), lines(before).get(id), id)
})

/** F-31 released: LINK-4 has two settled tests next to the docs tree. */
function released(): string {
  const dir = feature("F-31", `## MODIFIED\n\n${DAYS(14)}`)
  const list = take(dir, DRAFT)
  node("merge-change.ts", dir, tree)
  return list
}

test("CHECK-12-3 a new unclear test of a changed behaviour replaces the settled one", () => {
  released()
  const dir = feature("F-32", `## MODIFIED\n\n${DAYS(30)}`)
  const list = take(dir, section("LINK-4", "- **LINK-4-1** A link is 29 days old, open it → the page opens", "- **LINK-4-2** (unclear) A link is 30 days old, open it → ? What does the page say?"))
  assert.doesNotMatch(list, /14 days old/)
  assert.match(list, /^- \*\*LINK-4-2\*\* \(unclear\) A link is 30 days old/m)
  node("merge-change.ts", dir, tree)
  const beside = join(tree, "tests", "sharing.md")
  assert.doesNotMatch(existsSync(beside) ? readFileSync(beside, "utf8") : "", /14 days old/, "the settled test is gone next to the documentation too")
})

test("CHECK-12-4 a later feature starts from the tests a behaviour has; those that fit keep text and ID", () => {
  const first = released()
  const dir = feature("F-32", `## MODIFIED\n\n### LINK-4 Links expire\nAfter 14 days a link no longer works, and its owner is told.\nReason: they ask.`)
  const due = node("tests.ts", "due", dir, tree)
  for (const [id, text] of lines(first)) assert.ok(due.includes(`- **${id}** ${text}`), `${id} is what it starts from`)
  const list = take(dir, section("LINK-4", ...[...lines(first)].map(([id, text]) => `- **${id}** ${text}`), "- **new** A link expires → its owner is told"))
  for (const [id, text] of lines(first)) assert.equal(lines(list).get(id), text, id)
  assert.equal(idOf(list, "owner is told"), "LINK-4-3")
})
