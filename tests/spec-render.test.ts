import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { missingSpecSections } from "../scripts/change.ts"

const SPEC = readFileSync(join(import.meta.dirname, "fixtures", "feature", "spec.md"), "utf8")

describe("rendered spec", () => {
  test("the sample spec holds every section of spec R6", () => {
    assert.deepEqual(missingSpecSections(SPEC, { template: false }), [])
  })

  test("a spec without the rejected alternatives is reported", () => {
    const spec = SPEC.replace("## Rejected alternatives", "## Alternatives")

    assert.deepEqual(missingSpecSections(spec, { template: false }), ["Rejected alternatives"])
  })

  test("a spec needs the section Out of scope", () => {
    assert.deepEqual(missingSpecSections(SPEC.replace(/^## (Out of scope|Not doing)$/m, "## Not doing"), { template: false }), ["Out of scope"])
  })

  describe("with a spec template", () => {
    const missing = (spec: string) => missingSpecSections(spec, { template: true })
    const RENAMED = `# Spezifikation

## Was sich ändert
<!-- section: changed behaviours -->

## Fertig, wenn

<!-- section: acceptance criteria -->
- Eins

### Nicht dabei
<!-- section: out of scope -->

## Open questions
`

    test("the four sections may have other names and stand anywhere", () => {
      assert.deepEqual(missing(RENAMED), [])
      assert.deepEqual(missing(RENAMED.replaceAll("\n", "\r\n")), [])
    })

    test("a heading with another name and without its marker is reported", () => {
      assert.deepEqual(missing(RENAMED.replace("<!-- section: acceptance criteria -->\n", "")), ["Acceptance criteria"])
    })

    test("a marker that stands under no heading does not count", () => {
      assert.deepEqual(missing(RENAMED.replace("## Was sich ändert\n", "Text.\n")), ["Changed behaviours"])
    })

    test("a template that the spec quotes in a code block does not count", () => {
      const quoted = "# Spec\n\n```md\n## Changed behaviours\n## Acceptance criteria\n## Out of scope\n## Open questions\n```\n"

      assert.deepEqual(missing(quoted), ["Changed behaviours", "Acceptance criteria", "Out of scope", "Open questions"])
    })
  })
})
