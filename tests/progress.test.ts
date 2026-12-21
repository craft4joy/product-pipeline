import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { stateOf } from "./lib/progress.ts"

const ROOT = join(import.meta.dirname, "..")
const FIXTURES = join(import.meta.dirname, "fixtures", "progress")
const HELPER = readFileSync(join(ROOT, "skills", "ask-product-pipeline", "SKILL.md"), "utf8")
const HAND_OFF = readFileSync(join(ROOT, "references", "hand-off.md"), "utf8")

describe("ask-product-pipeline reads the state from progress.md", () => {
  test("each sample progress file gives the state in its file name", () => {
    for (const name of readdirSync(FIXTURES))
      assert.equal(stateOf(readFileSync(join(FIXTURES, name), "utf8")), Number(name.split("-")[0]), name)
  })

  test("there is a sample for each of the 8 states", () => {
    const states = new Set(readdirSync(FIXTURES).map((name) => Number(name.split("-")[0])))

    assert.deepEqual([...states].sort(), [1, 2, 3, 4, 5, 6, 7, 8])
  })

  test("the helper's table has the 8 states, numbered", () => {
    const numbers = HELPER.split("\n").flatMap((line) => line.match(/^\| (\d+) \|/)?.[1] ?? [])

    assert.deepEqual(numbers, ["1", "2", "3", "4", "5", "6", "7", "8"])
  })

  test("every progress line of the hand-off rules is named in the helper's table", () => {
    const lines = ["intent saved", "broad step done", "capability map written", 'module "…" done', "all modules done", "spec generated, version <n>", "spec reviewed", "released"]
    for (const line of lines) {
      assert.ok(HAND_OFF.includes(line.replace("…", "<name>")) || HAND_OFF.includes(line.replace(", version <n>", "")), `hand-off.md lacks: ${line}`)
      assert.ok(HELPER.includes(line), `ask-product-pipeline lacks: ${line}`)
    }
  })
})
