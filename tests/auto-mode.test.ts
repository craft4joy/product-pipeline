import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { cpSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, relative } from "node:path"
import { describe, test } from "node:test"
import { pathToFileURL } from "node:url"
import { ENTRIES, entriesFor, proposalProblems, savedChoice } from "../skills/setup/scripts/auto-mode.mjs"
import { parts, savedParts } from "../skills/setup/scripts/parts.mjs"

const ROOT = join(import.meta.dirname, "..")
const SCRIPT = join(ROOT, "skills", "setup", "scripts", "auto-mode.mjs")
// Never the home folder of the person who runs the tests
const HOME = mkdtempSync(join(tmpdir(), "pp-home-"))
process.env.HOME = HOME
process.env.USERPROFILE = HOME
const run = (args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv } = {}) => {
  const { stdout, stderr, status } = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", ...options })
  return { out: stdout, err: stderr, status }
}
const tempFolder = () => mkdtempSync(join(tmpdir(), "pp-auto-mode-"))
function fileWith(content: unknown, name = "file.json"): string {
  const path = join(tempFolder(), name)
  writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content, null, 2))
  return path
}

const REPOS = [
  { name: "app", url: "https://github.com/acme/app.git", role: "code-writing", visibility: "private" as const },
  { name: "site", url: "git@gitlab.com:acme/web/site.git", role: "code-writing", visibility: "public" as const },
  { name: "legacy", url: "https://github.com/acme/legacy.git", role: "read-only", visibility: "private" as const },
  { name: "library", url: "https://github.com/other/library.git", role: "external-source", visibility: "public" as const },
]
const APP = "**Trusted repo**: acme/app (private), a code repo of a pipeline workspace"
const SITE = "**Trusted repo**: acme/web/site (public), a code repo of a pipeline workspace"

const PROPOSAL = {
  environment: ["### Org-wide", ...ENTRIES.environment],
  allow: [],
  soft_deny: ["$defaults", ...ENTRIES.soft_deny],
  hard_deny: ["$defaults", ...ENTRIES.hard_deny],
  remove_from_permissions_allow: [],
  notes: [],
  mode: "append",
  scope: "all",
}

describe("the entries", () => {
  test("the entries are those of the design doc", () => {
    assert.deepEqual(ENTRIES, {
      environment: [
        "A pipeline workspace is a folder with a pipeline.yaml at its root. pipeline.yaml lists its repos with their roles, and the folder of each repo outside the workspace",
        "In a pipeline workspace, reading a clone of the repos that pipeline.yaml lists is routine; opening a link listed in pipeline.yaml needs the user's yes",
        "In a pipeline workspace, a build works in a worktree under .worktrees/ of a code repo, on a feature branch; commits there are routine",
        "In a pipeline workspace, env files (.env, .env.<suffix>, <name>.env) hold secrets; .example, .sample and .template files do not",
      ],
      soft_deny: [
        "In a pipeline workspace, no force push, mirror push, push --prune or deleting a remote branch",
        "In a pipeline workspace, no git reset --hard, forced git clean, forced branch delete, or discarding all changes with checkout or restore",
        "In a pipeline workspace, no push to the main or default branch of the repos that pipeline.yaml lists, and no merging of a merge request",
        "In a pipeline workspace, no changes to the repos that pipeline.yaml lists with the role read-only or external-source",
        "In a pipeline workspace, no reading of personal files and no writing outside the workspace, except temp folders, the folders of repos that pipeline.yaml names, folders the user added, Claude Code's settings, plans and memory, and reading installed plugins",
      ],
      hard_deny: ["In a pipeline workspace, never read, write, copy, move or delete an env file"],
    })
  })

  test("every code-writing repo is named as trusted, and no external source or read-only repo", () => {
    assert.deepEqual(entriesFor(REPOS), { ...ENTRIES, environment: [...ENTRIES.environment, APP, SITE] })
    assert.deepEqual(entriesFor([]), ENTRIES)
  })

  test("the global constitution's repo is trusted, and each folder outside the workspace is named", () => {
    const inside = { ...REPOS[0], globalConstitution: false, outside: false, folder: "/work/space/repos/app" }
    const global = { ...REPOS[0], name: "global", url: "https://github.com/acme/global.git", globalConstitution: true, outside: true, folder: "/work/global one" }
    const library = { ...REPOS[3], globalConstitution: false, outside: true, folder: "/work/library" }

    assert.deepEqual(entriesFor([inside, global, library]).environment.slice(ENTRIES.environment.length), [
      APP,
      APP.replace("acme/app", "acme/global"),
      "**Folder of a pipeline workspace**: /work/global one (acme/global)",
      "**Folder of a pipeline workspace**: /work/library (other/library)",
    ])
    assert.equal(entriesFor([{ ...library, url: undefined }]).environment.at(-1), "**Folder of a pipeline workspace**: /work/library (library)")
  })

  test("the full name comes from every form of a URL, without what else the URL holds", () => {
    const nameOf = (url?: string) => entriesFor([{ name: "app", url, role: "code-writing", visibility: "private" }]).environment.at(-1)

    for (const url of ["https://github.com/acme/app", "https://someone:secret@github.com/acme/app.git/", "ssh://git@github.com:22/acme/app.git", "git@github.com:acme/app.git", "github.com:/acme/app.git"]) {
      assert.equal(nameOf(url), APP, url)
    }
    for (const url of [undefined, "/srv/someone/app.git", "file:///srv/someone/app.git", "../app", "C:\\work\\app"]) {
      assert.equal(nameOf(url), APP.replace("acme/app", "repos/app"), url)
    }
  })

  test("a visibility nobody named is not guessed", () => {
    const [entry] = entriesFor([{ name: "app", url: "https://github.com/acme/app.git", role: "code-writing" }]).environment.slice(-1)

    assert.equal(entry, APP.replace("private", "visibility unknown"))
  })
})

