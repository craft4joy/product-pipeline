import assert from "node:assert/strict"
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "skills", "setup-product-pipeline", "pull-repos.sh")

function workspace(reposTxt: string) {
  const root = mkdtempSync(join(tmpdir(), "pull-repos-"))
  const src = join(root, "src")
  mkdirSync(src)
  spawnSync("git", ["init", "-q", src])
  writeFileSync(join(src, "a.txt"), "a")
  spawnSync("git", ["-C", src, "add", "."])
  spawnSync("git", ["-C", src, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "x"])
  mkdirSync(join(root, "scripts"))
  copyFileSync(SCRIPT, join(root, "scripts", "pull-repos.sh"))
  writeFileSync(join(root, "repos.txt"), reposTxt.replaceAll("SRC", src))
  return root
}
const pull = (root: string, ...names: string[]) =>
  spawnSync("bash", [join(root, "scripts", "pull-repos.sh"), ...names], { encoding: "utf8" })

describe("pull-repos.sh", () => {
  test("clones the last repos.txt line even without a trailing newline", () => {
    const root = workspace("first SRC\nsecond SRC")
    const r = pull(root)
    assert.equal(r.status, 0, r.stderr)
    assert.ok(existsSync(join(root, "repos", "first", "a.txt")))
    assert.ok(existsSync(join(root, "repos", "second", "a.txt")))
  })

  test("an unknown name exits non-zero and says so", () => {
    const root = workspace("first SRC\n")
    const r = pull(root, "nope")
    assert.notEqual(r.status, 0)
    assert.match(r.stderr, /not in repos\.txt: nope/)
  })

  test("a known name still exits 0", () => {
    const root = workspace("first SRC\nsecond SRC\n")
    const r = pull(root, "second")
    assert.equal(r.status, 0, r.stderr)
    assert.ok(existsSync(join(root, "repos", "second", "a.txt")))
    assert.ok(!existsSync(join(root, "repos", "first")))
  })
})
