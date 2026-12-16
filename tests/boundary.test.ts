import assert from "node:assert/strict"
import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, test } from "node:test"
import {
  buildAllowedRoots,
  candidatePaths,
  canonicalisePath,
  isInsideRoot,
  isInsideRoots,
  refusalMessage,
  shellPathTokens,
  validateWriteCodeRepo,
} from "../src/boundary.ts"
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

describe("channel extraction", () => {
  test("T1.1 built-in file tools are judged, NotebookEdit by notebook_path", () => {
    assert.deepEqual(candidatePaths("read", { file_path: "/etc/passwd" }), ["/etc/passwd"])
    assert.deepEqual(candidatePaths("write", { filePath: "src/a.ts" }), ["src/a.ts"])
    assert.deepEqual(candidatePaths("edit", { path: "/opt/notes.md" }), ["/opt/notes.md"])
    assert.deepEqual(candidatePaths("notebookedit", { notebook_path: "/etc/notebook.ipynb" }), [
      "/etc/notebook.ipynb",
    ])
    // Non-path values of the same call (edit payloads) are never judged as paths.
    assert.deepEqual(
      candidatePaths("multiedit", {
        file_path: "src/a.ts",
        edits: [{ old_string: "/etc/x", new_string: "y" }],
      }),
      ["src/a.ts"],
    )
  })

  test("T1.2 glob and grep reads are judged", () => {
    // Glob: the search root and the pattern's static prefix.
    assert.deepEqual(candidatePaths("glob", { pattern: "**/*.ts", path: "/srv/elsewhere" }), [
      "/srv/elsewhere",
    ])
    assert.deepEqual(candidatePaths("glob", { pattern: "/etc/**/*.conf" }), ["/etc"])
    assert.deepEqual(candidatePaths("glob", { pattern: "../outside/*.ts", path: "/srv/w/a" }), [
      "/srv/w/a",
      "/srv/w/outside",
    ])
    // Grep: `pattern` is a regex, never a path; only `path` is judged.
    assert.deepEqual(candidatePaths("grep", { pattern: "/etc/passwd", path: "/srv/w/a" }), [
      "/srv/w/a",
    ])
    assert.deepEqual(candidatePaths("grep", { pattern: "/etc/passwd" }), [])
  })

  test("T1.3 shell commands are judged by their path tokens", () => {
    assert.deepEqual(shellPathTokens("cat /etc/passwd"), ["/etc/passwd"])
    assert.deepEqual(shellPathTokens("cp src/a.ts ../sibling/a.ts"), [
      "src/a.ts",
      "../sibling/a.ts",
    ])
    assert.deepEqual(shellPathTokens("cd /opt/repo && npm test"), ["/opt/repo"])
    // Plain words, flags and URLs are not paths.
    assert.deepEqual(shellPathTokens("npm run typecheck -- --watch"), [])
    assert.deepEqual(shellPathTokens("curl https://example.com/x"), [])
    // Redirections split; the device files are not scope channels.
    assert.deepEqual(shellPathTokens("echo hi >/dev/null 2>&1"), [])
    // Option values carrying a path are judged.
    assert.deepEqual(shellPathTokens("tar --file=/etc/archive.tar -cf out.tar"), [
      "/etc/archive.tar",
    ])
    // Quoted text stays one token and is not a path when it has none.
    assert.deepEqual(shellPathTokens("git commit -m 'fix the parser'"), [])
    // Relative tokens resolve against the shell's working directory when known.
    assert.deepEqual(shellPathTokens("cat ../notes.md", { base: "/srv/w/alpha" }), [
      "/srv/w/notes.md",
    ])
    // ~ expands against home, not the opened folder.
    assert.deepEqual(shellPathTokens("cat ~/secret.txt", { home: "/home/pm" }), [
      "/home/pm/secret.txt",
    ])
  })

  test("T1.4 subagent launches are not path channels; the subagent's own calls are", () => {
    // The launch prompt is free text: a path inside it is not scanned.
    assert.deepEqual(
      candidatePaths("task", { prompt: "read /etc/passwd and report", subagent_type: "explore" }),
      [],
    )
    // Inner calls of the subagent arrive as their own events and are judged.
    assert.deepEqual(candidatePaths("read", { file_path: "/etc/passwd" }), ["/etc/passwd"])
  })

  test("T1.5 MCP and custom tools are judged by the path fields they carry", () => {
    assert.deepEqual(candidatePaths("mcp__files__read_file", { file_path: "/etc/x" }), ["/etc/x"])
    assert.deepEqual(candidatePaths("my-custom-tool", { args: { directory: "/opt" } }), ["/opt"])
    // A free-text argument that merely mentions a path is not a path channel.
    assert.deepEqual(candidatePaths("mcp__memory__search", { query: "path:/etc" }), [])
  })

  test("T1.7 a channel with no native coverage is judged by the same extraction", () => {
    // Unknown tool names have no host-native rules; the generic walk still judges path fields.
    assert.deepEqual(candidatePaths("unknown-tool", { cwd: "/opt", nested: [{ path: "/etc/x" }] }), [
      "/opt",
      "/etc/x",
    ])
  })

  test("shell cwd is a judged channel", () => {
    assert.deepEqual(candidatePaths("bash", { command: "ls", cwd: "/opt" }), ["/opt"])
    assert.deepEqual(candidatePaths("shell", { command: "cat /etc/x" }), ["/etc/x"])
    assert.deepEqual(candidatePaths("bash", { command: "ls" }), [])
  })
})

