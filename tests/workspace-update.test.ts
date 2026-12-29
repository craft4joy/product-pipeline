import assert from "node:assert/strict"
import { spawn, spawnSync } from "node:child_process"
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, test } from "node:test"
import { checksum, parts, PROTECTIONS, savedParts, savedProtections } from "../skills/setup/scripts/parts.mjs"
import { EARLIER_WORDINGS } from "../skills/setup/scripts/update.mjs"

const ROOT = join(import.meta.dirname, "..")
const HOOK = join("hooks", "workspace-update.mjs")
const FILES = join(ROOT, "skills", "setup", "scripts", "workspace-files.mjs")
const TEMPLATE = join("skills", "setup", "templates", "agent-skills-block.md")
const HOME = mkdtempSync(join(tmpdir(), "pp-home-"))
const ENV = { PATH: "", HOME, USERPROFILE: HOME }
const SILENT = { status: 0, stdout: "", stderr: "" }
const EARLIER = "Product Pipeline: run /setup once; this workspace was set up with an earlier version."
const SETTINGS = ".claude/settings.json"
const DOMAIN = "docs/agents/domain.md"
const SECRETS = ".claude/hooks/secrets-guard.mjs"

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8")
const json = (root: string, path: string) => JSON.parse(read(root, path))
function put(root: string, path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), text)
}
const files = (...args: string[]) => assert.equal(spawnSync(process.execPath, [FILES, ...args]).status, 0)

/** A workspace in a folder whose name holds spaces. */
function workspace(yaml?: string): string {
  const root = mkdtempSync(join(tmpdir(), "pp work space-"))
  if (yaml !== undefined) put(root, "pipeline.yaml", yaml)
  return root
}
const template = () => readFileSync(join(ROOT, TEMPLATE), "utf8").replace("<folder of the docs home>", "repos/app").replace("<code-writing repo>: `<command that runs the tests>`", "app: `make test`")
/** A workspace as setup leaves it. */
function setUp(protections = "files,git-history,secrets", yaml = "repos: []\n", block = template()): string {
  const root = workspace(yaml)
  files("write", root, "--protections", protections)
  put(root, "new-block.md", block)
  files("block", root, join(root, "new-block.md"))
  rmSync(join(root, "new-block.md"))
  files("checksums", root, "--protections", protections)
  return root
}
/** A workspace as the version before the protections left it, with its sandbox. */
function setUpBefore(sandbox: object = { enabled: true }): string {
  const root = setUp()
  put(root, SETTINGS, JSON.stringify({ ...json(root, SETTINGS), sandbox }, null, 2))
  put(root, "pipeline.yaml", `repos: []\nsetup:\n  settings: 88e0c3061e76\n  domain-rules: 96288270ffd2\n  auto-mode: ${parts()["auto-mode"].checksum}\n`)
  return root
}
/** An older version of a file, as setup would have written it. */
function older(root: string, path: string, text = "// older\n"): void {
  put(root, path, text)
  files("mark", join(root, path))
}

function run(args: string[], { input = "", env = {}, plugin = ROOT, cwd = HOME } = {}) {
  const options = { input, env: { ...ENV, ...env }, cwd, encoding: "utf8" as const, timeout: 30_000 }
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(plugin, HOOK), ...args], options)
  return { status, stdout, stderr }
}
/** A session start as Claude Code runs the hook; returns the line for the PM, "" when there is none. */
function start(root: string, plugin = ROOT): string {
  const input = JSON.stringify({ hook_event_name: "SessionStart", source: "startup", cwd: root })
  const { status, stdout, stderr } = run([], { input, env: { CLAUDE_PROJECT_DIR: root }, plugin })
  assert.deepEqual([status, stderr], [0, ""])
  return stdout && JSON.parse(stdout).systemMessage
}
const updated = (words: string) => `Product Pipeline: workspace updated: ${words}.`

