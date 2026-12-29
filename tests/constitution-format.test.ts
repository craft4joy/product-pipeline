import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { basename, join } from "node:path"
import { describe, test } from "node:test"
import { CONSTITUTION, PARTS } from "../scripts/constitution-files.ts"
import { entryProblems, ownEntryFiles } from "./lib/constitution.ts"

const FILE = "CORE_PRINCIPLES.md"
const SAMPLE = readFileSync(join(import.meta.dirname, "fixtures", "constitution", FILE), "utf8")
const NAME = "The folder is the source"
const FORMAT = readFileSync(join(import.meta.dirname, "..", "references", "constitution-format.md"), "utf8")
const FROM = '\n#### Comes from\n- "always from the folder" (F-4)\n'

describe("the format of an entry", () => {
  test("the sample entry has no problem", () => {
    assert.deepEqual(entryProblems(FILE, SAMPLE, "product"), [])
  })

  test("the example of the reference has no problem", () => {
    const example = FORMAT.match(/```md\n(# Workflow\n[\s\S]*?)```/)?.[1]
    assert.ok(example)
    assert.deepEqual(entryProblems("WORKFLOW.md", example, "product"), [])
  })

  test("an entry without a statement is reported", () => {
    assert.deepEqual(entryProblems(FILE, SAMPLE.replace(/Every step.*\n/, ""), "product"), [`${FILE}: ${NAME}: the statement is missing`])
  })

  test("fewer than two behaviours need where the entry comes from, not in the workflow and the spec template", () => {
    const one = SAMPLE.replace(/- One folder.*\n/, "")
    const problem = `${NAME}: without "Comes from" it generalises at least two behaviours, found`

    assert.deepEqual(entryProblems(FILE, one, "product"), [`${FILE}: ${problem} 1`])
    assert.deepEqual(entryProblems(FILE, one + FROM, "product"), [])
    assert.deepEqual(entryProblems("SPEC_TEMPLATE.md", "### Wish\nText.\n", "product"), [])
    assert.deepEqual(entryProblems("WORKFLOW.md", "## Before the push\n\n### Raise\nText.\n", "product"), [])
  })

  test("a behaviour without its ID is reported", () => {
    assert.deepEqual(entryProblems(FILE, SAMPLE.replace(" (SPEC-1)", ""), "product"), [
      `${FILE}: ${NAME}: name each behaviour, as '<name> (<ID>)': Generate from the folder: the broad picture got lost when it lived only in the chat`,
    ])
  })

  test("a global entry names no behaviour, no exception and no feature", () => {
    const text = `### A\nText.\n${FROM}\n#### Generalises\n- One (A-1): x\n\n#### Exceptions\n- \`a.ts\`: y\n`

    assert.deepEqual(entryProblems(FILE, text, "product"), [])
    assert.deepEqual(entryProblems(FILE, text, "global"), [
      `${FILE}: A: a global entry has no "Generalises"`,
      `${FILE}: A: a global entry has no "Exceptions"`,
      `${FILE}: A: a global entry names no feature: "always from the folder" (F-4)`,
    ])
    assert.deepEqual(entryProblems(FILE, '### A\nText.\n\n#### Comes from\n- "always"\n', "global"), [])
  })

  test("an entry under no heading of its part is reported", () => {
    assert.deepEqual(entryProblems("WORKFLOW.md", "### A\nText.\n\n## Sometime\n\n### B\nText.\n", "product"), [
      "WORKFLOW.md: A: it stands under no heading of this part",
      "WORKFLOW.md: B: it stands under no heading of this part",
    ])
  })
})

test("the reference names each file and each heading", () => {
  for (const { file, groups = [] } of Object.values(PARTS)) for (const name of [basename(file), ...groups]) assert.ok(FORMAT.includes(name), name)
})

const own = ownEntryFiles().filter((file) => file.includes(CONSTITUTION))

test("each of the product's own entries has no format problem", { skip: own.length === 0 && "this repo still has the old structure" }, () => {
  assert.deepEqual(own.flatMap((file) => entryProblems(basename(file), readFileSync(file, "utf8"), "product")), [])
})

test("whoever changes a colour by hand learns which field counts", () => {
  assert.match(FORMAT, /colour[^\n]*`components`[^\n]*`hex` alone has no effect/)
})
