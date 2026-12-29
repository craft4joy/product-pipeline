import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { savedTestRuns, withTestRun } from "../skills/setup/scripts/parts.mjs"
import { gitHubOf, offeredRepos } from "../skills/setup/scripts/repos.mjs"

const YAML = `repos:
  - name: shop
test-runs: # the test run in GitHub, written by setup
  # mine
  shop: taken
  api: own ["test (ubuntu, 24)"]
locks: # the lock, written by setup
  shop: taken
  api: private
links: []
`
const SAVED = {
  shop: { run: "taken", lock: "taken" },
  api: { run: "own", checks: ["test (ubuntu, 24)"], lock: "private" },
}

describe("the choices about the test run in pipeline.yaml", () => {
  test("they are read by repo, with the names of a repo's own checks", () => {
    assert.deepEqual(savedTestRuns(YAML), SAVED)
    assert.deepEqual(savedTestRuns(YAML.replaceAll("\n", "\r\n")), SAVED)
  })

  test("without the sections there is none", () => {
    assert.deepEqual(savedTestRuns("repos: []\n"), {})
  })

  test("a new choice makes both sections, also for a name with a dot and a blank", () => {
    const yaml = withTestRun("repos: []\n", "my.shop 2", { run: "own", checks: ["a, b: c", 'd "e"'], lock: "declined" })

    assert.deepEqual(savedTestRuns(yaml), { "my.shop 2": { run: "own", checks: ["a, b: c", 'd "e"'], lock: "declined" } })
    assert.ok(yaml.startsWith("repos: []\n"))
  })

  test("a changed choice changes only its line; comments, other sections and line ends stay", () => {
    assert.equal(withTestRun(YAML, "shop", { lock: "declined" }), YAML.replace("locks: # the lock, written by setup\n  shop: taken", "locks: # the lock, written by setup\n  shop: declined"))
    const windows = YAML.replaceAll("\n", "\r\n")
    assert.equal(withTestRun(windows, "api", { run: "declined" }), windows.replace('own ["test (ubuntu, 24)"]', "declined"))
  })
})

describe("the repos that get the offer", () => {
  test("a GitHub address in each form gives owner and name", () => {
    for (const url of ["https://github.com/a/b.git", "https://github.com/a/b", "https://github.com/a/b/", "git@github.com:a/b.git", "ssh://git@github.com/a/b.git"]) assert.deepEqual(gitHubOf(url), { owner: "a", name: "b" }, url)
    assert.deepEqual(gitHubOf("git@github.com:a/b.c.git"), { owner: "a", name: "b.c" })
  })

  test("another host and no address give nothing", () => {
    for (const url of ["https://gitlab.com/a/b.git", "https://notgithub.com/a/b", "https://example.com/github.com/a/b", undefined]) assert.equal(gitHubOf(url), undefined, url)
  })

  test("only code-writing repos of the product on GitHub", () => {
    const repo = (name: string, url: string, role = "code-writing") => `  - name: ${name}\n    url: ${url}\n    role: ${role}\n`
    const yaml = `repos:\n${repo("shop", "https://github.com/a/shop")}${repo("old", "https://github.com/a/old", "read-only")}${repo("up", "https://github.com/a/up", "external-source")}${repo("lab", "https://gitlab.com/a/lab")}${repo("rules", "https://github.com/a/rules")}  - name: local\n    role: code-writing\nglobal-constitution: rules\n`

    assert.deepEqual(offeredRepos(yaml), [{ name: "shop", url: "https://github.com/a/shop" }])
  })
})
