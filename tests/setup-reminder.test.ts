import assert from "node:assert/strict"
import { spawn, spawnSync } from "node:child_process"
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, test } from "node:test"
import { parts, withParts } from "../skills/setup/scripts/parts.mjs"

const ROOT = join(import.meta.dirname, "..")
const HOOK = join("hooks", "setup-reminder.mjs")
const HOME = mkdtempSync(join(tmpdir(), "pp-home-"))
const ENV = { PATH: "", HOME, USERPROFILE: HOME }
const EARLIER = "Product Pipeline: run /setup again; this workspace was set up with an earlier version."
const changed = (words: string) => `Product Pipeline: run /setup again; it has changed ${words}.`

/** The parts as `/setup` saves them after a no to auto mode, or after a yes. */
function saved({ autoMode = false, without = [] as string[], stale = [] as string[] } = {}): Record<string, string> {
  const entries = Object.entries(parts() as Record<string, { checksum: string }>)
  const kept = entries.filter(([key]) => (autoMode || key !== "auto-mode") && !without.includes(key))
  return Object.fromEntries(kept.map(([key, { checksum }]) => [key, stale.includes(key) ? "000000000000" : checksum]))
}
/** A workspace in a folder whose name holds spaces. */
function workspace(yaml?: string): string {
  const root = mkdtempSync(join(tmpdir(), "pp work space-"))
  if (yaml !== undefined) writeFileSync(join(root, "pipeline.yaml"), yaml)
  return root
}
const setUp = (checksums = saved()) => workspace(withParts("repos: []\n", checksums))

function run(args: string[], { input = "", env = {}, plugin = ROOT, cwd = HOME } = {}) {
  const options = { input, env: { ...ENV, ...env }, cwd, encoding: "utf8" as const, timeout: 30_000 }
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(plugin, HOOK), ...args], options)
  return { status, stdout, stderr }
}
/** The hook as Claude Code runs it at a session start; returns the line for the PM, "" when there is none. */
function message(root: string, plugin = ROOT): string {
  const input = JSON.stringify({ hook_event_name: "SessionStart", source: "startup", cwd: root })
  const { status, stdout, stderr } = run([], { input, env: { CLAUDE_PROJECT_DIR: root }, plugin })
  assert.deepEqual([status, stderr], [0, ""])
  return stdout && JSON.parse(stdout).systemMessage
}
const SILENT = { status: 0, stdout: "", stderr: "" }

/** A later version of the plugin, in a folder whose name holds spaces. */
function pluginCopy(change: (plugin: string) => void): string {
  const plugin = mkdtempSync(join(tmpdir(), "pp new plugin-"))
  for (const folder of ["hooks", "skills/setup", "references"]) cpSync(join(ROOT, folder), join(plugin, folder), { recursive: true })
  change(plugin)
  return plugin
}
const append = (path: string) => (plugin: string) => appendFileSync(join(plugin, path), "\n// changed\n")
function newEntries(plugin: string) {
  const file = join(plugin, "skills/setup/scripts/parts.mjs")
  const text = readFileSync(file, "utf8")
  const next = text.replace("env files (.env,", "env files, new (.env,")
  assert.notEqual(next, text)
  writeFileSync(file, next)
}

function snapshot(folder: string): string[] {
  const names = readdirSync(folder, { recursive: true }) as string[]
  return names.sort().map((name) => {
    const stat = statSync(join(folder, name))
    return `${name} ${stat.mtimeMs} ${stat.isFile() ? readFileSync(join(folder, name), "utf8") : ""}`
  })
}

