import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { nodeProblem } from "../scripts/check-node.mjs"
import { requirementProblems } from "./lib/checks.ts"

const ROOT = join(import.meta.dirname, "..")
const README = readFileSync(join(ROOT, "README.md"), "utf8")
const PACKAGE = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))

describe("Node check", () => {
  test("the needed version and later ones pass", () => {
    for (const version of ["24.2.0", "24.10.1", "26.0.0"]) assert.equal(nodeProblem(version, ">=24.2"), "")
  })

  test("an older version is reported with the needed version named", () => {
    for (const version of ["24.1.0", "24.0.2", "22.18.0"])
      assert.equal(nodeProblem(version, ">=24.2"), `Node 24.2 or later is needed; this is Node ${version}.`)
  })

  test("the script passes on the Node that runs the tests", () => {
    assert.equal(execFileSync(process.execPath, [join(ROOT, "scripts", "check-node.mjs")], { encoding: "utf8" }), "")
  })
})

describe("requirements", () => {
  test("README and package.json name the same Node version", () => {
    assert.deepEqual(requirementProblems(README, PACKAGE), [])
  })

  test("a different Node version in package.json is reported", () => {
    assert.deepEqual(requirementProblems("## Requirements\n\n- Node 24.2 or later: tests\n", { engines: { node: ">=26" } }), [
      "Node: README says 24.2, package.json says 26",
    ])
  })

  test("a README without a Node requirement is reported", () => {
    assert.deepEqual(requirementProblems("## Tests\n\nNode 24.2 or later\n", { engines: { node: ">=24.2" } }), [
      "Node: README says nothing, package.json says 24.2",
    ])
  })

  test("the skills name the same Node version", () => {
    for (const name of ["close-feature", "spec-generate"])
      assert.match(readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8"), new RegExp(`Node ${PACKAGE.engines.node.replace(">=", "")} or later`))
  })
})