/** A later version of the plugin, in a folder whose name holds spaces. */
function pluginWith(path: string, from: string, to: string): string {
  const plugin = mkdtempSync(join(tmpdir(), "pp new plugin-"))
  for (const folder of ["hooks", "skills/setup", "references"]) cpSync(join(ROOT, folder), join(plugin, folder), { recursive: true })
  const text = read(plugin, path)
  assert.ok(text.includes(from), from)
  put(plugin, path, text.replace(from, to))
  return plugin
}
const PARTS = "skills/setup/scripts/parts.mjs"
const [first] = PROTECTIONS["git-history"].settings.deny
const next = first.replace("--force", "--mirror")
/** A later version of the plugin in which one rule of the git history changed. */
function pluginWithNewSettings(): string {
  const earlier = JSON.stringify([PROTECTIONS["git-history"].settings])
  const plugin = pluginWith(PARTS, JSON.stringify(first), JSON.stringify(next))
  const text = read(plugin, PARTS)
  const at = text.indexOf("earlier: []", text.indexOf('"git-history": {'))
  put(plugin, PARTS, `${text.slice(0, at)}earlier: ${earlier}${text.slice(at + "earlier: []".length)}`)
  return plugin
}

function snapshot(folder: string): string[] {
  const names = readdirSync(folder, { recursive: true }) as string[]
  return names.sort().map((name) => {
    const stat = statSync(join(folder, name))
    return `${name} ${stat.mtimeMs} ${stat.isFile() ? readFileSync(join(folder, name), "utf8") : ""}`
  })
}

describe("the update of the workspace: what it changes", () => {
  test("new domain rules replace an unchanged copy, one line names them, and the next session is silent", () => {
    const root = setUp()
    const current = read(root, DOMAIN)
    older(root, DOMAIN)

    assert.equal(start(root), updated("the domain rules"))
    assert.equal(read(root, DOMAIN), current)
    assert.equal(start(root), "")
  })

  test("several parts stand in one line", () => {
    const root = setUp()
    older(root, DOMAIN)
    older(root, SECRETS)

    assert.equal(start(root), updated("the secrets guard and the domain rules"))
  })

  test("a change of the file all hooks share names every guard in use", () => {
    const root = setUp("files,secrets")
    older(root, ".claude/hooks/hook-tools.mjs")

    assert.equal(start(root), updated("the folder boundary and the secrets guard"))
    assert.match(read(root, ".claude/hooks/hook-tools.mjs"), /export function hook/)
  })

  test("nothing changed: no line and no changed file", () => {
    for (const root of [setUp(), setUp("none"), setUp("git-history")]) {
      const before = snapshot(root)

      assert.equal(start(root), "")
      assert.deepEqual(snapshot(root), before)
    }
  })

  test("changed rules of a protection replace the earlier ones, next to the PM's own", () => {
    const plugin = pluginWithNewSettings()
    const root = setUp()
    put(root, SETTINGS, JSON.stringify({ ...json(root, SETTINGS), model: "opus" }))
    const changed = setUp()
    const settings = json(changed, SETTINGS)
    settings.permissions.deny.splice(1, 1)
    put(changed, SETTINGS, JSON.stringify(settings))

    assert.equal(start(root, plugin), updated("the settings for the git history"))
    const { model, permissions } = json(root, SETTINGS)
    assert.equal(model, "opus")
    assert.ok(permissions.deny.includes(next) && !permissions.deny.includes(first))
    assert.equal(permissions.deny.length, 7)
    assert.equal(start(root, plugin), "")

    assert.equal(start(changed, plugin), "")
    assert.deepEqual(json(changed, SETTINGS), settings)
  })
})

