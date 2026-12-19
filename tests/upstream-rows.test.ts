import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "upstream-rows.py")
const w = (root: string, rel: string, text: string) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true })
  writeFileSync(join(root, rel), text)
}
const git = (root: string, ...a: string[]) =>
  spawnSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@t", ...a], { encoding: "utf8" })

const row = (skill: string, kind: string, changes: string) =>
  `| core/${skill} | skills/productivity/${skill} | ${kind} | ${changes} |`

function fixture(rows: string[], local: Record<string, string>) {
  const up = mkdtempSync(join(tmpdir(), "up-"))
  git(up, "init", "-q", "-b", "main")
  for (const n of ["one", "two"]) {
    w(up, `skills/productivity/${n}/SKILL.md`, "a\nb\nc\n")
    w(up, `skills/productivity/${n}/agents/openai.yaml`, "interface: {}\n")
  }
  git(up, "add", "."); git(up, "commit", "-qm", "up")
  const sha = git(up, "rev-parse", "HEAD").stdout.trim()
  const repo = mkdtempSync(join(tmpdir(), "loc-"))
  w(repo, "UPSTREAM.md", `Synced commit: ${sha}\n\n| Skill | Upstream path | Kind | Changes |\n|---|---|---|---|\n${rows.join("\n")}\n\n## Own skills, no upstream counterpart\n\n\`mine\`\n`)
  for (const n of ["one", "two"]) {
    w(repo, `skills/${n}/SKILL.md`, local[n] ?? "a\nb\nc\n")
    w(repo, `skills/${n}/agents/openai.yaml`, "interface: {}\n")
  }
  w(repo, "skills/mine/SKILL.md", "x")
  return { up, repo }
}
const problems = (f: { up: string; repo: string }) => {
  const r = spawnSync("python3", [SCRIPT, "--upstream", f.up, "--repo", f.repo], { encoding: "utf8" })
  return { status: r.status, lines: r.stdout.split("\n").filter((l) => l.startsWith("problem:")).join("\n") }
}

describe("upstream-rows.py", () => {
  test("rows that agree with the diff pass", () => {
    const f = fixture([row("one", "verbatim", ""), row("two", "adapted", "line b changed")], { two: "a\nB\nc\n" })
    const r = problems(f)
    assert.equal(r.status, 0, r.lines)
  })

  test("a verbatim row whose folder differs, and an adapted row whose folder equals upstream, are problems", () => {
    const f = fixture([row("one", "verbatim", ""), row("two", "adapted", "x")], { one: "a\nB\nc\n" })
    const r = problems(f)
    assert.equal(r.status, 1)
    assert.match(r.lines, /verbatim: one differs from upstream/)
    assert.match(r.lines, /verbatim: two is adapted but equals upstream/)
  })

  test("an adapted row that does not name a differing extra file is a problem; a large diff must be rewritten", () => {
    const f = fixture([row("one", "adapted", "x"), row("two", "adapted", "x")], { one: "a\nb\nc\n", two: Array.from({ length: 80 }, (_, i) => `n${i}`).join("\n") })
    w(f.up, "skills/productivity/one/EXTRA.md", "e")
    git(f.up, "add", "."); git(f.up, "commit", "-qm", "x")
    const sha = git(f.up, "rev-parse", "HEAD").stdout.trim()
    w(f.repo, "UPSTREAM.md", `Synced commit: ${sha}\n\n${[row("one", "adapted", "x"), row("two", "adapted", "x")].join("\n")}\n`)
    w(f.repo, "skills/one/EXTRA.md", "changed")
    const r = problems(f)
    assert.match(r.lines, /row does not name `EXTRA\.md`/)
    assert.match(r.lines, /two differs in \d+ lines.*`rewritten`/)
  })

  test("a skill with no row, or without agents/openai.yaml, is a problem", () => {
    const f = fixture([row("one", "verbatim", "")], {})
    const r = problems(f)
    assert.match(r.lines, /skills\/two has no row/)
    rmSync(join(f.repo, "skills/one/agents/openai.yaml"))
    assert.match(problems(f).lines, /skills\/one\/agents\/openai\.yaml is missing/)
  })
})
