import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { missingSpecSections } from "../scripts/change.ts"

const SPEC = readFileSync(join(import.meta.dirname, "fixtures", "feature", "spec.md"), "utf8")

describe("rendered spec", () => {
  test("the sample spec holds every section of spec R6", () => {
    assert.deepEqual(missingSpecSections(SPEC), [])
  })

  test("a spec without the rejected alternatives is reported", () => {
    const spec = SPEC.replace("## Rejected alternatives", "## Alternatives")

    assert.deepEqual(missingSpecSections(spec), ["Rejected alternatives"])
  })

  test("a spec needs the section Out of scope", () => {
    assert.deepEqual(missingSpecSections(SPEC.replace(/^## (Out of scope|Not doing)$/m, "## Not doing")), ["Out of scope"])
  })
})
