import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, test } from "node:test"
import { parts, savedParts } from "../skills/setup/scripts/parts.mjs"
import { missingSandboxTools } from "../skills/setup/scripts/workspace-files.mjs"

const SCRIPT = join(import.meta.dirname, "..", "skills", "setup", "scripts", "workspace-files.mjs")
const HOOKS = ["folder-boundary.mjs", "git-guardrails.mjs", "hook-tools.mjs", "secrets-guard.mjs"]

function workspaceWith(files: Record<string, string> = {}): string {
  const root = mkdtempSync(join(tmpdir(), "pp-workspace-"))
  for (const [path, content] of Object.entries(files)) put(root, path, content)
  return root
}
function put(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), content)
}
function run(...args: string[]): { out: string; err: string; status: number | null } {
  const { stdout, stderr, status } = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" })
  return { out: stdout, err: stderr, status }
}
const read = (root: string, path: string) => readFileSync(join(root, path), "utf8")
const json = (root: string, path: string) => JSON.parse(read(root, path))
const everything = (root: string) => readdirSync(root, { recursive: true }).map(String).sort()

describe("workspace files of setup", () => {
  test("check writes nothing and lists what is new", () => {
    const root = workspaceWith()

    const { out } = run("check", root)

    assert.deepEqual(everything(root), [])
    assert.match(out, /^new: \.claude\/hooks\/git-guardrails\.mjs$/m)
    assert.match(out, /^new: docs\/agents\/domain\.md$/m)
  })

  test("write creates the hooks, the domain rules, the settings and .gitignore, and no feature folder or docs tree", () => {
    const root = workspaceWith()

    assert.equal(run("write", root).status, 0)

    assert.deepEqual(readdirSync(join(root, ".claude", "hooks")).sort(), HOOKS)
    assert.match(read(root, "docs/agents/domain.md"), /# Domain rules/)
    assert.equal(read(root, ".gitignore"), "repos/\n.claude/settings.local.json\n")
    assert.deepEqual(readdirSync(root).sort(), [".claude", ".gitignore", "docs"])
    assert.deepEqual(readdirSync(join(root, "docs")), ["agents"])
  })

  test("the settings hold the reading block, the sandbox and exactly three hooks", () => {
    const root = workspaceWith()
    run("write", root)
    const settings = json(root, ".claude/settings.json")

    assert.equal(settings.permissions.blockReadsOutsideWorkingDirectories, true)
    assert.equal(settings.permissions.blockWritesOutsideWorkingDirectories, undefined)
    assert.equal(settings.permissions.allow, undefined)
    assert.equal(settings.sandbox.enabled, true)
    assert.deepEqual(
      settings.hooks.PreToolUse.map((entry: { hooks: { command: string }[] }) => entry.hooks[0].command.match(/[\w-]+\.mjs/)?.[0]),
      ["folder-boundary.mjs", "git-guardrails.mjs", "secrets-guard.mjs"],
    )
    assert.match(settings.hooks.DirectoryAdded[0].hooks[0].command, /folder-boundary\.mjs/)
    assert.deepEqual(json(root, ".claude/settings.local.json"), { permissions: { additionalDirectories: [tmpdir()] } })
  })

  test("a hook works from where setup put it", () => {
    const root = workspaceWith()
    run("write", root)

    const input = JSON.stringify({ tool_name: "Bash", tool_input: { command: "git push --force" } })
    const { stdout } = spawnSync(process.execPath, [join(root, ".claude", "hooks", "git-guardrails.mjs")], { input, encoding: "utf8" })

    assert.match(stdout, /"permissionDecision":"deny"/)
  })

  test("what the PM already has in the settings and in .gitignore stays", () => {
    const own = { type: "command", command: "./mine.sh" }
    const root = workspaceWith({
      ".claude/settings.json": JSON.stringify({ model: "opus", hooks: { PreToolUse: [{ matcher: "Bash", hooks: [own] }] }, sandbox: { enabled: false } }),
      ".claude/settings.local.json": JSON.stringify({ permissions: { allow: ["Bash(ls)"], additionalDirectories: ["../x"] } }),
      ".gitignore": "node_modules/\nrepos/",
    })

    const { out } = run("write", root)

    const settings = json(root, ".claude/settings.json")
    assert.equal(settings.model, "opus")
    assert.deepEqual(settings.hooks.PreToolUse[0].hooks, [own])
    assert.equal(settings.hooks.PreToolUse.length, 4)
    assert.equal(settings.sandbox.enabled, false)
    assert.match(out, /^kept: sandbox\.enabled is false in \.claude\/settings\.json$/m)
    assert.deepEqual(json(root, ".claude/settings.local.json").permissions, { allow: ["Bash(ls)"], additionalDirectories: ["../x", tmpdir()] })
    assert.equal(read(root, ".gitignore"), "node_modules/\nrepos/\n.claude/settings.local.json\n")
  })

  test("the settings hold every backstop rule, next to the PM's own deny rules", () => {
    const own = ["WebSearch", "Bash(git push -f *)"]
    const added = ["Bash(git push --force *)", "Bash(git reset --hard *)", "Read(./.env)", "Read(./.env.local)", "Edit(./.env)", "Edit(./.env.local)"]
    const fresh = workspaceWith()
    const withOwn = workspaceWith({ ".claude/settings.json": JSON.stringify({ permissions: { deny: own } }) })

    for (const root of [fresh, withOwn, withOwn]) run("write", root)

    assert.deepEqual(json(fresh, ".claude/settings.json").permissions.deny, [added[0], own[1], ...added.slice(1)])
    assert.deepEqual(json(withOwn, ".claude/settings.json").permissions.deny, [...own, ...added])
  })

  test("a second run changes nothing", () => {
    const root = workspaceWith()
    run("write", root)
    const before = everything(root).filter((path) => statSync(join(root, path)).isFile()).map((path) => read(root, path))

    run("write", root)

    assert.deepEqual(everything(root).filter((path) => statSync(join(root, path)).isFile()).map((path) => read(root, path)), before)
  })

  test("an older file of setup that the PM did not change is replaced", () => {
    const root = workspaceWith()
    run("write", root)
    const current = read(root, ".claude/hooks/secrets-guard.mjs")
    put(root, ".claude/hooks/secrets-guard.mjs", "// older\n")
    const older = run("mark", join(root, ".claude/hooks/secrets-guard.mjs"))
    assert.equal(older.status, 0)

    assert.match(run("check", root).out, /^update: \.claude\/hooks\/secrets-guard\.mjs$/m)
    run("write", root)

    assert.equal(read(root, ".claude/hooks/secrets-guard.mjs"), current)
  })

  test("a file the PM changed, or that setup did not write, is reported and kept until the PM chooses", () => {
    const root = workspaceWith({ "docs/agents/domain.md": "# Mine\n" })
    run("write", root)
    const hook = `${read(root, ".claude/hooks/git-guardrails.mjs")}// my line\n`
    put(root, ".claude/hooks/git-guardrails.mjs", hook)

    const { out } = run("write", root)

    assert.match(out, /^changed by the PM: \.claude\/hooks\/git-guardrails\.mjs$/m)
    assert.match(out, /^not from setup: docs\/agents\/domain\.md$/m)
    assert.equal(read(root, ".claude/hooks/git-guardrails.mjs"), hook)
    assert.equal(read(root, "docs/agents/domain.md"), "# Mine\n")

    run("write", root, "--replace", "docs/agents/domain.md")

    assert.match(read(root, "docs/agents/domain.md"), /# Domain rules/)
    assert.equal(read(root, ".claude/hooks/git-guardrails.mjs"), hook)
  })

  test("settings that are not valid JSON stop the run before anything is written", () => {
    const root = workspaceWith({ ".claude/settings.json": "{ broken" })

    const { err, status } = run("write", root)

    assert.equal(status, 1)
    assert.match(err, /^\.claude\/settings\.json is not valid JSON/)
    assert.deepEqual(everything(root), [".claude", ".claude/settings.json"])
  })

  test("missing sandbox tools are named; macOS needs none; Windows has no sandbox", () => {
    assert.deepEqual(missingSandboxTools("linux", () => false), ["bubblewrap", "socat"])
    assert.deepEqual(missingSandboxTools("linux", (tool: string) => tool === "bwrap"), ["socat"])
    assert.deepEqual(missingSandboxTools("darwin", () => false), [])
    assert.deepEqual(missingSandboxTools("win32", () => true), ["a system with a sandbox (WSL2)"])
  })
})

describe("checksums of setup in pipeline.yaml", () => {
  const YAML = "# mine\nlinks: []\nplugin-version: 0.6.0 # old\nowner: me\nrepos: # by hand\n  - role: code-writing\n    name: app\n"
  // Without the auto mode entries: their checksum is saved once the PM has them
  const current = Object.fromEntries(Object.entries(parts()).filter(([key]) => key !== "auto-mode").map(([key, part]) => [key, part.checksum]))
  const section = ["setup:", ...Object.entries(current).map(([key, value]) => `  ${key}: ${value}`), ""].join("\n")

  test("checksums writes the section, removes plugin-version and keeps entries, comments and order", () => {
    const root = workspaceWith({ "pipeline.yaml": YAML })

    const { out, status } = run("checksums", root)

    assert.equal(status, 0)
    assert.equal(out, "saved: pipeline.yaml, the checksums of what setup writes\n")
    assert.equal(read(root, "pipeline.yaml"), YAML.replace("plugin-version: 0.6.0 # old\n", "") + section)
    assert.deepEqual(everything(root), ["pipeline.yaml"])
  })

  test("a pipeline.yaml with Windows line ends is read and stays in its line ends", () => {
    const old = `${YAML}setup:\n  block: aaa111\n  auto-mode: bbb222\n`.replaceAll("\n", "\r\n")
    const root = workspaceWith({ "pipeline.yaml": old })

    run("checksums", root)

    const text = read(root, "pipeline.yaml")
    assert.doesNotMatch(text, /[^\r]\n/)
    assert.deepEqual(savedParts(text), { ...current, "auto-mode": "bbb222" })
  })

  test("the checksum of the auto mode entries stays when it is there, and is not added", () => {
    const root = workspaceWith({ "pipeline.yaml": `${YAML}setup:\n  auto-mode: bbb222\n` })
    run("checksums", root)
    assert.deepEqual(savedParts(read(root, "pipeline.yaml")), { ...current, "auto-mode": "bbb222" })

    const without = workspaceWith({ "pipeline.yaml": YAML })
    run("checksums", without)
    assert.ok(!("auto-mode" in savedParts(read(without, "pipeline.yaml"))))
  })

  test("checksums saves the plugin's version of a part also when the PM kept a changed file", () => {
    const mine = "// mine\n"
    const root = workspaceWith({ "pipeline.yaml": YAML, ".claude/hooks/git-guardrails.mjs": mine, "docs/agents/domain.md": "# Mine\n" })
    run("write", root)

    run("checksums", root)

    assert.equal(read(root, ".claude/hooks/git-guardrails.mjs"), mine)
    const saved = savedParts(read(root, "pipeline.yaml"))
    assert.equal(saved["git-guardrails"], current["git-guardrails"])
    assert.equal(saved["domain-rules"], current["domain-rules"])
  })

  test("a one-line setup entry becomes a section, and a second run changes nothing", () => {
    const root = workspaceWith({ "pipeline.yaml": `setup: {block: aaa111}\n${YAML}` })

    run("checksums", root)
    const once = read(root, "pipeline.yaml")
    run("checksums", root)

    assert.equal(once, section + YAML.replace("plugin-version: 0.6.0 # old\n", ""))
    assert.equal(read(root, "pipeline.yaml"), once)
  })

  test("without pipeline.yaml nothing is written and the reason is named", () => {
    const root = workspaceWith()

    const { err, status } = run("checksums", root)

    assert.equal(status, 1)
    assert.match(err, /^pipeline\.yaml is not there/)
    assert.deepEqual(everything(root), [])
  })
})

describe("the block in CLAUDE.md", () => {
  const BLOCK = "## Agent skills\n\n### Boundaries\n- Always: test\n"
  const withBlock = (root: string, block = BLOCK, ...more: string[]) => {
    const file = join(mkdtempSync(join(tmpdir(), "pp-block-")), "block.md")
    writeFileSync(file, block)
    return run("block", root, file, ...more)
  }

  test("goes into a new CLAUDE.md when there is neither CLAUDE.md nor AGENTS.md", () => {
    const root = workspaceWith()
    withBlock(root)

    assert.match(read(root, "CLAUDE.md"), /^## Agent skills\n[\s\S]*- Always: test\n/)
  })

  test("goes into CLAUDE.md when both exist, and into AGENTS.md when only that exists", () => {
    const both = workspaceWith({ "CLAUDE.md": "# Mine\n", "AGENTS.md": "# Agents\n" })
    withBlock(both)
    assert.match(read(both, "CLAUDE.md"), /^# Mine\n\n## Agent skills\n/)
    assert.equal(read(both, "AGENTS.md"), "# Agents\n")

    const only = workspaceWith({ "AGENTS.md": "# Agents\n" })
    withBlock(only)
    assert.match(read(only, "AGENTS.md"), /## Agent skills/)
    assert.ok(!existsSync(join(only, "CLAUDE.md")))
  })

  test("is replaced on a second run; the text around it stays", () => {
    const root = workspaceWith({ "CLAUDE.md": "# Mine\n\nBefore.\n" })
    withBlock(root)
    put(root, "CLAUDE.md", `${read(root, "CLAUDE.md")}\n## After\n\nText.\n`)

    withBlock(root, BLOCK.replace("test", "lint"))

    const text = read(root, "CLAUDE.md")
    assert.equal(text.match(/## Agent skills/g)?.length, 1)
    assert.match(text, /^# Mine\n\nBefore\.\n\n## Agent skills\n/)
    assert.match(text, /- Always: lint\n/)
    assert.doesNotMatch(text, /- Always: test/)
    assert.match(text, /\n\n## After\n\nText\.\n$/)
  })

  test("that the PM changed is reported and kept until the PM chooses", () => {
    const root = workspaceWith()
    withBlock(root)
    put(root, "CLAUDE.md", read(root, "CLAUDE.md").replace("- Always: test", "- Always: test\n- Never: my rule"))

    assert.match(withBlock(root).out, /^changed by the PM: CLAUDE\.md, "Agent skills"$/m)
    assert.match(read(root, "CLAUDE.md"), /my rule/)

    withBlock(root, BLOCK, "--replace")
    assert.doesNotMatch(read(root, "CLAUDE.md"), /my rule/)
  })
})