describe("the update of the workspace: what the PM changed", () => {
  test("a guard the PM changed is not named when the file all hooks share is updated", () => {
    const root = setUp()
    older(root, ".claude/hooks/hook-tools.mjs")
    put(root, SECRETS, `${read(root, SECRETS)}// mine\n`)

    assert.equal(start(root), updated("the folder boundary and the git guardrails"))
    assert.match(read(root, SECRETS), /mine/)
  })

  test("a changed entry of a hook keeps the settings of its protection as they are", () => {
    const plugin = pluginWithNewSettings()
    const root = setUp()
    const settings = json(root, SETTINGS)
    const entry = settings.hooks.PreToolUse.find((one: { hooks: { command: string }[] }) => one.hooks[0].command.includes("git-guardrails"))
    entry.matcher = "Bash|Read"
    entry.hooks[0].timeout = 30
    put(root, SETTINGS, JSON.stringify(settings))

    assert.equal(start(root, plugin), "")
    assert.deepEqual(json(root, SETTINGS), settings)
  })

  test("a changed, replaced or removed file stays as it is, without a line", () => {
    const root = setUp()
    older(root, SECRETS)
    put(root, SECRETS, `${read(root, SECRETS)}// mine\n`)
    put(root, ".claude/hooks/git-guardrails.mjs", "// kept in place of the plugin's\n")
    rmSync(join(root, DOMAIN))
    const before = snapshot(root)

    assert.equal(start(root), "")
    assert.deepEqual(snapshot(root), before)
  })

  test("no hook is updated against a shared file the PM changed", () => {
    const root = setUp()
    put(root, ".claude/hooks/hook-tools.mjs", `${read(root, ".claude/hooks/hook-tools.mjs")}// mine\n`)
    older(root, SECRETS)

    assert.equal(start(root), "")
    assert.match(read(root, SECRETS), /older/)
  })

  test("a declined protection is neither installed nor named", () => {
    const root = setUp("files")
    older(root, SECRETS) // left behind by the PM

    assert.equal(start(root), "")
    assert.match(read(root, SECRETS), /older/)
    assert.ok(!existsSync(join(root, ".claude/hooks/git-guardrails.mjs")))
  })
})

describe("the update of the workspace: the block", () => {
  const [OLD, NOW] = ["- Ask first: every merge request; reading an external source", template().match(/^- Ask first: .*$/m)![0]]

  test("the plugin's earlier wording is replaced; what the PM added or corrected stays", () => {
    const mine = template().replace(NOW, `${OLD}; every new library`).replace("make test", "make check") + "- Always: my own rule\n"
    const root = setUp(undefined, undefined, mine)

    assert.equal(start(root), updated("the instructions for the AI"))
    const text = read(root, "CLAUDE.md")
    assert.ok(text.includes(`${NOW}; every new library\n`))
    assert.ok(text.includes("make check") && text.includes("- Always: my own rule\n"))
    assert.equal(start(root), "")
  })

  test("the wordings from before the constitution and the repos outside are replaced", () => {
    const wordings = [
      ["Product glossary, docs tree and rules:", "Product constitution with its glossary, and docs tree:"],
      ["- Never: change a repo in `repos/` whose role is read-only or external-source", "- Never: change a repo whose role is read-only or external-source"],
    ]
    const mine = `${template().trimEnd()}; touch my notes\n`
    const before = wordings.reduce((text, [old, now]) => {
      assert.ok(text.includes(now), now)
      return text.replace(now, old)
    }, mine)
    const root = setUp(undefined, undefined, before)

    assert.equal(start(root), updated("the instructions for the AI"))
    assert.ok(read(root, "CLAUDE.md").endsWith(mine.replace("## Agent skills\n\n", "")))
    assert.equal(start(root), "")
  })

  test("the text around the block and the mark of an unchanged block stay right", () => {
    const root = setUp(undefined, undefined, template().replace(NOW, OLD))
    put(root, "CLAUDE.md", `# Mine\n\n${OLD}\n\n${read(root, "CLAUDE.md")}\n## After\n\nText.\n`)

    start(root)

    const text = read(root, "CLAUDE.md")
    assert.ok(text.startsWith(`# Mine\n\n${OLD}\n\n## Agent skills\n`))
    assert.ok(text.endsWith("\n\n## After\n\nText.\n"))
    put(root, "same.md", template())
    const { stdout } = spawnSync(process.execPath, [FILES, "block", root, join(root, "same.md")], { encoding: "utf8" })
    assert.match(stdout, /^unchanged: CLAUDE\.md/)
  })

  test("wording the PM changed stays, and nothing new is added for it", () => {
    const root = setUp(undefined, undefined, template().replace(NOW, "- Ask first: nothing at all"))
    const before = read(root, "CLAUDE.md")

    assert.equal(start(root), "")
    assert.equal(read(root, "CLAUDE.md"), before)
  })

  test("an earlier wording never stands in the wording of now", () => {
    const now = template()
    for (const [before, after] of EARLIER_WORDINGS) {
      assert.ok(now.includes(after), after)
      for (const [, any] of EARLIER_WORDINGS) assert.ok(!any.includes(before), before)
    }
  })

  test("a change of the template keeps its earlier wording", () => {
    const text = readFileSync(join(ROOT, TEMPLATE), "utf8").replaceAll("\r\n", "\n")
    assert.equal(checksum(text), "209d447af32c", "the block's template changed: add each wording it had to EARLIER_WORDINGS in update.mjs, then renew this checksum")
  })
})