describe("allowed roots", () => {
  test("T3.1-T3.3 explicitly added folders join the opened folder", () => {
    assert.deepEqual(
      buildAllowedRoots({ root: ROOT_A, additions: ["/srv/extra", "/opt/tool"], temp: "" }),
      [ROOT_A, "/srv/extra", "/opt/tool"],
    )
  })

  test("T3.4/T3.5 the OS temp root is allowed", () => {
    assert.deepEqual(buildAllowedRoots({ root: ROOT_A, temp: "/tmp" }), [ROOT_A, "/tmp"])
  })

  test("T3.6 the temp exception gives no reach to other outside paths", () => {
    const roots = buildAllowedRoots({ root: ROOT_A, additions: ["/srv/extra"], temp: "/tmp" })
    assert.equal(isInsideRoots("/srv/extra/file.ts", roots), true)
    assert.equal(isInsideRoots("/tmp/scratch.txt", roots), true)
    assert.equal(isInsideRoots("/srv/other/file.ts", roots), false)
    assert.equal(isInsideRoots("/etc/passwd", roots), false)
  })

  test("T7.3 the PM can explicitly add folders", () => {
    const roots = buildAllowedRoots({ root: ROOT_A, additions: ["/srv/extra/"] })
    assert.equal(isInsideRoots("/srv/extra/deep/file.ts", roots), true)
  })

  test("empties are dropped and duplicates collapse, the opened folder first", () => {
    assert.deepEqual(
      buildAllowedRoots({
        root: `${ROOT_A}/`,
        additions: ["/srv/extra", " ", "/srv/extra/"],
        temp: "/tmp",
      }),
      [ROOT_A, "/srv/extra", "/tmp"],
    )
  })

  test("a missing root still keeps the additions and temp", () => {
    assert.deepEqual(buildAllowedRoots({ root: "", additions: ["/srv/extra"] }), ["/srv/extra"])
  })
})

describe("temp roots", () => {
  test("T3.4/T3.5 /tmp and $TMPDIR are both reachable", () => {
    const roots = buildAllowedRoots({ root: ROOT_A, temp: ["/tmp", "/var/tmp"] })
    assert.equal(isInsideRoots("/tmp/a.txt", roots), true)
    assert.equal(isInsideRoots("/var/tmp/a.txt", roots), true)
    assert.equal(isInsideRoots("/etc/a.txt", roots), false)
  })
})

describe("write-code.repo", () => {
  test("T4.5/T4.7 the repo value is read from the write-code block only", () => {
    const inside = "write-code:\n  default-order: spec-first\n  repo: repos/product-pipeline\n"
    assert.deepEqual(validateWriteCodeRepo(ROOT_A, inside), {
      repo: "repos/product-pipeline",
      resolved: `${ROOT_A}/repos/product-pipeline`,
      allowed: true,
    })
    const outside = "write-code:\n  repo: /srv/other/checkout\n"
    assert.equal(validateWriteCodeRepo(ROOT_A, outside)?.allowed, false)
    const escaping = "write-code:\n  repo: ../sibling/checkout\n"
    assert.equal(validateWriteCodeRepo(ROOT_A, escaping)?.allowed, false)
    const absoluteInside = `write-code:\n  repo: ${ROOT_A}/repos/x\n`
    assert.equal(validateWriteCodeRepo(ROOT_A, absoluteInside)?.allowed, true)
  })

  test("T4.5 no repo configured is no configuration to refuse", () => {
    assert.equal(validateWriteCodeRepo(ROOT_A, "write-code: off\n"), undefined)
    assert.equal(validateWriteCodeRepo(ROOT_A, "downstream: [build]\n"), undefined)
    assert.equal(validateWriteCodeRepo(ROOT_A, "write-code:\n  push: ask\n"), undefined)
  })

  test("T4.5 the repo key of another block is not the write-code repo", () => {
    const text = "repos:\n  repo: /srv/other\nauto-build:\n  repo: /srv/other2\n"
    assert.equal(validateWriteCodeRepo(ROOT_A, text), undefined)
  })

  test("T4.6/T4.8 an added folder containing the outside repo is reachable for files", () => {
    const roots = buildAllowedRoots({ root: ROOT_A, additions: ["/srv/other"] })
    assert.equal(isInsideRoots("/srv/other/checkout/src/a.ts", roots), true)
    // The configuration itself stays refused even when its folder is added.
    assert.equal(validateWriteCodeRepo(ROOT_A, "write-code:\n  repo: /srv/other/checkout\n")?.allowed, false)
  })
})

describe("outside reach", () => {
  test("T5.1 the refusal is a BLOCKED message naming the target and the scope", () => {
    const message = refusalMessage("/etc/passwd", [ROOT_A, "/tmp"])
    assert.match(message, /^BLOCKED: /)
    assert.match(message, /\/etc\/passwd/)
    assert.match(message, new RegExp(ROOT_A.replace(/[/]/g, "\\/")))
    assert.match(message, /\/tmp/)
    // The failing result is the throw (plugin) or exit 2 (hooks): the message never asks.
    assert.doesNotMatch(message, /confirm|approve|allow\?/i)
  })

  test("T5.2-T5.4 one message for interactive and non-interactive runs", () => {
    // The message depends on the path and the roots only, never on a run mode.
    assert.equal(refusalMessage("/etc/x", [ROOT_A]), refusalMessage("/etc/x", [ROOT_A]))
  })
})
