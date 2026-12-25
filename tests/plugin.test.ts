import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const SKIP = new Set([".git", "node_modules", ".claude", ".vscode"])

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return []
    const path = join(dir, name)
    return statSync(path).isDirectory() ? filesUnder(path) : [path]
  })
}

describe("plugin skeleton", () => {
  test("the marketplace file lists exactly one plugin, product-pipeline", () => {
    const marketplace = JSON.parse(readFileSync(join(ROOT, ".claude-plugin", "marketplace.json"), "utf8"))

    assert.deepEqual(marketplace.plugins.map((plugin: { name: string }) => plugin.name), ["product-pipeline"])
  })

  test("the marketplace lists exactly the skills in skills/", () => {
    const marketplace = JSON.parse(readFileSync(join(ROOT, ".claude-plugin", "marketplace.json"), "utf8"))

    const listed = marketplace.plugins[0].skills.map((path: string) => path.replace("./skills/", "")).sort()
    assert.deepEqual(listed, readdirSync(join(ROOT, "skills")).sort())
  })

  test("package.json and the marketplace file name the same version", () => {
    const marketplace = JSON.parse(readFileSync(join(ROOT, ".claude-plugin", "marketplace.json"), "utf8"))
    const { version } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))

    assert.deepEqual([marketplace.version, marketplace.plugins[0].version], [version, version])
  })

  test("the guide on the steps and the marketplace know the solo build", () => {
    const read = (path: string) => readFileSync(join(ROOT, path), "utf8")
    for (const skill of ["/writing-plans", "/subagent-driven-development", "/executing-plans"]) assert.ok(read("docs/guides/the-steps-in-detail.md").includes(skill), skill)
    assert.doesNotMatch(read(".claude-plugin/marketplace.json"), /No code is written/)
    assert.equal(JSON.parse(read("package.json")).version, "0.12.0")
  })

  test("the guide on the steps knows the idea backlog, the choices and the out-of-scope list", () => {
    const guide = readFileSync(join(ROOT, "docs", "guides", "the-steps-in-detail.md"), "utf8")
    for (const words of ["| `/ideas` |", "out-of-scope.md", "Generate the spec + AI review", "Generate again + AI review"]) assert.ok(guide.includes(words), words)
  })

  test("the guide on the steps says how a statement becomes a rule, what the PM is asked, and where terms wait", () => {
    const guide = readFileSync(join(ROOT, "docs", "guides", "the-steps-in-detail.md"), "utf8")
    for (const words of ['"make this a rule"', "**Assumptions**", "**AI's call**", "**Calls that matter most**", "**Questions**", "stay in its feature folder until", "`/setup`"]) assert.ok(guide.includes(words), words)
    assert.match(readFileSync(join(ROOT, "README.md"), "utf8"), /Node 24\.2 or later:[^\n]*a feature's terms and rules/)
  })

  test("no text still speaks of merging locally, a plugin version in the workspace or setup after each update", () => {
    const files = [join(ROOT, "README.md"), ...["skills", "references", "agents", "docs/guides"].flatMap((dir) => filesUnder(join(ROOT, dir)))]
    const setup = join(ROOT, "skills", "setup")
    const stale = files.flatMap((file) =>
      readFileSync(file, "utf8")
        .split("\n")
        // setup takes an old `plugin-version` out of the workspace, so it has to name it
        .map((line) => (file.startsWith(setup) ? line.replaceAll("plugin-version", "") : line))
        .filter((line) => /merged? locally|plugin-version|after a new plugin version/i.test(line))
        .map((line) => `${relative(ROOT, file)}: ${line}`),
    )

    assert.deepEqual(stale, [])
  })

  test("no file names the predecessor", () => {
    // The name is assembled here so that this file does not contain it either.
    const predecessor = ["pm", "nexus"].join("-")

    const naming = filesUnder(ROOT).filter((file) => readFileSync(file, "utf8").toLowerCase().includes(predecessor))

    assert.deepEqual(naming, [])
  })
})
