import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "lint-frontmatter.py")
const ROOT = join(import.meta.dirname, "..")
const run = (repo: string) => spawnSync("python3", [SCRIPT, "--repo", repo], { encoding: "utf8" })
function repo(files: Record<string, string>) {
  const r = mkdtempSync(join(tmpdir(), "fm-lint-"))
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(r, rel)), { recursive: true })
    writeFileSync(join(r, rel), text)
  }
  return r
}

describe("lint-frontmatter.py", () => {
  test("the shipped skills pass", () => {
    const res = run(ROOT)
    assert.equal(res.status, 0, res.stdout)
  })
  test("a good skill passes", () => {
    assert.equal(run(repo({ "skills/a/SKILL.md": "---\nname: a\ndescription: Does a.\n---\nbody" })).status, 0)
  })
  test("a missing block, a wrong name and an empty description are reported", () => {
    const res = run(repo({
      "skills/a/SKILL.md": "body only",
      "skills/b/SKILL.md": "---\nname: c\ndescription: x\n---\n",
      "skills/d/SKILL.md": "---\nname: d\ndescription:\n---\n",
    }))
    assert.equal(res.status, 1)
    assert.match(res.stdout, /a\/SKILL.md: no frontmatter/)
    assert.match(res.stdout, /b\/SKILL.md: name `c`/)
    assert.match(res.stdout, /d\/SKILL.md: description missing/)
  })
})
