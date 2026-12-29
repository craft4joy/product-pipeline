import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, test } from "node:test"
import { parts, savedParts, savedProtections } from "../skills/setup/scripts/parts.mjs"

const SCRIPT = join(import.meta.dirname, "..", "skills", "setup", "scripts", "workspace-files.mjs")
// Never the home folder of the person who runs the tests
const HOME = join(mkdtempSync(join(tmpdir(), "pp-homes-")), "me")
mkdirSync(HOME)
process.env.HOME = HOME
process.env.USERPROFILE = HOME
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
const ALL = ["--protections", "files,git-history,secrets"]
const writeAll = (root: string, ...more: string[]) => run("write", root, ...ALL, ...more)
const read = (root: string, path: string) => readFileSync(join(root, path), "utf8")
const json = (root: string, path: string) => JSON.parse(read(root, path))
const everything = (root: string) => readdirSync(root, { recursive: true }).map(String).sort()

describe("workspace files of setup", () => {
  test("check writes nothing and lists what is new", () => {
    const root = workspaceWith()

    const { out } = run("check", root, ...ALL)

    assert.deepEqual(everything(root), [])
    assert.match(out, /^new: \.claude\/hooks\/git-guardrails\.mjs$/m)
    assert.match(out, /^new: docs\/agents\/domain\.md$/m)
  })

  test("write creates the hooks, the domain rules, the settings and .gitignore, and no feature folder or docs tree", () => {
    const root = workspaceWith()

    assert.equal(writeAll(root).status, 0)

    assert.deepEqual(readdirSync(join(root, ".claude", "hooks")).sort(), HOOKS)
    assert.match(read(root, "docs/agents/domain.md"), /# Domain rules/)
    assert.equal(read(root, ".gitignore"), "repos/\n.claude/settings.local.json\n")
    assert.deepEqual(readdirSync(root).sort(), [".claude", ".gitignore", "docs"])
    assert.deepEqual(readdirSync(join(root, "docs")), ["agents"])
  })

  test("the settings hold the reading block and exactly three hooks, and no sandbox", () => {
    const root = workspaceWith()
    writeAll(root)
    const settings = json(root, ".claude/settings.json")

    assert.equal(settings.permissions.blockReadsOutsideWorkingDirectories, true)
    assert.equal(settings.permissions.blockWritesOutsideWorkingDirectories, undefined)
    assert.equal(settings.permissions.allow, undefined)
    assert.equal(settings.sandbox, undefined)
    assert.deepEqual(
      settings.hooks.PreToolUse.map((entry: { hooks: { command: string }[] }) => entry.hooks[0].command.match(/[\w-]+\.mjs/)?.[0]),
      ["folder-boundary.mjs", "git-guardrails.mjs", "secrets-guard.mjs"],
    )
    assert.match(settings.hooks.DirectoryAdded[0].hooks[0].command, /folder-boundary\.mjs/)
    assert.deepEqual(json(root, ".claude/settings.local.json"), { permissions: { additionalDirectories: [tmpdir()] } })
  })

  test("a hook works from where setup put it", () => {
    const root = workspaceWith()
    writeAll(root)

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

    writeAll(root)

    const settings = json(root, ".claude/settings.json")
    assert.equal(settings.model, "opus")
    assert.deepEqual(settings.hooks.PreToolUse[0].hooks, [own])
    assert.equal(settings.hooks.PreToolUse.length, 4)
    assert.equal(settings.sandbox.enabled, false)
    assert.deepEqual(json(root, ".claude/settings.local.json").permissions, { allow: ["Bash(ls)"], additionalDirectories: ["../x", tmpdir()] })
    assert.equal(read(root, ".gitignore"), "node_modules/\nrepos/\n.claude/settings.local.json\n")
  })

  test("the settings hold every backstop rule, next to the PM's own deny rules", () => {
    const own = ["WebSearch", "Bash(git push -f *)"]
    const added = ["Bash(git push --force *)", "Bash(git reset --hard *)", "Read(./.env)", "Read(./.env.local)", "Edit(./.env)", "Edit(./.env.local)"]
    const fresh = workspaceWith()
    const withOwn = workspaceWith({ ".claude/settings.json": JSON.stringify({ permissions: { deny: own } }) })

    for (const root of [fresh, withOwn, withOwn]) writeAll(root)

    assert.deepEqual(json(fresh, ".claude/settings.json").permissions.deny, [added[0], own[1], ...added.slice(1)])
    assert.deepEqual(json(withOwn, ".claude/settings.json").permissions.deny, [...own, ...added])
  })

  test("a second run changes nothing", () => {
    const root = workspaceWith()
    writeAll(root)
    const before = everything(root).filter((path) => statSync(join(root, path)).isFile()).map((path) => read(root, path))

    writeAll(root)

    assert.deepEqual(everything(root).filter((path) => statSync(join(root, path)).isFile()).map((path) => read(root, path)), before)
  })

  test("an older file of setup that the PM did not change is replaced", () => {
    const root = workspaceWith()
    writeAll(root)
    const current = read(root, ".claude/hooks/secrets-guard.mjs")
    put(root, ".claude/hooks/secrets-guard.mjs", "// older\n")
    const older = run("mark", join(root, ".claude/hooks/secrets-guard.mjs"))
    assert.equal(older.status, 0)

    assert.match(run("check", root, ...ALL).out, /^update: \.claude\/hooks\/secrets-guard\.mjs$/m)
    writeAll(root)

    assert.equal(read(root, ".claude/hooks/secrets-guard.mjs"), current)
  })

  test("a file the PM changed, or that setup did not write, is reported and kept until the PM chooses", () => {
    const root = workspaceWith({ "docs/agents/domain.md": "# Mine\n" })
    writeAll(root)
    const hook = `${read(root, ".claude/hooks/git-guardrails.mjs")}// my line\n`
    put(root, ".claude/hooks/git-guardrails.mjs", hook)

    const { out } = writeAll(root)

    assert.match(out, /^changed by the PM: \.claude\/hooks\/git-guardrails\.mjs$/m)
    assert.match(out, /^not from setup: docs\/agents\/domain\.md$/m)
    assert.equal(read(root, ".claude/hooks/git-guardrails.mjs"), hook)
    assert.equal(read(root, "docs/agents/domain.md"), "# Mine\n")

    writeAll(root, "--replace", "docs/agents/domain.md")

    assert.match(read(root, "docs/agents/domain.md"), /# Domain rules/)
    assert.equal(read(root, ".claude/hooks/git-guardrails.mjs"), hook)
  })

  test("settings that are not valid JSON stop the run before anything is written", () => {
    const root = workspaceWith({ ".claude/settings.json": "{ broken" })

    const { err, status } = writeAll(root)

    assert.equal(status, 1)
    assert.match(err, /^\.claude\/settings\.json is not valid JSON/)
    assert.deepEqual(everything(root), [".claude", ".claude/settings.json"])
  })

  test("only the chosen protection is written, with its hook and its rules", () => {
    const root = workspaceWith()

    assert.equal(run("write", root, "--protections", "git-history").status, 0)

    assert.deepEqual(readdirSync(join(root, ".claude", "hooks")).sort(), ["git-guardrails.mjs", "hook-tools.mjs"])
    const settings = json(root, ".claude/settings.json")
    assert.deepEqual(Object.keys(settings.permissions), ["deny"])
    assert.equal(settings.permissions.deny.length, 3)
    for (const rule of settings.permissions.deny) assert.match(rule, /^Bash\(git /)
    assert.deepEqual(Object.keys(settings.hooks), ["PreToolUse"])
    assert.equal(settings.hooks.PreToolUse.length, 1)
    assert.ok(!existsSync(join(root, ".claude/settings.local.json")))
  })

  test("with no protection only what the steps need is written", () => {
    const root = workspaceWith()

    assert.equal(run("write", root, "--protections", "none").status, 0)

    assert.deepEqual(readdirSync(root).sort(), [".gitignore", "docs"])
  })

  test("without a choice, or with an unknown protection, nothing is written", () => {
    const root = workspaceWith()

    const none = run("write", root)
    assert.equal(none.status, 1)
    assert.match(none.err, /--protections/)
    const wrong = run("write", root, "--protections", "files,passwords")
    assert.equal(wrong.status, 1)
    assert.match(wrong.err, /passwords/)
    assert.deepEqual(everything(root), [])
  })
})

describe("a repo outside the workspace", () => {
  const LOCAL = ".claude/settings.local.json"
  /** A workspace that lists the repo `global` in the folder "global one" next to it. */
  function withRepoOutside(files: Record<string, string> = {}) {
    const root = join(mkdtempSync(join(tmpdir(), "pp-outside-")), "workspace")
    put(root, "pipeline.yaml", "repos:\n  - name: app\n    role: code-writing\n  - name: global\n    role: code-writing\n    folder: ../global one\n")
    for (const [path, content] of Object.entries(files)) put(root, path, content)
    const folder = join(dirname(root), "global one")
    mkdirSync(folder)
    return { root, folder }
  }
  const folders = (root: string) => json(root, LOCAL).permissions?.additionalDirectories

  test("its folder is opened also when every protection is declined, and nothing of a protection is written", () => {
    const { root, folder } = withRepoOutside()

    const { out } = run("check", root, "--protections", "none")
    assert.ok(out.includes(`folder outside: ${folder}\n`), out)
    assert.ok(out.includes(`new: ${LOCAL}\n`), out)
    assert.ok(!existsSync(join(root, LOCAL)))
    assert.equal(run("write", root, "--protections", "none").status, 0)

    assert.deepEqual(json(root, LOCAL), { permissions: { additionalDirectories: [folder] } })
    assert.ok(!existsSync(join(root, ".claude/settings.json")))
  })

  test("it stands once next to the temp folder and the PM's folders, in whatever form the PM wrote it", () => {
    const { root, folder } = withRepoOutside()
    writeAll(root)
    assert.deepEqual(folders(root), [tmpdir(), folder])
    const before = read(root, LOCAL)
    writeAll(root)
    assert.equal(read(root, LOCAL), before)

    const own = withRepoOutside({ [LOCAL]: JSON.stringify({ permissions: { additionalDirectories: ["../global one", "../mine"] } }) })
    run("write", own.root, "--protections", "none")
    assert.deepEqual(folders(own.root), ["../global one", "../mine"])
  })

  test("a repo that comes later is opened on the next write, with the choices as saved", () => {
    const { root, folder } = withRepoOutside()
    const yaml = read(root, "pipeline.yaml")
    put(root, "pipeline.yaml", "repos: []\n")
    writeAll(root)
    run("checksums", root, ...ALL)
    put(root, "pipeline.yaml", read(root, "pipeline.yaml").replace("repos: []\n", yaml))

    assert.match(run("write", root).out, /^changed: \.claude\/settings\.local\.json$/m)

    assert.deepEqual(folders(root), [tmpdir(), folder])
  })

  test("a folder that is or holds the workspace or the home folder is refused, and nothing is written", () => {
    const { root } = withRepoOutside()
    const links = mkdtempSync(join(tmpdir(), "pp-links-"))
    symlinkSync(dirname(root), join(links, "parent"))
    symlinkSync(dirname(HOME), join(links, "homes"))
    const before = everything(root)

    for (const folder of ["/", '"~"', "~/", "~/..", "..", "../", "../..", ".", dirname(root), `${dirname(HOME)}/`, join(links, "parent"), join(links, "homes")]) {
      put(root, "pipeline.yaml", `repos:\n  - name: global\n    folder: ${folder}\n`)
      for (const command of ["check", "write"]) {
        const { out, err, status } = run(command, root, "--protections", "none")

        assert.deepEqual([out, status], ["", 1], `${command} ${folder}`)
        assert.ok(err.includes('"global"') && err.includes(folder.replaceAll('"', "")), err)
      }
      assert.deepEqual(everything(root), before, folder)
    }
  })

  test("a folder below the home folder or in the workspace, and a bare ~, are fine", () => {
    const { root } = withRepoOutside()

    for (const folder of ["~/code/global", "vendor/global", "~"]) {
      put(root, "pipeline.yaml", `repos:\n  - name: global\n    folder: ${folder}\n`)
      assert.equal(run("write", root, "--protections", "none").status, 0, folder)
    }
    assert.deepEqual(folders(root), [join(HOME, "code", "global")])
  })

  test("close takes exactly this entry out and leaves the folder", () => {
    const { root, folder } = withRepoOutside({ [LOCAL]: JSON.stringify({ permissions: { allow: ["Bash(ls)"], additionalDirectories: ["../mine", "../global one more"] } }) })
    run("write", root, "--protections", "none")

    const { out, status } = run("close", root, folder)

    assert.deepEqual([out, status], [`closed: ${folder}\n`, 0])
    assert.deepEqual(json(root, LOCAL).permissions, { allow: ["Bash(ls)"], additionalDirectories: ["../mine", "../global one more"] })
    assert.ok(existsSync(folder))
    const before = read(root, LOCAL)
    assert.equal(run("close", root, folder).out, `not open: ${folder}\n`)
    assert.equal(read(root, LOCAL), before)
  })

  test("close takes the folder as pipeline.yaml names it, and leaves no empty list", () => {
    const { root, folder } = withRepoOutside()
    run("write", root, "--protections", "none")

    assert.equal(run("close", root, "../global one").out, `closed: ${folder}\n`)

    assert.deepEqual(json(root, LOCAL), {})
  })

  test("close without a folder changes nothing and says how it is used", () => {
    const { root } = withRepoOutside()
    run("write", root, "--protections", "none")
    const before = read(root, LOCAL)

    const { err, status } = run("close", root)

    assert.equal(status, 1)
    assert.match(err, /^Usage: /)
    assert.equal(read(root, LOCAL), before)
  })
})

describe("a later run of setup", () => {
  /** A workspace in which setup ran once. */
  function setUp(names: string, files: Record<string, string> = {}): string {
    const root = workspaceWith({ "pipeline.yaml": "repos: []\n", ...files })
    run("write", root, "--protections", names)
    run("checksums", root, "--protections", names)
    return root
  }

  test("the choices are saved, and hold when none are named", () => {
    const root = setUp("files,secrets")

    const yaml = read(root, "pipeline.yaml")
    assert.match(yaml, /^protections:\n  files: taken\n  git-history: declined\n  secrets: taken\n/m)
    assert.deepEqual(savedProtections(yaml), { files: "taken", "git-history": "declined", secrets: "taken" })
    const before = everything(root)
    assert.equal(run("write", root).status, 0)
    assert.equal(run("checksums", root).status, 0)
    assert.deepEqual(everything(root), before)
    assert.equal(read(root, "pipeline.yaml"), yaml)
  })

  test("a protection that is turned off leaves nothing; the rest and the PM's own stay", () => {
    const own = { matcher: "Bash", hooks: [{ type: "command", command: "./mine.sh" }] }
    const root = setUp("files,git-history,secrets", {
      ".claude/settings.json": JSON.stringify({ permissions: { deny: ["WebSearch"] }, hooks: { PreToolUse: [own] } }),
    })

    assert.match(run("check", root, "--protections", "files,git-history").out, /^removed: \.claude\/hooks\/secrets-guard\.mjs$/m)
    run("write", root, "--protections", "files,git-history")

    assert.ok(!existsSync(join(root, ".claude/hooks/secrets-guard.mjs")))
    const text = read(root, ".claude/settings.json")
    assert.doesNotMatch(text, /secrets-guard|\.env/)
    assert.match(text, /folder-boundary[\s\S]*git-guardrails/)
    const settings = JSON.parse(text)
    assert.deepEqual(settings.hooks.PreToolUse[0], own)
    assert.equal(settings.permissions.deny.length, 4)
    assert.equal(settings.permissions.blockReadsOutsideWorkingDirectories, true)
  })

  test("turning off the last protection removes the shared file and empty groups", () => {
    const root = setUp("secrets")

    run("write", root, "--protections", "none")

    assert.deepEqual(readdirSync(join(root, ".claude", "hooks")), [])
    assert.deepEqual(json(root, ".claude/settings.json"), {})
  })

  test("a hook the PM changed is reported when it is turned off, and removed only when the PM chooses", () => {
    const root = setUp("secrets")
    const path = ".claude/hooks/secrets-guard.mjs"
    put(root, path, `${read(root, path)}// mine\n`)

    assert.match(run("write", root, "--protections", "none").out, /^changed by the PM: \.claude\/hooks\/secrets-guard\.mjs$/m)
    assert.ok(existsSync(join(root, path)))
    assert.ok(existsSync(join(root, ".claude/hooks/hook-tools.mjs")))
    assert.doesNotMatch(read(root, ".claude/settings.json"), /secrets-guard/)

    run("write", root, "--protections", "none", "--replace", path)
    assert.ok(!existsSync(join(root, path)))
  })

  test("a protection that is turned on is written next to the others", () => {
    const root = setUp("files")

    run("write", root, "--protections", "files,secrets")

    assert.ok(existsSync(join(root, ".claude/hooks/secrets-guard.mjs")))
    const settings = json(root, ".claude/settings.json")
    assert.equal(settings.permissions.deny.length, 4)
    assert.equal(settings.hooks.PreToolUse.length, 2)
  })

  test("what the PM removed is reported and comes back only when the PM chooses", () => {
    const root = setUp("files,git-history")
    const files = ["docs/agents/domain.md", ".claude/hooks/git-guardrails.mjs"]
    for (const file of files) rmSync(join(root, file))
    const settings = json(root, ".claude/settings.json")
    settings.permissions.deny.pop()
    put(root, ".claude/settings.json", JSON.stringify(settings))

    const { out } = run("write", root)

    for (const file of files) {
      assert.ok(out.includes(`removed by the PM: ${file}\n`), file)
      assert.ok(!existsSync(join(root, file)), file)
    }
    assert.match(out, /^changed by the PM: settings:git-history$/m)
    assert.equal(json(root, ".claude/settings.json").permissions.deny.length, 2)

    run("write", root, "--replace", ...files, "settings:git-history")

    for (const file of files) assert.ok(existsSync(join(root, file)), file)
    assert.equal(json(root, ".claude/settings.json").permissions.deny.length, 3)
  })

  test("a changed entry of a hook is reported, and is the plugin's again only when the PM chooses", () => {
    const root = setUp("git-history")
    const wanted = json(root, ".claude/settings.json")
    const settings = structuredClone(wanted)
    settings.hooks.PreToolUse[0].matcher = "Bash"
    put(root, ".claude/settings.json", JSON.stringify(settings))

    assert.match(run("write", root).out, /^changed by the PM: settings:git-history$/m)
    assert.deepEqual(json(root, ".claude/settings.json"), settings)

    run("write", root, "--replace", "settings:git-history")
    assert.deepEqual(json(root, ".claude/settings.json"), wanted)
  })

  test("in a workspace without checksums an installed protection keeps what the PM took out of it", () => {
    const root = workspaceWith({ "pipeline.yaml": "repos: []\n" })
    writeAll(root)
    const settings = json(root, ".claude/settings.json")
    settings.permissions.deny.shift()
    put(root, ".claude/settings.json", JSON.stringify(settings))

    assert.match(run("write", root).out, /^changed by the PM: settings:git-history$/m)

    assert.equal(json(root, ".claude/settings.json").permissions.deny.length, 6)
  })

  test("the sandbox of an earlier setup is named without checksums, and goes only when the PM chooses", () => {
    const sandbox = (value: object) => workspaceWith({ "pipeline.yaml": "repos: []\n", ".claude/settings.json": JSON.stringify({ sandbox: value }) })
    const root = sandbox({ enabled: true })

    assert.match(run("write", root, "--protections", "none").out, /^from an earlier setup: sandbox$/m)
    assert.deepEqual(json(root, ".claude/settings.json").sandbox, { enabled: true })
    run("write", root, "--protections", "none", "--replace", "sandbox")
    assert.equal(json(root, ".claude/settings.json").sandbox, undefined)

    const mine = sandbox({ enabled: true, excludedCommands: ["git"] })
    assert.doesNotMatch(run("write", mine, "--protections", "none", "--replace", "sandbox").out, /sandbox/)
    assert.equal(json(mine, ".claude/settings.json").sandbox.enabled, true)
  })
})

describe("checksums of setup in pipeline.yaml", () => {
  const YAML = "# mine\nlinks: []\nplugin-version: 0.6.0 # old\nowner: me\nrepos: # by hand\n  - role: code-writing\n    name: app\n"
  // Without the auto mode entries: their checksum is saved once the PM has them
  const current = Object.fromEntries(Object.entries(parts()).filter(([key]) => key !== "auto-mode").map(([key, part]) => [key, part.checksum]))
  const choices = "protections:\n  files: taken\n  git-history: taken\n  secrets: taken\n"
  const section = ["setup:", ...Object.entries(current).map(([key, value]) => `  ${key}: ${value}`), ""].join("\n")

  test("checksums writes the section, removes plugin-version and keeps entries, comments and order", () => {
    const root = workspaceWith({ "pipeline.yaml": YAML })

    const { out, status } = run("checksums", root, ...ALL)

    assert.equal(status, 0)
    assert.equal(out, "saved: pipeline.yaml, the checksums of what setup writes\n")
    assert.equal(read(root, "pipeline.yaml"), YAML.replace("plugin-version: 0.6.0 # old\n", "") + choices + section)
    assert.deepEqual(everything(root), ["pipeline.yaml"])
  })

  test("a pipeline.yaml with Windows line ends is read and stays in its line ends", () => {
    const old = `${YAML}setup:\n  block: aaa111\n  auto-mode: bbb222\n`.replaceAll("\n", "\r\n")
    const root = workspaceWith({ "pipeline.yaml": old })

    run("checksums", root, ...ALL)

    const text = read(root, "pipeline.yaml")
    assert.doesNotMatch(text, /[^\r]\n/)
    assert.deepEqual(savedParts(text), { ...current, "auto-mode": "bbb222" })
  })

  test("the checksum of the auto mode entries stays when it is there, and is not added", () => {
    const root = workspaceWith({ "pipeline.yaml": `${YAML}setup:\n  auto-mode: bbb222\n` })
    run("checksums", root, ...ALL)
    assert.deepEqual(savedParts(read(root, "pipeline.yaml")), { ...current, "auto-mode": "bbb222" })

    const without = workspaceWith({ "pipeline.yaml": YAML })
    run("checksums", without, ...ALL)
    assert.ok(!("auto-mode" in savedParts(read(without, "pipeline.yaml"))))
  })

  test("a one-line setup entry becomes a section, and a second run changes nothing", () => {
    const root = workspaceWith({ "pipeline.yaml": `setup: {block: aaa111}\n${YAML}` })

    run("checksums", root, ...ALL)
    const once = read(root, "pipeline.yaml")
    run("checksums", root, ...ALL)

    assert.equal(once, section + YAML.replace("plugin-version: 0.6.0 # old\n", "") + choices)
    assert.equal(read(root, "pipeline.yaml"), once)
  })

  test("without pipeline.yaml nothing is written and the reason is named", () => {
    const root = workspaceWith()

    const { err, status } = run("checksums", root, ...ALL)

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
