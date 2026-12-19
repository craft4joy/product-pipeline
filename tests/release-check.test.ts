import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "release-check.py")
const w = (root: string, rel: string, text: string) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true })
  writeFileSync(join(root, rel), text)
}
const git = (root: string, ...a: string[]) =>
  spawnSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@t", ...a], { encoding: "utf8" })
const PIN = "mcp-atlassian==0.23.1"

// A tiny plugin repo, committed on `main`, then a working branch.
function repo() {
  const r = mkdtempSync(join(tmpdir(), "release-check-"))
  git(r, "init", "-q", "-b", "main")
  w(r, "package.json", JSON.stringify({ version: "0.3.8" }))
  w(r, ".claude-plugin/marketplace.json", JSON.stringify({ version: "0.3.8", plugins: [{ name: "product-pipeline", version: "0.3.8" }] }))
  w(r, "skills/index.json", JSON.stringify({ skills: [{ name: "a", version: "1", files: ["SKILL.md"] }, { name: "setup-product-pipeline", version: "1", files: ["install-deps.sh", "mcp-atlassian.json"] }] }))
  w(r, "skills/a/SKILL.md", "one two three")
  w(r, "skills/setup-product-pipeline/mcp-atlassian.json", PIN)
  w(r, "skills/setup-product-pipeline/install-deps.sh", PIN)
  git(r, "add", "."); git(r, "commit", "-qm", "base")
  git(r, "checkout", "-qb", "work")
  return r
}
const run = (r: string, ...a: string[]) =>
  spawnSync("python3", [SCRIPT, "--repo", r, "--base", "main", "--installed", "/nonexistent", ...a], { encoding: "utf8" })
const problems = (r: string, ...a: string[]) => run(r, ...a).stdout.split("\n").filter((l) => l.startsWith("problem:"))

describe("release-check.py", () => {
  test("an unchanged repo passes and reports words, builds and branches", () => {
    const res = run(repo())
    assert.equal(res.status, 0, res.stdout)
    assert.match(res.stdout, /words per skill.*a 3/)
    assert.match(res.stdout, /released baseline 0\.3\.6/)
    assert.match(res.stdout, /branches merged into main/)
  })

  test("a file on disk missing from index.json, and a listed file missing, are problems", () => {
    const r = repo()
    w(r, "skills/a/FINDINGS.md", "x")
    assert.match(problems(r).join("\n"), /FINDINGS\.md is on disk, not in index\.json/)
    w(r, "skills/index.json", JSON.stringify({ skills: [{ name: "a", version: "1", files: ["SKILL.md", "FINDINGS.md", "gone.md"] }, { name: "setup-product-pipeline", version: "1", files: ["install-deps.sh", "mcp-atlassian.json"] }] }))
    assert.match(problems(r).join("\n"), /lists skills\/a\/gone\.md, not on disk/)
  })

  test("duplicated version pins that differ are a problem", () => {
    const r = repo()
    w(r, "skills/setup-product-pipeline/install-deps.sh", "mcp-atlassian==0.24.0")
    assert.match(problems(r).join("\n"), /pins: /)
  })

  test("a lower version, or a marketplace that disagrees with package.json, is a problem", () => {
    const r = repo()
    w(r, "package.json", JSON.stringify({ version: "0.3.7" }))
    const p = problems(r).join("\n")
    assert.match(p, /lower than 0\.3\.8/)
    assert.match(p, /marketplace\.json version 0\.3\.8 != package\.json 0\.3\.7/)
  })

  test("a changed skill needs its counter and the plugin version raised, and a test or eval", () => {
    const r = repo()
    w(r, "skills/a/SKILL.md", "one two three four")
    let p = problems(r).join("\n")
    assert.match(p, /bump: skill a changed since main but its index\.json counter is still 1/)
    assert.match(p, /bump: skills changed since main but the plugin version is still 0\.3\.8/)
    assert.match(p, /tested: skill a changed/)
    w(r, "skills/index.json", JSON.stringify({ skills: [{ name: "a", version: "2", files: ["SKILL.md"] }, { name: "setup-product-pipeline", version: "1", files: ["install-deps.sh", "mcp-atlassian.json"] }] }))
    w(r, "package.json", JSON.stringify({ version: "0.3.9" }))
    w(r, ".claude-plugin/marketplace.json", JSON.stringify({ version: "0.3.9", plugins: [{ name: "product-pipeline", version: "0.3.9" }] }))
    p = problems(r, "--eval-run", "a").join("\n")
    assert.equal(p, "")
  })

  test("a changed migration without a test file is a problem", () => {
    const r = repo()
    w(r, "migrations/0.4.0-x.sh", "#!/bin/sh\n")
    assert.match(problems(r).join("\n"), /migration: migrations\/0\.4\.0-x\.sh has no tests\/migration-0\.4\.0/)
    w(r, "tests/migration-0.4.0-x.test.ts", "")
    assert.doesNotMatch(problems(r).join("\n"), /migration:/)
  })
})
