import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, test } from "node:test"
import { pathToFileURL } from "node:url"
import {
  checksum, holds, isOldFormat, parts, PROTECTIONS, ranBefore, registered, savedParts, savedProtections, withoutProtection, withParts, withProtection, withProtections,
} from "../skills/setup/scripts/parts.mjs"

const ROOT = join(import.meta.dirname, "..")
const WORDS = {
  "files-settings": "the settings for files outside the workspace",
  "git-history-settings": "the settings for the git history",
  "secrets-settings": "the settings for secrets",
  "auto-mode": "the auto mode entries",
}
type Parts = Record<string, { words: string; checksum: string }>

/** What setup writes comes from these two folders of the plugin. */
function copyOfPlugin(): string {
  const root = mkdtempSync(join(tmpdir(), "pp-plugin-"))
  for (const folder of ["skills/setup", "references"]) cpSync(join(ROOT, folder), join(root, folder), { recursive: true })
  return root
}
/** The parts as a session sees them that starts in `cwd`; the output must be nothing but the printed result. */
function partsOf(plugin: string, { cwd = plugin, env = {} }: { cwd?: string; env?: Record<string, string> } = {}): Parts {
  const url = pathToFileURL(join(plugin, "skills/setup/scripts/parts.mjs")).href
  const code = `const { parts } = await import(${JSON.stringify(url)}); process.stdout.write(JSON.stringify(parts()))`
  const { stdout, stderr } = spawnSync(process.execPath, ["--input-type=module", "-e", code], { cwd, env, encoding: "utf8" })
  assert.equal(stderr, "")
  return JSON.parse(stdout)
}
function changedBy(change: (plugin: string) => void): string[] {
  const plugin = copyOfPlugin()
  const before = partsOf(plugin)
  change(plugin)
  const after = partsOf(plugin)
  return Object.keys(before).filter((key) => before[key].checksum !== after[key].checksum)
}

describe("the parts setup writes", () => {
  test("every part has its words and a checksum", () => {
    const all: Parts = parts()

    assert.deepEqual(Object.fromEntries(Object.entries(all).map(([key, { words }]) => [key, words])), WORDS)
    for (const [key, part] of Object.entries(all)) assert.match(part.checksum, /^[0-9a-f]{12}$/, key)
  })

  test("a change of a rule changes only its protection", () => {
    const replaceIn = (from: string, to: string) =>
      changedBy((plugin) => {
        const path = join(plugin, "skills/setup/scripts/parts.mjs")
        const text = readFileSync(path, "utf8")
        assert.ok(text.includes(from), from)
        writeFileSync(path, text.replace(from, to))
      })

    assert.deepEqual(replaceIn("Bash(git push -f *)", "Bash(git push -x *)"), ["git-history-settings"])
    assert.deepEqual(replaceIn("Read(./.env.local)", "Read(./.env.test)"), ["secrets-settings"])
  })

  test("the checksums do not depend on the machine: another temp folder gives the same ones", () => {
    const cwd = mkdtempSync(join(tmpdir(), "pp-elsewhere-"))
    const other = mkdtempSync(join(tmpdir(), "pp-other-"))

    assert.deepEqual(partsOf(copyOfPlugin(), { cwd, env: { TMPDIR: other, TEMP: other, TMP: other, HOME: other, PATH: "" } }), parts())
  })

  test("a checkout with Windows line ends gives the same checksums", () => {
    const plugin = copyOfPlugin()
    for (const path of readdirSync(plugin, { recursive: true }).map((name) => join(plugin, String(name)))) {
      if (statSync(path).isFile()) writeFileSync(path, readFileSync(path, "utf8").replaceAll("\n", "\r\n"))
    }

    assert.deepEqual(partsOf(plugin), parts())
  })
})