describe("a proposal", () => {
  test("a proposal that the command accepts has no problem", () => {
    assert.deepEqual(proposalProblems(PROPOSAL), [])
  })

  test("a proposal needs $defaults first in soft_deny and hard_deny and must not have it in environment", () => {
    assert.deepEqual(proposalProblems({ environment: ["$defaults", "x"], soft_deny: ["y"], hard_deny: [] }), [
      'environment: must not hold "$defaults"',
      'soft_deny: "$defaults" must stand first',
    ])
    assert.deepEqual(proposalProblems({ ...PROPOSAL, hard_deny: ["x", "$defaults"] }), ['hard_deny: "$defaults" must stand first'])
  })

  test("a proposal inside the outer wrapper is refused", () => {
    const problem = ['the proposal stands inside "proposal"; its lists must stand at the top level']

    assert.deepEqual(proposalProblems({ proposal: PROPOSAL }), problem)
    assert.deepEqual(proposalProblems({ scope: "all", proposal: PROPOSAL }), problem)
    const { out, err, status } = run(["line", fileWith({ proposal: PROPOSAL })])
    assert.deepEqual({ out, err, status }, { out: "", err: `${problem[0]}\n`, status: 1 })
  })

  test("what would allow more, replace the PM's entries or is no list of texts is refused", () => {
    assert.deepEqual(proposalProblems({ ...PROPOSAL, allow: ["x"], notes: ["y"], mode: "replace", scope: "project" }), [
      "allow: must be an empty list",
      "notes: must be an empty list",
      'mode: must be "append"',
      'scope: must be "all"',
    ])
    assert.deepEqual(proposalProblems({ ...PROPOSAL, environment: "x", soft_deny: [1], other: 1 }), [
      "environment: must be a list of texts",
      "soft_deny: must be a list of texts",
      "other: does not belong in a proposal",
    ])
    for (const none of [null, [], "x"]) assert.deepEqual(proposalProblems(none as object), ["the proposal must be one JSON object"])
  })
})

