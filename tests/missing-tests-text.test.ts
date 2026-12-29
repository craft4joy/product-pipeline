import assert from "node:assert/strict"
import { globSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8")
const section = (text: string, title: string): string => text.split(new RegExp(`\\n##+ ${title}\\n`))[1]?.split(/\n## /)[0] ?? ""
const inOrder = (text: string, words: string[]) => {
  const order = words.map((word) => text.indexOf(word))
  assert.ok(order.every((place, index) => place > (order[index - 1] ?? -1)), order.join())
}

describe("the missing tests", () => {
  const text = () => read("references/missing-tests.md")
  const start = () => section(text(), "Before anything is made")
  const each = () => section(text(), "Each capability")

  test("one yes before anything is made, for a named number, time and cost", () => {
    assert.match(start(), /tests\.ts count/)
    assert.match(start(), /how many behaviours[^\n]*long[^\n]*costs? a lot[^\n]*one yes/)
    assert.match(start(), /yes[^\n]*reading the code/)
    inOrder(start(), ["tests.ts count", "one yes", "product-pipeline/missing-tests"])
  })

  test("without a docs tree the onboarding comes first; an unknown capability ends it", () => {
    assert.match(start(), /[Nn]o docs tree[^\n]*`\/onboard-docs`[^\n]*[Ss]top/)
    assert.match(start(), /capability[^\n]*isn't there[^\n]*what there is[^\n]*stop/i)
  })

  test("goes on with what is there, one capability after the other", () => {
    assert.match(start(), /there already[^\n]*go on/i)
    assert.match(each(), /finished before the next/)
    assert.match(text(), /PM can stop after/)
  })

  test("a capability from the start to the commit", () => {
    inOrder(each(), ["check-costs.ts start", "tests.ts due --tree", "`test-engineer`", "one message", "tests.ts take --tree", "`functional-tester`", "spec-check.ts save", "check-costs.ts end", "Commit in each worktree"])
    assert.match(each(), /`test-engineer`[^\n]*never the code/)
  })

  test("unclear points: a suggestion from the product, ok for all, an ignored one is noted", () => {
    assert.match(each(), /what the product does today[^\n]*suggestion/)
    assert.match(each(), /"ok"[^\n]*all/)
    assert.match(each(), /no name of a file, a function or a table|names no file/)
    assert.match(each(), /tests\.ts ignore/)
  })

  test("a repo that may not be changed gets only verdicts", () => assert.match(text(), /read-only or external-source[^\n]*only verdicts[^\n]*(nothing is written|write nothing)/i))

  test("a gap: the docs tree or the product, and a bug is not fixed here", () => {
    const gap = section(text(), "The product does something else")
    assert.match(gap, /product is right[^\n]*docs tree/)
    assert.match(gap, /docs tree is right[^\n]*bug[^\n]*not fixed here/)
    assert.match(gap, /idea[^\n]*waiting test|waiting test[^\n]*idea/)
    assert.match(gap, /blocks no merge/)
    assert.match(gap, /overruled/)
  })

  test("one branch, and one merge request after a yes to the push", () => {
    const end = section(text(), "The end")
    assert.match(end, /corrected behaviours/)
    assert.match(end, /ask[^\n]*push/i)
    assert.match(end, /one merge request/)
    assert.match(end, /knowledge scan/)
  })

  test("existing tests again: run, verdicts for the rest, no branch without a correction", () => {
    const again = section(text(), "Existing tests again")
    inOrder(again, ["existing tests checked again", "tests.ts compare --tree", "spec-check.ts todo", "spec-check.ts save", "spec-check.ts open"])
    assert.match(again, /PM's start is the yes to reading the code/)
    assert.match(again, /no branch/)
  })
})

test("spec-test leads to each way, also after a release", () => {
  const text = read("skills/spec-test/SKILL.md")
  const what = section(text, "What to check")
  assert.match(what, /"Before anything is made" in \[|\]\(\.\.\/\.\.\/references\/missing-tests\.md\)/)
  assert.match(what, /"Existing tests again" in \[/)
  assert.match(what, /released[^\n]*"Existing tests again"/)
  assert.match(what, /[Ww]hich behaviours have no test[^\n]*tests\.ts count/)
  assert.match(what, /[Nn]othing named[^\n]*missing tests/)
})

test("who commits, and the idea that names a waiting test", () => {
  const commits = section(read("references/hand-off.md"), "Who commits")
  assert.match(commits, /Five exceptions/)
  assert.match(commits, /missing tests[^\n]*branch of its own/)
  assert.match(read("references/idea-backlog.md"), /Waiting test: /)
})

test("nothing reminds of missing tests", () => {
  const allowed = ["references/missing-tests.md", "skills/spec-test/SKILL.md", "references/hand-off.md", "references/docs-tree.md", "references/domain.md", "references/four-kinds.md", "references/check-costs.md", "scripts/check-costs.ts", "scripts/tests.ts", "scripts/tree-tests.ts"]
  const files = ["skills", "references", "hooks", "scripts", "agents"].flatMap((folder) => globSync(`${folder}/**/*.{md,ts,mjs,json}`, { cwd: ROOT }))
  const naming = files.filter((file) => /missing tests|missing-tests/i.test(read(file)) && !allowed.includes(file))
  assert.deepEqual(naming, [])
})
