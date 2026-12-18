import assert from "node:assert/strict"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { test } from "node:test"

const dir = join(import.meta.dirname, "..", "skills", "pipeline-rules", "scripts")

test("compare_copies.py: the copies that stay agree, and its own tests pass", () => {
  const r = spawnSync("python3", ["-I", "-c", "import sys; sys.path.insert(0, sys.argv[1]); import unittest; unittest.main(module='test_compare_copies', argv=['x'])", dir], { encoding: "utf8" })
  assert.equal(r.status, 0, r.stderr)
})