describe("the update of the workspace: a workspace of the version before", () => {
  test("the sandbox of setup goes, the choices are saved, and the line names both", () => {
    const root = setUpBefore()

    assert.equal(start(root), updated("the sandbox (now off) and the format of `pipeline.yaml`"))
    assert.equal(json(root, SETTINGS).sandbox, undefined)
    const yaml = read(root, "pipeline.yaml")
    assert.deepEqual(savedProtections(yaml), { files: "taken", "git-history": "taken", secrets: "taken" })
    assert.equal(savedParts(yaml)["domain-rules"], undefined)
  })

  test("a sandbox the PM changed, or turned on later, stays", () => {
    const own = { enabled: true, excludedCommands: ["git"] }
    const changed = setUpBefore(own)
    start(changed)
    assert.deepEqual(json(changed, SETTINGS).sandbox, own)

    const later = setUpBefore()
    start(later)
    put(later, SETTINGS, JSON.stringify({ ...json(later, SETTINGS), sandbox: { enabled: true } }))
    assert.equal(start(later), "")
    assert.deepEqual(json(later, SETTINGS).sandbox, { enabled: true })
  })

  test("a hook the PM removed counts as declined", () => {
    const root = setUpBefore()
    rmSync(join(root, SECRETS))

    start(root)

    assert.equal(savedProtections(read(root, "pipeline.yaml"))?.secrets, "declined")
    assert.ok(!existsSync(join(root, SECRETS)))
    assert.equal(start(root), "")
  })

  test("Windows line ends, a byte order mark and the PM's entries in pipeline.yaml stay", () => {
    const root = setUpBefore()
    put(root, "pipeline.yaml", `\uFEFF# mine\r\nowner: me\r\nplugin-version: 0.6.0\r\nrepos: []\r\nsetup:\r\n  block: 0dea42106fae\r\n`)

    start(root)

    const yaml = read(root, "pipeline.yaml")
    assert.ok(yaml.startsWith("\uFEFF# mine\r\nowner: me\r\nrepos: []\r\nsetup:\r\n"))
    assert.doesNotMatch(yaml, /[^\r]\n|plugin-version/)
    assert.equal(start(root), "")
  })
})

