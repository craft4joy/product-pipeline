import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, describe, test } from "node:test"
import { runHook } from "./lib/hooks.ts"

// The temp folder is always allowed, so the sample folders must lie somewhere else.
let base: string
let home: string
let workspace: string
let outside: string

before(() => {
  base = realpathSync(mkdtempSync(join(import.meta.dirname, "..", ".boundary-")))
  home = join(base, "home")
  workspace = join(base, "work", "my.space")
  outside = join(base, "outside")
  for (const dir of [join(home, ".claude", "plugins", "p"), join(workspace, "repos"), join(workspace, ".claude"), outside]) mkdirSync(dir, { recursive: true })
})
after(() => rmSync(base, { recursive: true, force: true }))

const call = (tool_name: string, tool_input: Record<string, string>, session_id = "s1") =>
  runHook("folder-boundary.mjs", { hook_event_name: "PreToolUse", session_id, cwd: workspace, tool_name, tool_input }, { HOME: home, CLAUDE_PROJECT_DIR: workspace })
const denied = (tool: string, input: Record<string, string>, session?: string) => call(tool, input, session).decision === "deny"

describe("folder boundary", () => {
  test("refuses reading, writing, editing and searching outside", () => {
    assert.ok(denied("Read", { file_path: join(outside, "a.md") }))
    assert.ok(denied("Write", { file_path: join(outside, "a.md"), content: "x" }))
    assert.ok(denied("Edit", { file_path: join(outside, "a.md"), old_string: "x", new_string: "y" }))
    assert.ok(denied("NotebookEdit", { notebook_path: join(outside, "a.ipynb") }))
    assert.ok(denied("Grep", { pattern: "x", path: outside }))
    assert.ok(denied("Glob", { pattern: "*.md", path: outside }))
    assert.ok(denied("Glob", { pattern: `${outside}/**/*.md` }))
    assert.ok(denied("Glob", { pattern: "../../outside/*.md" }))
  })

  test("allows the workspace, with its repos, and the temp folder", () => {
    assert.ok(!denied("Read", { file_path: join(workspace, "repos", "x", "a.md") }))
    assert.ok(!denied("Write", { file_path: join(workspace, "new", "folder", "a.md"), content: "x" }))
    assert.ok(!denied("Grep", { pattern: outside }))
    assert.ok(!denied("Glob", { pattern: "**/*.md" }))
    assert.ok(!denied("Write", { file_path: join(tmpdir(), "a.md"), content: "x" }))
  })

  test("a folder whose name only starts like the workspace is outside", () => {
    assert.ok(denied("Read", { file_path: `${workspace}-other/a.md` }))
  })

  test("judges where a path really leads", () => {
    symlinkSync(outside, join(workspace, "link"))

    assert.ok(denied("Read", { file_path: join(workspace, "link", "a.md") }))
    assert.ok(denied("Read", { file_path: `${workspace}/../../outside/a.md` }))
    assert.ok(!denied("Read", { file_path: `${workspace}/repos/../a.md` }))
  })

  test("Claude Code's settings files, plan files and the notes for this workspace may be changed", () => {
    const notes = join(home, ".claude", "projects", workspace.replace(/[^A-Za-z0-9]/g, "-"), "memory", "a.md")

    for (const file_path of [join(home, ".claude", "settings.json"), join(home, ".claude", "plans", "a.md"), notes])
      assert.ok(!denied("Write", { file_path, content: "x" }), file_path)
  })

  test("the notes for another workspace may not be read", () => {
    assert.ok(denied("Read", { file_path: join(home, ".claude", "projects", "-other", "memory", "a.md") }))
  })

  test("the files of plugins and skills may be read, not changed", () => {
    const file_path = join(home, ".claude", "plugins", "p", "a.md")

    assert.ok(!denied("Read", { file_path }))
    assert.ok(denied("Write", { file_path, content: "x" }))
  })

  test("a folder in the PM's own or local settings is allowed, one in the shared settings is not", () => {
    const [own, local, shared] = ["own", "local", "shared"].map((name) => join(base, name))
    const settings = (dir: string) => JSON.stringify({ permissions: { additionalDirectories: [dir] } })
    writeFileSync(join(home, ".claude", "settings.json"), settings(own))
    writeFileSync(join(workspace, ".claude", "settings.local.json"), settings(local))
    writeFileSync(join(workspace, ".claude", "settings.json"), settings(shared))

    assert.ok(!denied("Read", { file_path: join(own, "a.md") }))
    assert.ok(!denied("Read", { file_path: join(local, "a.md") }))
    assert.ok(denied("Read", { file_path: join(shared, "a.md") }))
  })

  test("the folder of a repo outside is open in every form pipeline.yaml may give it, and the folder next to it is not", () => {
    const folder = join(home, "global one")
    const own = join(base, "work", "other")
    mkdirSync(folder)
    mkdirSync(own)
    const script = join(import.meta.dirname, "..", "skills", "setup", "scripts", "workspace-files.mjs")
    const refused = (tool_name: string, file_path: string) =>
      runHook("folder-boundary.mjs", { hook_event_name: "PreToolUse", session_id: "s1", cwd: own, tool_name, tool_input: { file_path } }, { HOME: home, CLAUDE_PROJECT_DIR: own }).decision === "deny"

    for (const form of ["../../home/global one", "~/global one", folder]) {
      rmSync(join(own, ".claude"), { recursive: true, force: true })
      writeFileSync(join(own, "pipeline.yaml"), `repos:\n  - name: global\n    folder: ${form}\n`)
      const { status, stderr } = spawnSync(process.execPath, [script, "write", own, "--protections", "files"], { encoding: "utf8", env: { HOME: home, USERPROFILE: home } })
      assert.deepEqual([status, stderr], [0, ""])

      for (const tool of ["Read", "Edit"]) {
        assert.ok(!refused(tool, join(folder, "docs", "a.md")), `${tool} ${form}`)
        assert.ok(refused(tool, join(home, "next", "a.md")), `${tool} ${form}`)
        assert.ok(refused(tool, join(home, "global one more", "a.md")), `${tool} ${form}`)
      }
    }
  })

  test("a folder added with /add-dir is allowed for that session only", () => {
    const directory = join(base, "added")
    const session = `s-${process.pid}`
    const added = runHook("folder-boundary.mjs", { hook_event_name: "DirectoryAdded", session_id: session, cwd: workspace, directory, source: "slash_command" }, { HOME: home, CLAUDE_PROJECT_DIR: workspace })

    assert.deepEqual(added, {})
    assert.ok(!denied("Read", { file_path: join(directory, "a.md") }, session))
    assert.ok(denied("Read", { file_path: join(directory, "a.md") }, "another"))
  })

  test("a refusal names the rule and the path, and says how to add the folder", () => {
    const path = join(outside, "a.md")

    assert.equal(
      call("Read", { file_path: path }).reason,
      `Folder boundary: ${path} lies outside the workspace. The PM can add its folder for this session with /add-dir, or permanently under permissions.additionalDirectories in .claude/settings.local.json.`,
    )
  })

  test("a shell command is never judged by its text", () => {
    assert.ok(!denied("Bash", { command: `cat ${outside}/a.md` }))
  })

  test("settings the hook cannot read let the action through and name the reason", () => {
    writeFileSync(join(workspace, ".claude", "settings.local.json"), "{ broken")
    const { decision, message } = call("Read", { file_path: join(outside, "a.md") })

    assert.equal(decision, undefined)
    assert.match(message ?? "", /^Folder boundary: could not check this action/)
  })

  test("the home folder of the machine itself is outside", () => {
    writeFileSync(join(workspace, ".claude", "settings.local.json"), "{}")
    assert.ok(denied("Read", { file_path: join(homedir(), "some-file.txt") }))
  })
})
