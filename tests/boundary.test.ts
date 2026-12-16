import assert from "node:assert/strict"
import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, test } from "node:test"
import { canonicalisePath, isInsideRoot, isInsideRoots } from "../src/boundary.ts"

// Root A is the opened folder in most cases; root B is another run's opened folder.
const ROOT_A = "/srv/workspaces/alpha"
const ROOT_B = "/srv/workspaces/beta"

describe("workspace boundary", () => {
  test("T2.1 a path under the opened folder is allowed", () => {
    assert.equal(isInsideRoot("/srv/workspaces/alpha/src/index.ts", ROOT_A), true)
  })

  test("T2.2 a path in the parent folder is refused", () => {
    assert.equal(isInsideRoot("/srv/workspaces/notes.md", ROOT_A), false)
  })

  test("T2.3 a path in a sibling folder is refused", () => {
    assert.equal(isInsideRoot("/srv/workspaces/beta/src/index.ts", ROOT_A), false)
  })

  test("T2.4 a path in any other folder is refused", () => {
    assert.equal(isInsideRoot("/opt/elsewhere/file.ts", ROOT_A), false)
  })

  test("T2.5 each run uses its own opened folder as the root", () => {
    // The same path is allowed under root A and refused under root B.
    assert.equal(isInsideRoot("/srv/workspaces/alpha/src/index.ts", ROOT_A), true)
    assert.equal(isInsideRoot("/srv/workspaces/alpha/src/index.ts", ROOT_B), false)
    assert.equal(isInsideRoot("/srv/workspaces/beta/src/index.ts", ROOT_B), true)
  })

  // T2.6–T2.8: reading, writing and modifying are the same path judgement —
  // the boundary sees a path, not an operation, so one outside path per
  // operation shape exercises all three refusals.
  test("T2.6 reading outside the scope is refused", () => {
    assert.equal(isInsideRoot("/srv/workspaces/beta/secret.txt", ROOT_A), false)
  })

  test("T2.7 writing outside the scope is refused", () => {
    assert.equal(isInsideRoot("/opt/elsewhere/new-file.ts", ROOT_A), false)
  })

  test("T2.8 modifying outside the scope is refused", () => {
    assert.equal(isInsideRoot("/srv/workspaces/notes.md", ROOT_A), false)
  })

  test("the opened folder itself is inside its own root", () => {
    assert.equal(isInsideRoot(ROOT_A, ROOT_A), true)
    assert.equal(isInsideRoot(`${ROOT_A}/`, `${ROOT_A}/`), true)
  })

  test("a shared string prefix is not inside: segments, not characters", () => {
    assert.equal(isInsideRoot("/srv/workspaces/alpha-evil/file.ts", ROOT_A), false)
  })

  test("./ and ../ segments resolve before the judgement", () => {
    assert.equal(
      canonicalisePath("/srv/workspaces/alpha/src/../README.md"),
      "/srv/workspaces/alpha/README.md",
    )
    assert.equal(isInsideRoot("/srv/workspaces/alpha/src/../README.md", ROOT_A), true)
    assert.equal(isInsideRoot("/srv/workspaces/alpha/../beta/file.ts", ROOT_A), false)
    assert.equal(isInsideRoot("/srv/workspaces/alpha/../../etc/passwd", ROOT_A), false)
  })

  test("backslashes normalise before the judgement", () => {
    assert.equal(
      canonicalisePath("\\srv\\workspaces\\alpha\\src\\file.ts"),
      "/srv/workspaces/alpha/src/file.ts",
    )
    assert.equal(isInsideRoot("\\srv\\workspaces\\alpha\\src\\file.ts", ROOT_A), true)
    assert.equal(isInsideRoot("\\srv\\workspaces\\beta\\file.ts", ROOT_A), false)
  })

  test("a relative path resolves against the opened folder", () => {
    assert.equal(isInsideRoot("src/file.ts", ROOT_A), true)
    assert.equal(isInsideRoot("../beta/file.ts", ROOT_A), false)
  })

  test("a symlinked path leaving the root is refused", () => {
    const base = mkdtempSync(join(tmpdir(), "boundary-"))
    const root = join(base, "project")
    const outside = join(base, "outside")
    mkdirSync(root)
    mkdirSync(outside)
    writeFileSync(join(outside, "secret.txt"), "x")
    symlinkSync(outside, join(root, "link"))
    // Existing file reached through a symlink that leaves the root.
    assert.equal(isInsideRoot(join(root, "link", "secret.txt"), root), false)
    // Not-yet-existing file under the same symlinked directory.
    assert.equal(isInsideRoot(join(root, "link", "new.txt"), root), false)
  })

  test("allowed roots are a union: inside any one root is allowed", () => {
    assert.equal(isInsideRoots("/srv/workspaces/alpha/a.ts", [ROOT_A, ROOT_B]), true)
    assert.equal(isInsideRoots("/srv/workspaces/beta/b.ts", [ROOT_A, ROOT_B]), true)
    assert.equal(isInsideRoots("/opt/elsewhere/c.ts", [ROOT_A, ROOT_B]), false)
    assert.equal(isInsideRoots("/srv/workspaces/alpha/a.ts", []), false)
  })
})