describe("the protections", () => {
  test("each has its words, its hook and its rules, and none turns on the sandbox", () => {
    assert.deepEqual(Object.keys(PROTECTIONS), ["files", "git-history", "secrets"])
    for (const [name, { words, hook, settings }] of Object.entries(PROTECTIONS)) {
      assert.ok(words, name)
      assert.ok(settings.hooks.some((entry) => entry.file === hook), name)
      assert.doesNotMatch(JSON.stringify(settings), /sandbox/)
    }
  })

  test("a protection is put in once and taken out again, and the settings around it stay", () => {
    const mine = { model: "opus", permissions: { allow: ["Bash(ls)"], deny: ["WebSearch"] } }
    for (const [name, { settings }] of Object.entries(PROTECTIONS)) {
      const once = withProtection(mine, settings)

      assert.deepEqual(withProtection(once, settings), once)
      assert.ok(holds(once, settings) && registered(once, name), name)
      assert.ok(!holds(mine, settings) && !registered(mine, name), name)
      assert.deepEqual(withoutProtection(once, settings), mine)
    }
  })

  test("the choices are read and written, also with Windows line ends", () => {
    const choices = { files: "taken", "git-history": "declined" }
    for (const yaml of ["repos: []\n", "repos: []\r\n"]) {
      assert.equal(savedProtections(yaml), undefined)
      const text = withProtections(yaml, choices)
      assert.deepEqual(savedProtections(text), choices)
      assert.equal(withProtections(text, choices), text)
      assert.equal(text.includes("\r\n"), yaml.includes("\r\n"))
    }
  })

  test("a workspace is known by checksums of now or of the version before", () => {
    assert.ok(ranBefore("setup:\n  secrets-settings: aaa111\n"))
    assert.ok(ranBefore("setup:\n  domain-rules: aaa111\n"))
    assert.ok(!ranBefore("setup:\n  image: abc\n"))
    assert.ok(!ranBefore("repos: []\n"))
    assert.ok(isOldFormat("setup:\n  domain-rules: aaa111\n"))
    assert.ok(isOldFormat("plugin-version: 0.6.0\nprotections:\n  files: taken\n"))
    assert.ok(!isOldFormat("protections:\n  files: taken\n"))
  })
})

describe("the saved checksums in pipeline.yaml", () => {
  const YAML = "# mine\nlinks: []\nplugin-version: 0.6.0\nsetup: # by setup\n  block: aaa111\n  # keep\n  gone: bbb222\n\n# about the repos\nrepos:\n- name: app # own\n  plugin-version: x\n"

  test("only the entries of the setup section are read", () => {
    assert.deepEqual(savedParts(YAML), { block: "aaa111", gone: "bbb222" })
    assert.deepEqual(savedParts("repos:\n  - name: app\n# setup:\n#   block: aaa111\n"), {})
    assert.deepEqual(savedParts(""), {})
  })

  test("the section is replaced where it stands, plugin-version goes, every other line stays", () => {
    assert.equal(
      withParts(YAML, { block: "ccc333", settings: "ddd444" }),
      "# mine\nlinks: []\nsetup: # by setup\n  # keep\n  block: ccc333\n  settings: ddd444\n\n# about the repos\nrepos:\n- name: app # own\n  plugin-version: x\n",
    )
  })

  test("a missing section is added at the end, also without a last line break", () => {
    assert.equal(withParts("repos: []", { block: "ccc333" }), "repos: []\nsetup:\n  block: ccc333\n")
  })

  const ONE_LINE = {
    "setup: {}": "setup:",
    "setup: null": "setup:",
    "setup: {block: aaa111, auto-mode: bbb222}": "setup:",
    "setup: {} # by setup": "setup: # by setup",
    "setup: # by setup": "setup: # by setup",
    "setup: {\n  block: aaa111,\n  auto-mode: bbb222\n}": "setup:",
    "setup: {\n  block: aaa111,\n  auto-mode: bbb222 }": "setup:",
    "setup: { # by setup\n  block: aaa111,\n\n  # keep\n  }": "setup: # by setup\n  # keep",
  }
  for (const [form, header] of Object.entries(ONE_LINE)) {
    test(`a section written as ${JSON.stringify(form)} becomes a section with one line per part`, () => {
      for (const end of ["\n", "\r\n"]) {
        const lines = (text: string) => text.replaceAll("\n", end)
        const yaml = lines(`links: []\n${form}\n\n# about the repos\nrepos: []\n`)

        assert.deepEqual(savedParts(yaml), {})
        const once = withParts(yaml, { block: "ccc333" })
        assert.equal(once, lines(`links: []\n${header}\n  block: ccc333\n\n# about the repos\nrepos: []\n`))
        assert.equal(withParts(once, { block: "ccc333" }), once)
      }
    })
  }

  test("Windows line ends are read and kept", () => {
    const crlf = (text: string) => text.replaceAll("\n", "\r\n")

    assert.deepEqual(savedParts(crlf(YAML)), savedParts(YAML))
    assert.equal(withParts(crlf(YAML), { block: "ccc333" }), crlf(withParts(YAML, { block: "ccc333" })))
    assert.equal(withParts("a: 1\r\nb: 2", { block: "ccc333" }), "a: 1\r\nb: 2\r\nsetup:\r\n  block: ccc333\r\n")
  })

  test("what was written is read again, and writing it twice changes nothing", () => {
    const saved = { block: checksum("a"), "auto-mode": checksum("b") }
    const once = withParts(YAML, saved)

    assert.deepEqual(savedParts(once), saved)
    assert.equal(withParts(once, saved), once)
  })
})