describe("the update of the workspace: what waits for the PM", () => {
  const NEW = "Product Pipeline: run /setup: a new protection waits for your decision (secrets)."

  test("a protection without a decision is not installed and named at every start until the PM decided", () => {
    const root = setUp("files,git-history")
    put(root, "pipeline.yaml", read(root, "pipeline.yaml").replace("  secrets: declined\n", ""))

    assert.equal(start(root), NEW)
    assert.equal(start(root), NEW)
    assert.ok(!existsSync(join(root, SECRETS)))

    files("checksums", root, "--protections", "files,git-history")
    assert.equal(start(root), "")
  })

  test("changed auto mode entries are named only after a yes, and stay named", () => {
    const line = "Product Pipeline: run /setup: the auto mode entries have changed."
    const plugin = pluginWith(PARTS, "env files (.env,", "env files, new (.env,")
    const yes = setUp()
    put(yes, "pipeline.yaml", `${read(yes, "pipeline.yaml")}  auto-mode: 000000000000\n`)

    assert.equal(start(setUp(), plugin), "")
    assert.equal(start(yes, plugin), line)
    assert.equal(start(yes, plugin), line)
  })

  test("an update and what waits stand in one line", () => {
    const root = setUp("files,git-history")
    put(root, "pipeline.yaml", read(root, "pipeline.yaml").replace("  secrets: declined\n", ""))
    older(root, DOMAIN)

    assert.equal(start(root), `${updated("the domain rules")} Run /setup: a new protection waits for your decision (secrets).`)
  })

  test("--check writes nothing and names only what waits", () => {
    const due = setUp("files,git-history")
    put(due, "pipeline.yaml", read(due, "pipeline.yaml").replace("  secrets: declined\n", ""))
    older(due, DOMAIN)
    const onlyUpdate = setUpBefore()
    older(onlyUpdate, DOMAIN)
    const before = [snapshot(due), snapshot(onlyUpdate)]

    assert.deepEqual(run(["--check", due]), { ...SILENT, stdout: `${NEW}\n` })
    assert.deepEqual(run(["--check", "."], { cwd: due }), { ...SILENT, stdout: `${NEW}\n` })
    assert.deepEqual(run(["--check", onlyUpdate]), SILENT)
    assert.deepEqual(run(["--check", workspace("repos: []\n")]), { ...SILENT, stdout: `${EARLIER}\n` })
    assert.deepEqual([snapshot(due), snapshot(onlyUpdate)], before)
  })
})

describe("the update of the workspace: at the start of /setup", () => {
  test("--update does the same as a session start and prints the line as text", () => {
    const root = setUpBefore()

    assert.deepEqual(run(["--update", root]), { ...SILENT, stdout: `${updated("the sandbox (now off) and the format of `pipeline.yaml`")}\n` })
    assert.equal(json(root, SETTINGS).sandbox, undefined)
    assert.deepEqual(run(["--update", "."], { cwd: root }), SILENT)
  })

  test("new settings of the plugin arrive when /setup runs before a new session", () => {
    const plugin = pluginWithNewSettings()
    const root = setUp()

    run(["--update", root], { plugin })
    const script = join(plugin, "skills/setup/scripts/workspace-files.mjs")
    const { stdout } = spawnSync(process.execPath, [script, "check", root], { encoding: "utf8" })

    assert.doesNotMatch(stdout, /changed by the PM/)
    assert.ok(json(root, SETTINGS).permissions.deny.includes(next))
  })

  test("setup runs it before it reads the workspace", () => {
    const text = read(ROOT, "skills/setup/SKILL.md")
    const at = text.indexOf("`node <plugin>/hooks/workspace-update.mjs --update .`")

    assert.ok(at > text.indexOf("check-node.mjs`") && at < text.indexOf("Look at the current workspace"))
  })
})