describe("the setup reminder", () => {
  test("the hook runs at the start of a new and a resumed session only", () => {
    const json = JSON.parse(readFileSync(join(ROOT, "hooks", "hooks.json"), "utf8"))

    assert.deepEqual(Object.keys(json.hooks), ["SessionStart"])
    assert.equal(json.hooks.SessionStart.length, 1)
    assert.equal(json.hooks.SessionStart[0].matcher, "startup|resume")
    assert.match(json.hooks.SessionStart[0].hooks[0].command, /^node "\$\{CLAUDE_PLUGIN_ROOT\}"\/hooks\/setup-reminder\.mjs$/)
    assert.equal(json.hooks.SessionStart[0].hooks[0].timeout, 10)
  })

  test("changed git guardrails give one line that names them and /setup", () => {
    const plugin = pluginCopy(append("skills/setup/hooks/git-guardrails.mjs"))

    assert.equal(message(setUp(), plugin), changed("the git guardrails"))
  })

  test("several changed parts are all named, in one line", () => {
    assert.equal(message(setUp(saved({ stale: ["git-guardrails", "block"] }))), changed("the git guardrails and the block of instructions for the AI"))
    assert.equal(
      message(setUp(saved({ stale: ["folder-boundary", "settings", "pipeline-yaml"] }))),
      changed("the folder boundary, the settings and the format of `pipeline.yaml`"),
    )
  })

  test("a part that a later version adds counts as changed", () => {
    assert.equal(message(setUp(saved({ without: ["domain-rules"] }))), changed("the domain rules"))
  })

  test("nothing changed: no output", () => {
    assert.equal(message(setUp()), "")
    assert.equal(message(setUp(saved({ autoMode: true }))), "")
    assert.equal(message(workspace(withParts("repos: []\r\n", saved()))), "")
  })

  test("a workspace without checksums gets the line until they are saved", () => {
    const older = [
      "plugin-version: 0.6.0\nrepos:\n  - name: app\n",
      "repos: []\n",
      "plugin-version: 0.6.0\n",
      "\uFEFFrepos: []\n",
      "\uFEFF# our product\r\nrepos:\r\n  - name: app\r\n",
      "repos:\r\nsetup: { block: 0123456789ab }\r\n",
    ]
    for (const yaml of older) {
      const root = workspace(yaml)

      assert.equal(message(root), EARLIER, yaml)
      assert.equal(message(root), EARLIER, yaml)
    }
    const root = workspace("plugin-version: 0.6.0\n")
    writeFileSync(join(root, "pipeline.yaml"), withParts("plugin-version: 0.6.0\n", saved()))
    assert.equal(message(root), "")
  })

  test("a pipeline.yaml of another tool: no output", () => {
    const others = [
      "stages:\n  - build\njobs:\n  build:\n    repos: none\n",
      "setup:\n  - npm ci\nsteps: []\n",
      "setup:\n  image: abc\n",
      "setup: { block: 0123456789ab }\n",
      "# repos: none\nmyrepos: []\n",
      "",
    ]
    for (const yaml of others) {
      const root = workspace(yaml)

      assert.equal(message(root), "", yaml)
      assert.deepEqual(run(["--check", root]), SILENT, yaml)
    }
  })

  test("another tool's setup: map in a workspace counts as no saved checksums", () => {
    assert.equal(message(workspace("repos: []\nsetup:\n  image: abc\n")), EARLIER)
  })

  test("saved checksums are read behind a byte order mark", () => {
    assert.equal(message(workspace(`\uFEFF${withParts("", saved())}repos: []\n`)), "")
  })

  test("changed auto mode entries count only after a yes", () => {
    const plugin = pluginCopy(newEntries)

    assert.equal(message(setUp(), plugin), "")
    assert.equal(message(setUp(saved({ autoMode: true })), plugin), changed("the auto mode entries"))
  })

  test("no pipeline.yaml, one that cannot be read, or broken input: no output, exit 0, nothing on stderr", () => {
    const unreadable = workspace()
    mkdirSync(join(unreadable, "pipeline.yaml"))
    for (const root of [workspace(), unreadable, join(HOME, "gone")]) {
      assert.equal(message(root), "", root)
      assert.deepEqual(run(["--check", root]), SILENT, root)
    }
    const due = workspace("repos: []\n")
    for (const input of ["", "not json", "null", "{}"]) assert.deepEqual(run([], { input }), SILENT, input)
    for (const input of ["", "not json"]) assert.deepEqual(run([], { input, env: { CLAUDE_PROJECT_DIR: due } }), SILENT, input)
    assert.deepEqual(run(["--check"]), SILENT)
  })

  test("a plugin that cannot be loaded or lacks a file: no output, exit 0, nothing on stderr", () => {
    const plugins = [
      pluginCopy((plugin) => rmSync(join(plugin, "references/domain.md"))),
      pluginCopy((plugin) => rmSync(join(plugin, "skills/setup/scripts/parts.mjs"))),
      pluginCopy(append("skills/setup/scripts/parts.mjs")),
      pluginCopy((plugin) => appendFileSync(join(plugin, "skills/setup/scripts/parts.mjs"), "\nnot javascript {\n")),
    ]
    const root = setUp(saved({ stale: ["block"] }))

    assert.equal(message(root, plugins[2]), changed("the block of instructions for the AI")) // the control: a copy that loads does speak
    for (const plugin of [plugins[0], plugins[1], plugins[3]]) assert.equal(message(root, plugin), "", plugin)
  })

  test("without CLAUDE_PROJECT_DIR the folder of the call is the workspace; with it, the folder of the call is not", () => {
    const due = workspace("repos: []\n")

    assert.equal(JSON.parse(run([], { input: JSON.stringify({ cwd: due }) }).stdout).systemMessage, EARLIER)
    assert.deepEqual(run([], { input: JSON.stringify({ cwd: due }), env: { CLAUDE_PROJECT_DIR: setUp() } }), SILENT)
  })

  test("--check prints the same line as text", () => {
    const due = workspace("repos: []\n")

    assert.deepEqual(run(["--check", due]), { ...SILENT, stdout: `${EARLIER}\n` })
    assert.deepEqual(run(["--check", "."], { cwd: due }), { ...SILENT, stdout: `${EARLIER}\n` })
    assert.deepEqual(run(["--check", setUp()]), SILENT)
  })

  test("an input that is never closed does not hold the session up", async () => {
    const child = spawn(process.execPath, [join(ROOT, HOOK)], { env: ENV, cwd: HOME, stdio: ["pipe", "pipe", "pipe"] })
    let output = ""
    child.stdout.on("data", (data) => (output += data))
    child.stderr.on("data", (data) => (output += data))
    const killer = setTimeout(() => child.kill(), 15_000)

    const status = await new Promise((resolve) => child.on("close", resolve))
    clearTimeout(killer)

    assert.deepEqual([status, output], [0, ""])
  })

  test("the hook writes nothing", () => {
    for (const root of [workspace("plugin-version: 0.6.0\n"), setUp(saved({ stale: ["block"] })), workspace()]) {
      const before = snapshot(root)

      message(root)
      run(["--check", root])

      assert.deepEqual(snapshot(root), before)
    }
    assert.deepEqual(readdirSync(HOME), [])
  })

  test("ask-product-pipeline uses the same check and names /setup next to the feature's step", () => {
    const text = readFileSync(join(ROOT, "skills", "ask-product-pipeline", "SKILL.md"), "utf8")

    assert.ok(text.includes("`node <plugin>/hooks/setup-reminder.mjs --check .`"))
    assert.match(text, /When it prints a line, name `\/setup` in addition to the next step/)
    assert.doesNotMatch(text, /new plugin version/)
  })
})
