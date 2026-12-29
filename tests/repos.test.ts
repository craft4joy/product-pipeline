import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, test } from "node:test"
import { codeReposOf, docsHomeOf, folderOf, globalConstitutionOf, reposOf } from "../skills/setup/scripts/repos.mjs"

const SCRIPT = join(import.meta.dirname, "..", "skills", "setup", "scripts", "repos.mjs")
// Never the home folder of the person who runs the tests
const HOME = mkdtempSync(join(tmpdir(), "pp-home-"))
process.env.HOME = HOME
process.env.USERPROFILE = HOME

const YAML = `# mine
owner: me
repos: # by hand
  - name: app # the product
    url: https://github.com/acme/app.git
    role: code-writing        # or read-only
    docs-home: true
  # - name: gone
  - name: "global"
    url: 'git@github.com:acme/global.git'
    role: code-writing
    folder: "../global one" # shared
    docs-home: true
  - role: read-only
    name: legacy

    folder: ~/code/legacy
    checks:
      - name: not a repo
        role: code-writing
  - name: library
    url: https://example.com/a#b
    role: external-source
    # folder: /not/this
    for: a library
global-constitution: global # connected
links:
  - name: a link
    url: https://example.com
`
const APP = { name: "app", url: "https://github.com/acme/app.git", role: "code-writing", docsHome: true, folder: undefined }
const GLOBAL = { name: "global", url: "git@github.com:acme/global.git", role: "code-writing", docsHome: true, folder: "../global one" }
const LEGACY = { name: "legacy", url: undefined, role: "read-only", docsHome: false, folder: "~/code/legacy" }
const LIBRARY = { name: "library", url: "https://example.com/a#b", role: "external-source", docsHome: false, folder: undefined }

describe("the repos of pipeline.yaml", () => {
  test("every repo is read, with comments and quotes, and nothing else", () => {
    assert.deepEqual(reposOf(YAML), [APP, GLOBAL, LEGACY, LIBRARY])
  })

  test("Windows line ends, a byte order mark, and a list without indentation give the same repos", () => {
    const [before, list, after] = YAML.split(/(?<=repos: # by hand\n)|(?=global-constitution)/)
    const flat = before + list.replace(/^ {2}/gm, "") + after
    assert.match(flat, /^- name: app/m)

    for (const yaml of [`\uFEFF${YAML}`.replaceAll("\n", "\r\n"), flat]) {
      assert.deepEqual(reposOf(yaml), [APP, GLOBAL, LEGACY, LIBRARY])
      assert.equal(globalConstitutionOf(yaml), "global")
    }
  })

  test("a bare ~ is an empty value, a quoted one is the home folder", () => {
    const folderIn = (value: string) => reposOf(`repos:\n  - name: app\n    folder: ${value}\n`)[0].folder

    assert.deepEqual(["~", "~ # none", '"~"', "'~'", "~/x"].map(folderIn), [undefined, undefined, "~", "~", "~/x"])
  })

  test("no repos give an empty list", () => {
    for (const yaml of ["", "repos: []\n", "links:\n  - name: x\n"]) assert.deepEqual(reposOf(yaml), [])
  })
})

describe("the folder of a repo", () => {
  const workspace = join(HOME, "work", "space")
  const cases: [string | undefined, string][] = [
    [undefined, join(workspace, "repos", "app")],
    ["../global one", join(HOME, "work", "global one")],
    ["~/x", join(HOME, "x")],
    [join(HOME, "abs", "x"), join(HOME, "abs", "x")],
    ["~x", join(workspace, "~x")],
  ]
  for (const [folder, expected] of cases)
    test(`${folder?.replace(HOME, "<absolute>") ?? "no folder"} becomes an absolute path`, () => {
      assert.equal(folderOf(workspace, { name: "app", folder }), expected)
    })
})

describe("the global constitution", () => {
  test("is a repo's name, none, or was never asked", () => {
    assert.equal(globalConstitutionOf(YAML), "global")
    assert.equal(globalConstitutionOf("global-constitution: none # for now\r\n"), "none")
    for (const yaml of ["", "# global-constitution: x\n", "global-constitution:\n", "repos:\n  global-constitution: x\n"]) assert.equal(globalConstitutionOf(yaml), undefined, yaml)
  })

  test("is neither the docs home nor a code repo of the product", () => {
    assert.deepEqual(docsHomeOf(YAML), APP)
    assert.deepEqual(codeReposOf(YAML), [APP, LEGACY])
    assert.equal(docsHomeOf(YAML.replace("    docs-home: true\n", "")), undefined)
  })

  test("a workspace connected to none keeps all its code repos", () => {
    const yaml = YAML.replace("global-constitution: global", "global-constitution: none")

    assert.deepEqual(codeReposOf(yaml), [APP, GLOBAL, LEGACY])
  })
})

describe("the list for the skills", () => {
  const list = (root: string) => {
    const { stdout, stderr, status } = spawnSync(process.execPath, [SCRIPT, "list", root], { encoding: "utf8" })
    return { stdout, stderr, status }
  }

  test("names every repo with its folder, and which lie outside", () => {
    const root = mkdtempSync(join(tmpdir(), "pp work space-"))
    writeFileSync(join(root, "pipeline.yaml"), YAML.replace("  - name: library\n", "  - name: library\n    folder: vendor/library\n"))

    const { stdout, stderr } = list(root)

    assert.equal(stderr, "")
    assert.deepEqual(JSON.parse(stdout), [
      { name: "app", role: "code-writing", docsHome: true, globalConstitution: false, outside: false, folder: join(root, "repos", "app") },
      { name: "global", role: "code-writing", docsHome: false, globalConstitution: true, outside: true, folder: join(dirname(root), "global one") },
      { name: "legacy", role: "read-only", docsHome: false, globalConstitution: false, outside: true, folder: join(HOME, "code", "legacy") },
      { name: "library", role: "external-source", docsHome: false, globalConstitution: false, outside: false, folder: join(root, "vendor", "library") },
    ])
  })

  test("without pipeline.yaml it says so", () => {
    const { stdout, stderr, status } = list(mkdtempSync(join(tmpdir(), "pp-empty-")))

    assert.deepEqual([stdout, status], ["", 1])
    assert.match(stderr, /^pipeline\.yaml is not there/)
  })
})