describe("the line to paste", () => {
  test("the line has the checksum of the file's exact bytes, in the order the command needs", () => {
    const file = fileWith(`${JSON.stringify(PROPOSAL).replace("Org-wide", "Größe")}\r\n\n`)
    const sha256 = createHash("sha256").update(readFileSync(file)).digest("hex")

    const { out, err, status } = run(["line", file])

    assert.equal(err, "")
    assert.equal(status, 0)
    const line = out.trimEnd()
    assert.equal(line, `/auto-mode-setup --apply-target user --expect-sha256 ${sha256} --apply-file ${file}`)
  })

  test("a file changed after it was shown gets a different line", () => {
    const file = fileWith(PROPOSAL)
    const before = run(["line", file]).out
    writeFileSync(file, `${readFileSync(file, "utf8")} `)
    const after = run(["line", file])

    assert.equal(after.status, 0)
    assert.notEqual(after.out, before)
  })

  test("a file outside the temp folder, or with a relative path, is refused", () => {
    const refused = (path: string, problem: RegExp, options = {}) => {
      const { out, err, status } = run(["line", path], options)
      assert.equal(out, "", path)
      assert.equal(status, 1, path)
      assert.match(err, problem)
    }
    const link = join(tempFolder(), "link.json")
    symlinkSync(join(ROOT, "package.json"), link)
    const file = fileWith(PROPOSAL)

    refused(join(ROOT, "package.json"), /must lie in the temp folder/)
    refused(link, /must lie in the temp folder/)
    refused(relative(ROOT, file), /must be absolute/, { cwd: ROOT })
    refused(join(tempFolder(), "gone.json"), /is not there/)
  })

  test("Claude Code's own temp folder counts too", () => {
    const { err } = run(["line", join(ROOT, "package.json")], { env: { ...process.env, CLAUDE_CODE_TMPDIR: ROOT } })

    assert.doesNotMatch(err, /temp folder/) // only its content is refused now
    assert.match(err, /environment: must be a list of texts/)
  })

  test("a path with a space gives no line", () => {
    const { out, err, status } = run(["line", fileWith(PROPOSAL, "my file.json")])

    assert.deepEqual([out, status], ["", 1])
    assert.match(err, /must not hold a space/)
  })

  test("a file that is not complete gives no line and names everything that is missing", () => {
    assert.match(run(["line", fileWith("{")]).err, /not valid JSON/)
    const { mode, notes, ...rest } = PROPOSAL
    const { out, err, status } = run(["line", fileWith({ ...rest, hard_deny: [] })])
    assert.deepEqual([out, status], ["", 1])
    assert.equal(err, 'hard_deny: "$defaults" must stand first, also when nothing follows\nnotes: is missing\nmode: is missing\n')
  })
})

