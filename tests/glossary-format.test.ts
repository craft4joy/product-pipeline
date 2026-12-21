import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { formatProblems } from "./lib/glossary.ts"

const GLOSSARY = join(import.meta.dirname, "..", "docs", "GLOSSARY.md")

describe("glossary format", () => {
  test("the plugin glossary has no format problems", () => {
    assert.deepEqual(formatProblems(readFileSync(GLOSSARY, "utf8")), [])
  })

  test("an entry with a definition over two sentences is reported", () => {
    const text = "## Terms\n\n**Feature**:\nOne. Two. Three.\n_Avoid_: ticket\n"

    assert.deepEqual(formatProblems(text), ["Feature: definition has 3 sentences, at most 2 allowed"])
  })

  test("an entry without a definition is reported", () => {
    const text = "## Terms\n\n**Feature**:\n_Avoid_: ticket\n"

    assert.deepEqual(formatProblems(text), ["Feature: no definition"])
  })

  test("a definition line that follows no bold term is reported", () => {
    const text = "## Terms\n\nFeature:\nA change to the product.\n"

    assert.deepEqual(formatProblems(text), ["line 3: an entry must start with a bold term, as **Term**:"])
  })
})