describe("the update of the workspace: when it can't", () => {
  test("a workspace without checksums stays as it is and gets the line each time", () => {
    for (const yaml of ["plugin-version: 0.6.0\nrepos:\n  - name: app\n", "\uFEFFrepos: []\r\n", "repos: []\nsetup:\n  image: abc\n", "repos:\r\nsetup: { block: 0123456789ab }\r\n"]) {
      const root = workspace(yaml)
      older(root, DOMAIN)
      const before = snapshot(root)

      assert.equal(start(root), EARLIER, yaml)
      assert.equal(start(root), EARLIER, yaml)
      assert.deepEqual(snapshot(root), before)
    }
  })

  test("a pipeline.yaml of another tool, or none: no line and no changed file", () => {
    const others = ["stages:\n  - build\njobs:\n  build:\n    repos: none\n", "setup:\n  - npm ci\nsteps: []\n", "setup:\n  image: abc\n", "# repos: none\nmyrepos: []\n", "", undefined]
    for (const yaml of others) {
      const root = workspace(yaml)
      older(root, DOMAIN)
      const before = snapshot(root)

      assert.equal(start(root), "", yaml)
      assert.deepEqual(run(["--check", root]), SILENT, yaml)
      assert.deepEqual(snapshot(root), before)
    }
  })

  test("settings that are not valid JSON are named and stay; the other parts are updated", () => {
    const root = setUp()
    put(root, SETTINGS, "{ broken")
    older(root, DOMAIN)
    older(root, SECRETS)

    assert.match(start(root), /^Product Pipeline: workspace updated: the secrets guard and the domain rules\. Not updated: the settings \(\.claude\/settings\.json is not valid JSON/)
    assert.doesNotMatch(start(root), /Nothing was written/)
    assert.equal(read(root, SETTINGS), "{ broken")

    const before = setUpBefore()
    const yaml = read(before, "pipeline.yaml")
    put(before, SETTINGS, "{ broken")
    assert.match(start(before), /not updated: the settings/)
    assert.equal(read(before, "pipeline.yaml"), yaml) // tried again at the next start
  })

  test("a part that can't be written is named with the cause; the others are updated", { skip: process.platform === "win32" || process.getuid?.() === 0 }, () => {
    const root = setUp()
    older(root, DOMAIN)
    older(root, SECRETS)
    chmodSync(join(root, DOMAIN), 0o444)

    assert.match(start(root), /^Product Pipeline: workspace updated: the secrets guard\. Not updated: the domain rules \(EACCES/)
    assert.match(read(root, DOMAIN), /older/)
  })

  test("a plugin that cannot be loaded, or broken input: no output, exit 0, nothing on stderr", () => {
    const root = setUp()
    older(root, DOMAIN)
    const broken = pluginWith(PARTS, "const PLUGIN", "not javascript { const PLUGIN")
    assert.equal(start(root, broken), "")
    for (const input of ["", "not json", "null", "{}"]) assert.deepEqual(run([], { input }), SILENT, input)
    assert.deepEqual(run(["--check"]), SILENT)
  })

  test("an input that is never closed does not hold the session up", async () => {
    const child = spawn(process.execPath, [join(ROOT, HOOK)], { env: ENV, cwd: HOME, stdio: ["pipe", "pipe", "pipe"] })
    let output = ""
    child.stdout.on("data", (data) => (output += data))
    child.stderr.on("data", (data) => (output += data))
    const killer = setTimeout(() => child.kill(), 15_000)

    const status = await new Promise((resolve) => child.on("close", resolve))
    clearTimeout(killer)

    assert.deepEqual([status, output], [0, ""])
  })
})

describe("the update of the workspace: how it starts", () => {
  test("at the start of a new and a resumed session only", () => {
    const { hooks } = json(ROOT, "hooks/hooks.json")

    assert.deepEqual(Object.keys(hooks), ["SessionStart"])
    assert.equal(hooks.SessionStart.length, 1)
    assert.equal(hooks.SessionStart[0].matcher, "startup|resume")
    assert.equal(hooks.SessionStart[0].hooks[0].command, 'node "${CLAUDE_PLUGIN_ROOT}"/hooks/workspace-update.mjs')
    assert.equal(hooks.SessionStart[0].hooks[0].timeout, 20)
  })

  test("without CLAUDE_PROJECT_DIR the folder of the call is the workspace; with it, it is not", () => {
    const due = workspace("repos: []\n")

    assert.equal(JSON.parse(run([], { input: JSON.stringify({ cwd: due }) }).stdout).systemMessage, EARLIER)
    assert.deepEqual(run([], { input: JSON.stringify({ cwd: due }), env: { CLAUDE_PROJECT_DIR: setUp() } }), SILENT)
  })

  test("it writes nothing outside the workspace and commits nothing", () => {
    const git = (root: string, ...args: string[]) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { cwd: root, encoding: "utf8" }).stdout
    const root = setUp()
    older(root, DOMAIN)
    for (const args of [["init", "-q"], ["add", "."], ["commit", "-qm", "one"]]) git(root, ...args)

    start(root)

    assert.equal(git(root, "status", "--porcelain").trim(), `M ${DOMAIN}`)
    assert.equal(git(root, "rev-list", "--count", "HEAD").trim(), "1")
    assert.deepEqual(readdirSync(HOME), [])
  })

  test("ask-product-pipeline uses the same check and names /setup next to the feature's step", () => {
    const text = read(ROOT, "skills/ask-product-pipeline/SKILL.md")

    assert.ok(text.includes("`node <plugin>/hooks/workspace-update.mjs --check .`"))
    assert.match(text, /When it prints a line, name `\/setup` in addition to the next step/)
    assert.doesNotMatch(text, /new plugin version/)
  })
})

describe("the update of the workspace: the move to the constitution", () => {
  const MOVE = "Product Pipeline: run /setup: your rules and glossary move into the constitution."
  const MERGE = "Product Pipeline: merge constitution-migration in app, then your rules and glossary are in the constitution."
  const git = (dir: string, ...args: string[]) => {
    const { status, stdout, stderr } = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { cwd: dir, encoding: "utf8" })
    assert.equal(status, 0, stderr)
    return stdout.trim()
  }
  /** The line of a session start, with git at hand. */
  function line(root: string, env: Record<string, string> = { PATH: process.env.PATH! }): string {
    const { status, stdout, stderr } = run([], { input: JSON.stringify({ cwd: root }), env: { CLAUDE_PROJECT_DIR: root, ...env } })
    assert.deepEqual([status, stderr], [0, ""])
    return stdout && JSON.parse(stdout).systemMessage
  }
  function withRepo(files: Record<string, string>): { root: string; repo: string } {
    const root = setUp("none", "repos:\n  - name: app\n    role: code-writing\n    docs-home: true\n")
    const repo = join(root, "repos", "app")
    for (const [file, text] of Object.entries({ "code.js": "1\n", ...files })) put(repo, file, text)
    git(repo, "init", "-q", "-b", "main")
    git(repo, "add", ".")
    git(repo, "commit", "-qm", "one")
    return { root, repo }
  }
  function move(repo: string): void {
    git(repo, "switch", "-qc", "constitution-migration")
    git(repo, "rm", "-qr", "docs")
    put(repo, "docs/constitution/GLOSSARY.md", "# Glossary\n")
    git(repo, "add", ".")
    git(repo, "commit", "-qm", "moved")
    git(repo, "switch", "-q", "main")
  }

  test("a glossary or a rule in the docs home: /setup is due, also without git", () => {
    for (const file of ["docs/GLOSSARY.md", "docs/rules/one.md"]) {
      const { root } = withRepo({ [file]: "# One\n" })
      assert.equal(line(root), MOVE, file)
      assert.equal(line(root, {}), MOVE, file)
      assert.deepEqual(run(["--check", root], { env: { PATH: process.env.PATH! } }), { ...SILENT, stdout: `${MOVE}\n` })
    }
  })

  test("the old structure in an open feature, or a move that was cut off: /setup is due, whatever the branch says", () => {
    for (const file of ["features/open/F-2/terms.md", "features/open/F-2/rules/one.md", "features/open/F-2/knowledge-record.json", "docs/agents/constitution-migration.json"]) {
      const { root, repo } = withRepo({ "docs/GLOSSARY.md": "# One\n" })
      move(repo)
      assert.equal(line(root), MERGE)
      put(root, file, "{}\n")
      assert.equal(line(root), MOVE, file)
    }
  })

  test("the branch waits for its merge, here or only at the remote; after the merge there is no line", () => {
    const { root, repo } = withRepo({ "docs/GLOSSARY.md": "# One\n", "docs/rules/one.md": "# One\n" })
    move(repo)
    assert.equal(line(root), MERGE)
    git(repo, "merge", "-q", "--no-ff", "-m", "merged", "constitution-migration")
    assert.equal(line(root), "")

    const other = withRepo({ "docs/GLOSSARY.md": "# One\n" })
    git(root, "clone", "-q", "--bare", other.repo, join(other.root, "remote.git"))
    git(other.repo, "remote", "add", "origin", join(other.root, "remote.git"))
    move(other.repo)
    git(other.repo, "push", "-q", "origin", "constitution-migration")
    git(other.repo, "fetch", "-q")
    git(other.repo, "branch", "-qD", "constitution-migration")
    assert.equal(line(other.root), MERGE)
    // merged by the PM at the remote: the session start fetches it, and the folder need not follow
    git(other.repo, "push", "-q", "origin", "origin/constitution-migration:refs/heads/main")
    git(other.repo, "switch", "-qc", "mine")
    assert.equal(line(other.root), "")
  })

  test("nothing to move: no line", () => {
    assert.equal(line(withRepo({}).root), "")
    const { root, repo } = withRepo({ "docs/constitution/GLOSSARY.md": "# Glossary\n" })
    put(root, "features/closed/F-1/terms.md", "# Terms\n")
    put(root, "features/open/F-2/constitution/product/GLOSSARY.md", "# Glossary\n")
    put(root, "features/open/F-2/rules/.DS_Store", "")
    assert.equal(line(root), "")
    git(repo, "branch", "constitution-migration")
    assert.equal(line(root), "")
    assert.equal(start(setUp("none", "repos:\n  - name: app\n    docs-home: true\n")), "")
  })
})