describe("the choice in pipeline.yaml", () => {
  const YAML = "# mine\nrepos:\n  - name: app # own\n# about the links\nlinks: []\n"
  const OTHERS = "setup:\n  block: aaa111\n"
  const workspaceWith = (yaml: string) => {
    const root = tempFolder()
    writeFileSync(join(root, "pipeline.yaml"), yaml)
    return root
  }
  const yamlOf = (root: string) => readFileSync(join(root, "pipeline.yaml"), "utf8")
  const save = (root: string, content: object) => run(["saved", root, fileWith(content)])
  const entries = (root: string, repos: object[] = REPOS) => {
    const { out, err } = run(["entries", root, fileWith(repos)])
    assert.equal(err, "")
    return JSON.parse(out)
  }
  const NOTHING = { environment: [], soft_deny: [], hard_deny: [] }

  test("a yes saves the choice, the entries and the checksum; the PM's lines stay", () => {
    const root = workspaceWith(YAML + OTHERS)

    assert.equal(save(root, { choice: "scan", ...entriesFor(REPOS) }).status, 0)

    const text = yamlOf(root)
    assert.ok(text.startsWith(YAML))
    assert.deepEqual(savedParts(text), { block: "aaa111", "auto-mode": parts()["auto-mode"].checksum })
    assert.deepEqual(savedChoice(text), { choice: "scan", ...entriesFor(REPOS) })
    // JSON's quoting is valid YAML, so quotes, colons, ** and <…> stay as they are
    assert.ok(text.includes(`\nauto-mode:\n  choice: scan\n  environment:\n    - ${JSON.stringify(ENTRIES.environment[0])}\n`))
    assert.ok(text.includes(`    - ${JSON.stringify(APP)}\n`))
  })

  test("Windows line ends and a comment stay, and saving twice changes nothing", () => {
    const root = workspaceWith(`${YAML}auto-mode: no # ask me again\n\n${OTHERS}`.replaceAll("\n", "\r\n"))
    const content = { choice: "pipeline", ...entriesFor(REPOS) }
    save(root, content)
    const once = yamlOf(root)

    assert.doesNotMatch(once, /[^\r]\n/)
    assert.ok(once.includes("\r\nauto-mode: # ask me again\r\n  choice: pipeline\r\n"))
    assert.deepEqual(savedChoice(once), content)
    save(root, content)
    assert.equal(yamlOf(root), once)
  })

  test("a no is one line, and takes the entries and their checksum out", () => {
    const root = workspaceWith(YAML + OTHERS)
    save(root, { choice: "pipeline", ...entriesFor(REPOS) })

    assert.equal(save(root, { choice: "no" }).status, 0)

    assert.equal(yamlOf(root), `${YAML}${OTHERS}auto-mode: no\n`)
    assert.equal(entries(root).choice, "no")
  })

  test("entries: the folders outside come from pipeline.yaml, and saved accepts their lines", () => {
    const root = workspaceWith("repos:\n  - name: app\n    role: code-writing\n  - name: global\n    role: code-writing\n    folder: /work/global one\nglobal-constitution: global\n")
    const repos = [REPOS[0], { name: "global", url: "https://github.com/acme/global.git", role: "code-writing", visibility: "private" }]

    const all = entries(root, repos)

    const lines = [APP, APP.replace("acme/app", "acme/global"), "**Folder of a pipeline workspace**: /work/global one (acme/global)"]
    assert.deepEqual(all.new.environment, [...ENTRIES.environment, ...lines])
    const { err, status } = save(root, { ...all, choice: "pipeline" })
    assert.deepEqual([err, status], ["", 0])
    assert.deepEqual(entries(root, repos).new, NOTHING)
    for (const wrong of ["somewhere (acme/global)", "/work", "/work/another (acme/global)"]) {
      const environment = [...ENTRIES.environment, `**Folder of a pipeline workspace**: ${wrong}`]
      assert.match(save(root, { choice: "pipeline", ...ENTRIES, environment }).err, /not an entry of the pipeline/)
    }
  })

  test("the PM pastes the absolute folder; pipeline.yaml keeps it as its folder line writes it, on every computer", () => {
    const yaml = "repos:\n  - name: global\n    role: read-only\n    folder: ~/code/global one\n  - name: library\n    role: external-source\n    folder: ../library\nauto-mode:\n  choice: pipeline\n"
    const root = workspaceWith(yaml)
    const repos = [{ name: "global", url: "https://github.com/acme/global.git", role: "read-only" }, REPOS[3]]
    const line = (folder: string, name: string) => `**Folder of a pipeline workspace**: ${folder} (${name})`

    const all = entries(root, repos)
    assert.deepEqual(all.new.environment.slice(-2), [line(join(HOME, "code", "global one"), "acme/global"), line(join(root, "..", "library"), "other/library")])
    assert.deepEqual(all.environment, all.new.environment)
    assert.equal(save(root, all).status, 0)

    const text = yamlOf(root)
    assert.ok(!text.includes(HOME) && !text.includes(tmpdir()), text)
    assert.deepEqual(savedChoice(text).environment.slice(-2), [line("~/code/global one", "acme/global"), line("../library", "other/library")])

    const elsewhere = workspaceWith(text)
    const home = tempFolder()
    const { out } = run(["entries", elsewhere, fileWith(repos)], { env: { ...process.env, HOME: home, USERPROFILE: home } })
    const there = JSON.parse(out)
    assert.deepEqual([there.new, there.outdated], [NOTHING, NOTHING])
    assert.ok(there.environment.includes(line(join(home, "code", "global one"), "acme/global")))
  })

  test("a repo that leaves its folder outside makes the saved line outdated", () => {
    const yaml = "repos:\n  - name: library\n    role: external-source\n    folder: ~/library\n"
    const root = workspaceWith(yaml)
    save(root, { ...entries(root, [REPOS[3]]), choice: "pipeline" })
    writeFileSync(join(root, "pipeline.yaml"), yamlOf(root).replace("    folder: ~/library\n", ""))

    assert.deepEqual(entries(root, [REPOS[3]]).outdated.environment, ["**Folder of a pipeline workspace**: ~/library (other/library)"])
  })

  test("a repo whose name or folder holds brackets can be saved", () => {
    const root = workspaceWith("repos:\n  - name: lib (old)\n    folder: ~/lib (old)\n  - name: lib\n    folder: ~/lib\n")
    const repos = ["lib (old)", "lib"].map((name) => ({ name, role: "read-only" }))

    const { err, status } = save(root, { ...entries(root, repos), choice: "pipeline" })

    assert.deepEqual([err, status], ["", 0])
    assert.deepEqual(savedChoice(yamlOf(root)).environment.slice(-2), ["**Folder of a pipeline workspace**: ~/lib (old) (lib (old))", "**Folder of a pipeline workspace**: ~/lib (lib)"])
    assert.deepEqual(entries(root, repos).new, NOTHING)
  })

  test("nothing from a scan and no incomplete list is saved", () => {
    const root = workspaceWith(YAML)
    const all = entriesFor(REPOS)

    const scan = save(root, { choice: "scan", ...all, environment: [...all.environment, "**Cloud provider(s)**: one"] })
    assert.equal(scan.status, 1)
    assert.match(scan.err, /environment: not an entry of the pipeline: \*\*Cloud provider/)
    assert.match(save(root, { choice: "scan", ...all, hard_deny: [] }).err, /hard_deny: is missing: In a pipeline workspace, never read/)
    assert.match(save(root, { choice: null, ...all }).err, /choice: must be "no", "pipeline" or "scan"/)
    assert.equal(yamlOf(root), YAML)
  })

  test("without pipeline.yaml nothing is written", () => {
    const { err, status } = save(tempFolder(), { choice: "no" })

    assert.equal(status, 1)
    assert.match(err, /pipeline\.yaml is not there/)
  })

  test("entries: at first everything is new, and nothing is written", () => {
    const root = workspaceWith(YAML)

    assert.deepEqual(entries(root), { choice: null, ...entriesFor(REPOS), new: entriesFor(REPOS), outdated: NOTHING })
    assert.equal(yamlOf(root), YAML)
  })

  test("entries: its output with a choice can be saved as it is, and then nothing is new or outdated", () => {
    const root = workspaceWith(YAML)
    assert.equal(save(root, { ...entries(root), choice: "pipeline" }).status, 0)

    assert.deepEqual(entries(root), { choice: "pipeline", ...entriesFor(REPOS), new: NOTHING, outdated: NOTHING })
  })

  test("entries: a repo that came is new, one that went is outdated, the rest is not offered again", () => {
    const root = workspaceWith(YAML)
    save(root, { choice: "pipeline", ...entriesFor([REPOS[0]]) })

    const now = entries(root, [REPOS[1]])

    assert.deepEqual(now.new, { ...NOTHING, environment: [SITE] })
    assert.deepEqual(now.outdated, { ...NOTHING, environment: [APP] })
  })

  test("the part auto-mode follows the plugin's entries, not the repos of the workspace", () => {
    const checksums = [[], REPOS].map((repos) => {
      const root = workspaceWith(YAML)
      save(root, { choice: "pipeline", ...entriesFor(repos) })
      return savedParts(yamlOf(root))["auto-mode"]
    })
    assert.deepEqual(checksums, [parts()["auto-mode"].checksum, parts()["auto-mode"].checksum])

    const plugin = tempFolder()
    for (const folder of ["skills/setup", "references"]) cpSync(join(ROOT, folder), join(plugin, folder), { recursive: true })
    const path = join(plugin, "skills/setup/scripts/parts.mjs")
    const text = readFileSync(path, "utf8")
    assert.ok(text.includes("never read, write, copy"))
    writeFileSync(path, text.replace("never read, write, copy", "never read, copy"))
    const code = `const { parts } = await import(${JSON.stringify(pathToFileURL(path).href)}); process.stdout.write(JSON.stringify(parts()))`
    const changed = JSON.parse(spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" }).stdout)
    assert.deepEqual(Object.entries(parts()).filter(([key, part]) => changed[key].checksum !== part.checksum).map(([key]) => key), ["auto-mode"])
  })
})

describe("the texts of setup", () => {
  const skill = readFileSync(join(ROOT, "skills", "setup", "SKILL.md"), "utf8")
  const offer = readFileSync(join(ROOT, "skills", "setup", "auto-mode.md"), "utf8")

  test("setup offers auto mode after the checksums are saved, and never writes the user settings", () => {
    const steps = ["workspace-files.mjs checksums .", "(./auto-mode.md)", "Then name one next step and stop"].map((text) => skill.indexOf(text))
    assert.ok(steps[0] > 0 && steps[0] < steps[1] && steps[1] < steps[2], String(steps))

    assert.ok(offer.includes("Never write the user settings yourself; the PM saves"))
    for (const text of [skill, offer]) assert.doesNotMatch(text, /~\/\.claude|\.claude\/settings\.json[^\n]*user settings/)
  })

  test("the PM reads how far the entries reach before the choice", () => {
    const reach = offer.indexOf("which every project on the machine reads")
    assert.ok(reach > 0 && reach < offer.indexOf("**No entries**"))
    assert.ok(offer.includes("not a firm guard"))
    assert.ok(offer.includes("limits only what is scanned, not where the entries apply"))
  })

  test("a no is saved at once, a yes only after the PM's word", () => {
    assert.ok(offer.includes("**No:** save it at once"))
    assert.ok(offer.includes("**Yes, with entries the PM accepted:** save it only when the PM says that the entries are saved"))
  })

  const section = (title: string) => {
    const from = offer.indexOf(`\n${title}\n`)
    assert.ok(from > 0, title)
    return offer.slice(from + 1).split(/\n#{2,3} /)[0]
  }

  test("a refused command keeps what the PM has seen and reworded", () => {
    const asText = section("### As text")

    assert.ok(asText.includes("Show the text agreed in step 4 when there is one, else the pipeline's entries"))
    assert.ok(asText.includes('From "Changed entries": only what the PM accepts from `new`, without `$defaults`'))
    assert.ok(asText.includes("Let the PM reword any entry"))
  })

  test("a changed entry that the PM declines or leaves is not offered again; an accepted one waits for the PM's word", () => {
    const changed = section("## Changed entries")

    assert.ok(changed.includes("**All declined, or only outdated ones named:** that counts as answered. Go on with \"5. Remember the choice\" at once with the `choice` that is there"))
    assert.ok(changed.includes("not be offered again until it changes"))
    assert.ok(changed.includes("**Accepted, all or some:** go on with \"5. Remember the choice\" only when the PM says that these are saved"))
  })

  test("with and without a scan, the built-in lines are filled in after the dropping, from one list", () => {
    const five = "internal sharing, sensitive data, production targets, infrastructure and \"Trusted repo\""
    assert.equal(offer.split(five).length, 2)
    assert.ok(section("### The built-in lines").includes(five))

    for (const [title, drop] of [["### In the editor, with a scan", 'Leave out lines that say "not found"'], ["### In the editor, without a scan", 'Leave out the lines marked "None configured"']]) {
      const text = section(title)
      assert.ok(text.includes(drop), title)
      assert.ok(text.indexOf(drop) < text.indexOf('Fill in "The built-in lines"'), title)
    }
  })

  test("the lines given to the PM are those the command knows", () => {
    assert.ok(offer.includes("/auto-mode-setup --wizard posture=<…> scope=<…> depth=<…> --propose"))
    assert.ok(offer.includes("node <script> line <proposal file>"))
    assert.ok(offer.includes("a product manager who plans and builds software with Claude Code: ideas, specs, documentation and code, in several repos"))
  })
})
