import assert from "node:assert/strict"
import { join } from "node:path"
import { describe, test } from "node:test"
import { treeProblems } from "./lib/docs-tree.ts"

const SAMPLE_TREE = join(import.meta.dirname, "fixtures", "tree", "docs", "behaviour")

const SPEC_GENERATION = `# Spec generation

Code: SPEC

Turns a feature's inputs into a spec.

### SPEC-1 Generate from the folder
The spec is generated from the feature folder alone.
Reason: the broad picture got lost when it lived only in the chat.
`

describe("docs tree format", () => {
  test("the sample tree has no format problems", () => {
    assert.deepEqual(treeProblems(SAMPLE_TREE), [])
  })

  test("a document without a capability heading is reported", () => {
    const docs = { "spec.md": SPEC_GENERATION.replace("# Spec generation\n", "") }

    assert.deepEqual(treeProblems(docs), ["spec.md: must name one capability in a single '# ' heading"])
  })

  test("a behaviour without an ID is reported", () => {
    const docs = { "spec.md": SPEC_GENERATION.replace("### SPEC-1 Generate", "### Generate") }

    assert.deepEqual(treeProblems(docs), ["spec.md: behaviour 'Generate from the folder' has no ID of the form SPEC-<n>"])
  })

  test("an ID used twice across the tree is reported", () => {
    const docs = { "a.md": SPEC_GENERATION, "b.md": SPEC_GENERATION.replace("# Spec generation", "# Spec rendering") }

    assert.deepEqual(treeProblems(docs), ["b.md: ID SPEC-1 is already used in a.md"])
  })
})