describe("the decision about the test run in GitHub", () => {
  const repos = (...names: string[]) => `repos:\n${names.map((name) => `  - name: ${name}\n    url: https://github.com/acme/${name}.git\n    role: code-writing\n`).join("")}`
  const RUN = "the test run in GitHub waits for your decision"
  const LOCK = "the lock in GitHub waits for your decision"

  test("each repo without a decision is named, at the start of a session and by --check", () => {
    const root = setUp("none", repos("shop", "api"))

    assert.equal(start(root), `Product Pipeline: run /setup: ${RUN} (shop and api).`)
    assert.equal(run(["--check", root]).stdout, `Product Pipeline: run /setup: ${RUN} (shop and api).\n`)
  })

  test("a test run without a decision on its lock names the lock", () => {
    const root = setUp("none", `${repos("shop")}test-runs:\n  shop: taken\n`)

    assert.equal(start(root), `Product Pipeline: run /setup: ${LOCK} (shop).`)
  })

  test("a no, and a decision on both, are silent, and the update leaves the sections as they are", () => {
    const sections = "test-runs: # by setup\n  shop: declined\n  api: own [\"ci\"]\nlocks:\n  api: private\n"
    const root = setUp("files", `${repos("shop", "api")}${sections}`)
    older(root, DOMAIN)

    assert.equal(start(root), updated("the domain rules"))
    assert.ok(read(root, "pipeline.yaml").includes(sections))
  })

  test("a repo that is not on GitHub, or only read, is not named", () => {
    assert.equal(start(setUp("none", "repos:\n  - name: lab\n    url: https://gitlab.com/a/lab\n    role: code-writing\n  - name: old\n    url: https://github.com/a/old\n    role: read-only\n")), "")
  })
})
