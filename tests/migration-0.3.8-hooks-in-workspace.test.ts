import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const SCRIPT = join(ROOT, "migrations", "0.3.8-hooks-in-workspace.sh")

function fixture(profile: string): string {
  const root = mkdtempSync(join(tmpdir(), "mig038-"))
  writeFileSync(join(root, "pipeline.yaml"), profile)
  return root
}

function run(root: string) {
  const result = spawnSync("bash", [SCRIPT, root], { encoding: "utf8" })
  assert.equal(result.status, 0, result.stderr)
  return result.stdout
}

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8")
const settings = (root: string) => JSON.parse(read(root, ".claude/settings.json"))
const commands = (root: string) =>
  settings(root).hooks.PreToolUse.flatMap((e: any) => e.hooks.map((h: any) => h.command))

const block = "downstream: [build]\nwrite-code:\n  branch: feature branch only\n  push: ask\n  merge-request: never\n  repo: repos/x\ngit: { commits: by-hand }\n"

describe("migration 0.3.8 hooks in the workspace", () => {
  test("writes both hooks, executable, and wires them", () => {
    const root = fixture(block)
    run(root)
    for (const name of ["block-dangerous-git.sh", "protect-secrets.sh"]) {
      assert.ok(statSync(join(root, ".claude/hooks", name)).mode & 0o100, `${name} executable`)
    }
    assert.equal(
      read(root, ".claude/hooks/block-dangerous-git.sh"),
      read(ROOT, "skills/git-guardrails-claude-code/scripts/block-dangerous-git.sh"),
    )
    assert.equal(
      read(root, ".claude/hooks/protect-secrets.sh"),
      read(ROOT, "hook-templates/protect-secrets.sh"),
    )
    assert.equal(commands(root).length, 2)
  })

  test("keeps the user's edits and other settings, and a re-run changes nothing", () => {
    const root = fixture(block)
    mkdirSync(join(root, ".claude/hooks"), { recursive: true })
    writeFileSync(join(root, ".claude/hooks/block-dangerous-git.sh"), "#!/bin/bash\n# mine\n")
    writeFileSync(
      join(root, ".claude/settings.json"),
      JSON.stringify({ model: "x", hooks: { PreToolUse: [{ matcher: "Edit", hooks: [{ type: "command", command: "mine.sh" }] }] } }),
    )
    run(root)
    assert.equal(read(root, ".claude/hooks/block-dangerous-git.sh"), "#!/bin/bash\n# mine\n")
    assert.equal(settings(root).model, "x")
    assert.ok(commands(root).includes("mine.sh"))
    const after = read(root, ".claude/settings.json")
    const profile = read(root, "pipeline.yaml")
    run(root)
    assert.equal(read(root, ".claude/settings.json"), after)
    assert.equal(read(root, "pipeline.yaml"), profile)
    assert.equal(commands(root).length, 3)
  })

  test("removes write-code.push, block and inline", () => {
    const root = fixture(block)
    run(root)
    assert.equal(read(root, "pipeline.yaml"), block.replace("  push: ask\n", ""))
    const inline = fixture("write-code: { branch: feature branch only, push: ask, merge-request: never }\ngit: { commits: by-hand }\n")
    run(inline)
    assert.equal(read(inline, "pipeline.yaml"), "write-code: { branch: feature branch only, merge-request: never }\ngit: { commits: by-hand }\n")
  })

  test("an invalid settings file is left alone", () => {
    const root = fixture(block)
    mkdirSync(join(root, ".claude"), { recursive: true })
    writeFileSync(join(root, ".claude/settings.json"), "{ not json")
    const out = run(root)
    assert.equal(read(root, ".claude/settings.json"), "{ not json")
    assert.match(out, /not valid JSON/)
  })
})

describe("plugin ships no hook", () => {
  test("no hooks folder and no hook in the manifest", () => {
    assert.equal(existsSync(join(ROOT, "hooks")), false)
    const manifest = JSON.parse(read(ROOT, ".claude-plugin/marketplace.json"))
    for (const plugin of manifest.plugins) assert.equal(plugin.hooks, undefined, plugin.name)
  })

  test("the OpenCode plugin has no git guard", () => {
    assert.doesNotMatch(read(ROOT, "src/index.ts"), /checkDangerousGit|DANGEROUS_GIT/)
  })

  const hasJq = spawnSync("sh", ["-c", "command -v jq"]).status === 0
  test("the upstream git guard skill is in the planning plugin and blocks every push", { skip: !hasJq }, () => {
    const manifest = JSON.parse(read(ROOT, ".claude-plugin/marketplace.json"))
    assert.ok(manifest.plugins[0].skills.includes("./skills/git-guardrails-claude-code"))
    const r = spawnSync("bash", [join(ROOT, "skills/git-guardrails-claude-code/scripts/block-dangerous-git.sh")], {
      input: JSON.stringify({ tool_input: { command: "git push origin feature/x" } }),
      encoding: "utf8",
    })
    assert.equal(r.status, 2)
  })

  test("no profile key for push", () => {
    assert.doesNotMatch(read(ROOT, "skills/pipeline-rules/PROFILE.md"), /^\s+push:/m)
    assert.doesNotMatch(read(ROOT, "skills/setup-product-pipeline/profiles/solo-builder.yaml"), /^\s+push:/m)
  })
})
