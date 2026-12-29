import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { beforeEach, describe, test } from "node:test"
import { designChecksum, effective, isComplete, overruled, readLevels } from "../scripts/levels.ts"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "constitution.ts")
const HOME = mkdtempSync(join(tmpdir(), "pp-home-"))
const ENV = { ...process.env, HOME, USERPROFILE: HOME }
const PRINCIPLES = "docs/constitution/CORE_PRINCIPLES.md"
const GLOSSARY = "docs/constitution/GLOSSARY.md"
const DESIGN = "docs/constitution/design-system/DESIGN.md"
const TOKENS = "docs/constitution/design-system/tokens.json"
const TEMPLATE = "docs/constitution/SPEC_TEMPLATE.md"
const WORKFLOW = "docs/constitution/WORKFLOW.md"
const INTERACTION = "docs/constitution/INTERACTION_PRINCIPLES.md"

const principles = (...entries: string[]) => `# Core principles\n\n${entries.join("\n")}`
const SIMPLE = "### Keep it simple\nNo parts for rare cases.\n"
const tokens = (values: Record<string, string>) => JSON.stringify({ color: Object.fromEntries(Object.entries(values).map(([name, $value]) => [name, { $value, $type: "color" }])) })

let root: string
let workspace: string
let product: string
let global: string
let feature: string

const git = (dir: string, ...args: string[]): string => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", env: ENV })
function put(dir: string, file: string, text: string): void {
  mkdirSync(dirname(join(dir, file)), { recursive: true })
  writeFileSync(join(dir, file), text)
}
function commit(dir: string, files: Record<string, string>): void {
  for (const [file, text] of Object.entries(files)) put(dir, file, text)
  git(dir, "add", ".")
  git(dir, "commit", "-q", "--allow-empty", "-m", "change")
}
function newRepo(dir: string, branch = "main"): void {
  mkdirSync(dir, { recursive: true })
  git(dir, "init", "-q", "-b", branch)
  for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"], ["core.autocrlf", "false"]]) git(dir, "config", key, value)
}
const APP = "repos:\n  - name: app\n    role: code-writing\n    docs-home: true\n"

/** A workspace with the docs home `app`, an empty feature F-1, and no global constitution. */
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pp read levels-"))
  workspace = join(root, "workspace")
  product = join(workspace, "repos", "app")
  global = join(root, "global one")
  feature = join(workspace, "features", "open", "F-1")
  mkdirSync(product, { recursive: true })
  mkdirSync(feature, { recursive: true })
  put(workspace, "pipeline.yaml", APP)
})
function connect(files: Record<string, string>, branch = "main"): void {
  newRepo(global, branch)
  commit(global, files)
  put(workspace, "pipeline.yaml", `${APP}  - name: shared\n    role: code-writing\n    folder: ../global one\nglobal-constitution: shared\n`)
}
/** What the script prints; it always ends well. */
function read(...args: string[]): string {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, "read", workspace, ...args], { encoding: "utf8", env: ENV })
  assert.deepEqual([status, stderr], [0, ""])
  return stdout
}
const own = (file: string, text: string, level = "product", id = "F-1") => put(workspace, `features/open/${id}/constitution/${level}/${file}`, text)
const record = () => JSON.parse(readFileSync(join(feature, "constitution/record.json"), "utf8"))
const names = (part: Parameters<typeof effective>[1], levels = readLevels(workspace, { feature })) => effective(levels, part).map(({ item, level }) => `${level}: ${item.name}`)
const headings = (text: string) => text.split("\n").filter((line) => /^#{1,2} /.test(line))

describe("reading a product without a global constitution", () => {
  test("only the parts that exist are named, and no other level", () => {
    put(product, PRINCIPLES, principles(SIMPLE))
    put(product, GLOSSARY, "# Shop\n\n## Sales\n\n**Order**:\nWhat a buyer pays for.\n")

    const text = read("--feature", feature, "--parts", "all")

    assert.deepEqual(headings(text), ["# Product constitution", "## Core principles", "## Glossary"])
    assert.match(text, /Keep it simple\nNo parts for rare cases\./)
    assert.match(text, /\*\*Order\*\*:\nWhat a buyer pays for\./)
    assert.doesNotMatch(text, /global/i)
    assert.ok(!existsSync(join(feature, "constitution")))
  })

  test("nothing anywhere: no output", () => {
    assert.equal(read(), "")
  })

  test("without --parts: glossary, core and interaction principles; with it, those named", () => {
    put(product, PRINCIPLES, principles(SIMPLE))
    put(product, INTERACTION, "# Interaction principles\n\n## Learnability\n\n### Show an example\nAt first use.\n")
    put(product, WORKFLOW, "# Workflow\n\n## Before the push\n\n### Raise the version\nOnce.\n")

    assert.deepEqual(headings(read()), ["# Product constitution", "## Core principles", "## Interaction principles"])
    assert.deepEqual(headings(read("--parts", "workflow,core-principles")), ["# Product constitution", "## Core principles", "## Workflow"])
  })

  test("--product reads that folder in place of the normal one", () => {
    put(product, PRINCIPLES, principles(SIMPLE))
    put(root, `worktree/${PRINCIPLES}`, principles("### Newer\nYes.\n"))

    const text = read("--product", join(root, "worktree"))
    assert.match(text, /Newer/)
    assert.doesNotMatch(text, /Keep it simple/)
  })

  test("a wrong call prints the usage", () => {
    for (const args of [["read"], ["read", workspace, "--parts", "colours"], ["read", workspace, "--feature", join(root, "nowhere")], ["read", workspace, "--product"], ["other", workspace]]) {
      const { status, stderr } = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", env: ENV })
      assert.equal(status, 2, args.join(" "))
      assert.match(stderr, /^Usage/)
    }
  })

  test("a heading in a code block stays as it is", () => {
    put(product, TEMPLATE, "# Spec template\n\n### Template\n```md\n# Spec\n## Goal\n#### Exceptions\n```\n")
    assert.match(read("--parts", "all"), /```md\n# Spec\n## Goal\n#### Exceptions\n```/)
  })
})

describe("reading the global constitution", () => {
  test("only the base branch's last commit counts, whatever its name", () => {
    connect({ [PRINCIPLES]: principles(SIMPLE) }, "trunk")
    git(global, "checkout", "-q", "-b", "draft")
    commit(global, { [PRINCIPLES]: principles("### On a branch\nNo.\n") })
    git(global, "checkout", "-q", "trunk")
    git(global, "branch", "-m", "draft", "main-draft")
    // several branches: only the remote says which one is the base
    const remote = join(root, "global.git")
    git(root, "clone", "-q", "--bare", global, remote)
    rmSync(global, { recursive: true })
    git(root, "clone", "-q", remote, global)
    put(global, PRINCIPLES, principles("### Not committed\nNo.\n"))

    const text = read()
    assert.match(text, /^# Global constitution\n\n## Core principles\n[^]*Keep it simple/)
    assert.doesNotMatch(text, /On a branch|Not committed/)
  })

  test("without a remote: main, or the only branch", () => {
    connect({ [PRINCIPLES]: principles(SIMPLE) }, "trunk")
    assert.match(read(), /Keep it simple/)
    git(global, "branch", "-m", "trunk", "main")
    git(global, "checkout", "-q", "-b", "draft")
    commit(global, { [PRINCIPLES]: principles("### On a branch\nNo.\n") })
    assert.doesNotMatch(read(), /On a branch/)
  })

  test("Generalises and Exceptions of a global entry are left out", () => {
    const lists = '\n#### Comes from\n- "simple"\n\n#### Generalises\n- One click (SALE-1): it is quick\n\n#### Exceptions\n- Rush order (SALE-2): rare\n'
    connect({ [PRINCIPLES]: principles(SIMPLE + lists, "### Later\nYes.\n") })
    put(product, PRINCIPLES, principles("### Ours\nYes.\n\n#### Generalises\n- Two clicks (SALE-3): safe\n"))

    const text = read()
    assert.match(text, /"simple"/)
    assert.match(text, /Later/)
    assert.doesNotMatch(text, /SALE-1|SALE-2/)
    assert.match(text, /SALE-3/)
  })

  test("a missing folder, one that is no git repo, and a refused one are named, and the rest is read", () => {
    connect({ [PRINCIPLES]: principles("### Global one\nYes.\n") })
    put(product, PRINCIPLES, principles(SIMPLE))
    const yaml = readFileSync(join(workspace, "pipeline.yaml"), "utf8")
    renameSync(global, join(root, "renamed"))
    assert.match(read(), /Keep it simple[^]*\nThe global constitution can't be read: its folder is missing\n$/)

    mkdirSync(global)
    assert.match(read(), /\nThe global constitution can't be read: its folder is no git repo\n$/)

    put(workspace, "pipeline.yaml", yaml.replace("../global one", '"~"'))
    assert.match(read(), /\nThe global constitution can't be read: .*home folder/)

    put(workspace, "pipeline.yaml", yaml.replace("global-constitution: shared", "global-constitution: other"))
    assert.match(read(), /\nThe global constitution can't be read: .*"other"/)
  })

  test("a global design system that can't be read stops nothing", () => {
    connect({ [TOKENS]: "{ broken", [PRINCIPLES]: principles("### Global one\nYes.\n") })
    put(product, PRINCIPLES, principles(SIMPLE))

    assert.match(read("--feature", feature, "--parts", "all"), /Keep it simple[^]*\nThe global constitution can't be read: design-system\/tokens\.json is not valid JSON/)
  })

  test("a plain folder inside a workspace with git is not taken for the workspace's repo", () => {
    newRepo(workspace)
    commit(workspace, { [PRINCIPLES]: principles("### Not this\nNo.\n") })
    mkdirSync(join(workspace, "repos/shared"), { recursive: true })
    put(workspace, "pipeline.yaml", `${APP}  - name: shared\nglobal-constitution: shared\n`)

    assert.equal(read(), "The global constitution can't be read: its folder is no git repo\n")
  })
})

describe("the more specific level counts", () => {
  const LOOK = "# Design system\n\n## Colors\nGreen things.\n"

  test("a product token replaces the same global one; a complete design system replaces all of it", () => {
    const button = "docs/constitution/design-system/components/Button/Button.jsx"
    const interaction = "# Interaction principles\n\n## Learnability\n\n### Show an example\nAt first use.\n"
    connect({ [DESIGN]: LOOK, [TOKENS]: tokens({ action: "green", text: "black" }), [button]: "x", [INTERACTION]: interaction })
    put(product, TOKENS, tokens({ action: "blue" }))

    const found = effective(readLevels(workspace), "design-system")
    const action = found.find(({ item }) => item.name === "token color.action")!
    assert.deepEqual([action.level, JSON.parse(action.item.text!).$value, JSON.parse(action.overrules!.text!).$value], ["product", "blue", "green"])
    assert.deepEqual(names("design-system").sort(), ["global: component Button", "global: section Colors", "global: token color.text", "product: token color.action"])
    const text = read("--parts", "design-system")
    assert.match(text, /Green things\./)
    assert.match(text, /^Tokens: `color\.action` \(overruled by the product: token color\.action\), `color\.text`$/m)
    assert.match(text, /^Components: `Button`$/m)

    put(product, DESIGN, "# Design system\n\nComplete.\n\n## Shapes\nRound.\n")
    assert.deepEqual(names("design-system").sort(), ["product: section Shapes", "product: token color.action"])
    const complete = read("--parts", "all")
    assert.doesNotMatch(complete, /Green|color\.text|Button/)
    assert.match(complete, /# Global constitution\n\n## Interaction principles\n[^]*Show an example/)
  })

  test("complete is said under the title only; a spec template by its entry Template", () => {
    const files = (path: string, text: string) => new Map([[path, Buffer.from(text)]])
    const design = "design-system/DESIGN.md"
    assert.ok(isComplete(files(design, "# Look\r\n\r\nComplete.\r\n"), "design-system"))
    assert.ok(!isComplete(files(design, "# Look\n\n## Colors\nComplete.\n"), "design-system"))
    assert.ok(!isComplete(new Map(), "design-system"))
    assert.ok(isComplete(files("SPEC_TEMPLATE.md", "### Template\n```md\n# Spec\n```\n"), "spec-template"))
    assert.ok(!isComplete(files("SPEC_TEMPLATE.md", "### Risks\nAlways a section on risks.\n"), "spec-template"))
  })

  test("a wish stands next to a global template; an own template replaces it with its wishes", () => {
    connect({ [TEMPLATE]: "# Spec template\n\n### Template\n```md\n# Global\n```\n\n### Risks\nName them.\n" })
    put(product, TEMPLATE, "# Spec template\n\n### Costs\nName them.\n")
    assert.deepEqual(names("spec-template"), ["product: Costs", "global: Template", "global: Risks"])

    put(product, TEMPLATE, "# Spec template\n\n### Template\n```md\n# Ours\n```\n")
    assert.deepEqual(names("spec-template"), ["product: Template"])

    own("SPEC_TEMPLATE.md", "# Spec template\n\nremoved: **Template**\n")
    assert.deepEqual(names("spec-template"), ["global: Template", "global: Risks"])
  })

  test("the same term, and an entry with an Overrules line: the product's text counts and the global one says so", () => {
    connect({ [GLOSSARY]: "# Glossary\n\n**Order**:\nGlobal text.\n", [PRINCIPLES]: principles(SIMPLE, "### Stay small\nYes.\n") })
    put(product, GLOSSARY, "# Glossary\n\n**Order**:\nProduct text.\n")
    put(product, PRINCIPLES, principles("### Rich where it helps\nMore.\nOverrules: Keep it simple\nOverrules: Stay small\n"))

    assert.deepEqual(effective(readLevels(workspace), "glossary").map(({ item }) => item.text), ["**Order**:\nProduct text."])
    assert.deepEqual(names("core-principles"), ["product: Rich where it helps"])
    assert.deepEqual(overruled(readLevels(workspace), "core-principles").map(({ item, by }) => [item.name, by.item.name]), [["Keep it simple", "Rich where it helps"], ["Stay small", "Rich where it helps"]])
    const text = read()
    assert.match(text, /\*\*Order\*\*: \(overruled by the product: Order\)\nGlobal text\./)
    assert.match(text, /# Keep it simple \(overruled by the product: Rich where it helps\)\n/)
  })

  test("a feature's entry counts over the product's, and what it removes no longer counts", () => {
    connect({ [PRINCIPLES]: principles("### Ask\nGlobal.\n") })
    put(product, PRINCIPLES, principles("### Ask\nProduct.\n", SIMPLE))
    own("CORE_PRINCIPLES.md", principles("### Keep it simple\nChanged.\n", "removed: **Ask**\n"))
    own("CORE_PRINCIPLES.md", principles("### For all\nYes.\n"), "global")

    assert.deepEqual(names("core-principles"), ["feature: Keep it simple", "feature: For all", "global: Ask"])
    const text = read("--feature", feature)
    assert.match(text, /# Keep it simple \(overruled by the feature: Keep it simple\)\nNo parts/)
    assert.match(text, /# Ask \(removed by the feature\)\nProduct\./)
    assert.match(text, /# Feature constitution\n\n## Core principles\n[^]*## Core principles \(for all products\)\n[^]*For all/)
  })

  test("a feature's entry for all products counts in it right away, over the product's too", () => {
    connect({ [PRINCIPLES]: principles("### Ask\nGlobal.\n") })
    put(product, PRINCIPLES, principles("### Ask\nProduct.\n"))
    own("CORE_PRINCIPLES.md", principles("### Ask\nNew for all.\n"), "global")

    const [found, ...others] = effective(readLevels(workspace, { feature }), "core-principles")
    assert.deepEqual([found.level, found.item.level, found.item.text, found.overrules?.level, others], ["feature", "global", "### Ask\nNew for all.", "product", []])
    const text = read("--feature", feature)
    assert.equal(text.match(/# Ask \(overruled by the feature: Ask\)/g)?.length, 2)

    own("CORE_PRINCIPLES.md", principles("### Ask\nOnly here.\n"))
    assert.deepEqual(effective(readLevels(workspace, { feature }), "core-principles").map(({ item }) => item.text), ["### Ask\nOnly here."])
  })

  test("a complete part a feature holds for all products replaces the product's; a single point stands over a complete one", () => {
    connect({ [TOKENS]: tokens({ text: "black" }) })
    put(product, DESIGN, LOOK.replace("\n\n", "\n\nComplete.\n\n"))
    own("design-system/tokens.json", tokens({ action: "red" }), "global")
    assert.deepEqual(names("design-system"), ["feature: token color.action", "product: section Colors"])

    own("design-system/DESIGN.md", "# Design system\n\nComplete.\n", "global")
    assert.deepEqual(names("design-system"), ["feature: token color.action"])
  })
})

describe("a global entry below a feature's changes", () => {
  test("both texts come once per change; what the feature first saw is only noted", () => {
    connect({ [PRINCIPLES]: principles(SIMPLE) })
    own("CORE_PRINCIPLES.md", principles("### Rich\nMore parts.\nOverrules: Keep it simple\n"))

    assert.doesNotMatch(read("--feature", feature), /Changed below you/)
    assert.equal(record().overruled["core-principles/Keep it simple"], "### Keep it simple\nNo parts for rare cases.")

    commit(global, { [PRINCIPLES]: principles("### Keep it simple\nNever more than three parts.\n") })
    // shown whatever parts are read
    const text = read("--feature", feature, "--parts", "glossary")
    assert.match(text, /# Changed below you\n[^]*Never more than three parts\.[^]*More parts\./)
    assert.doesNotMatch(read("--feature", feature), /Changed below you/)
  })

  test("one that is new under a feature's entry is shown; one that goes is not", () => {
    connect({ [PRINCIPLES]: principles("### Other\nYes.\n") })
    own("CORE_PRINCIPLES.md", principles("### Keep it simple\nOurs.\n"))
    read("--feature", feature)
    commit(global, { [PRINCIPLES]: principles(SIMPLE) })
    assert.match(read("--feature", feature), /# Changed below you\n[^]*No parts for rare cases\.[^]*Ours\./)

    commit(global, { [PRINCIPLES]: principles("### Other\nYes.\n") })
    assert.doesNotMatch(read("--feature", feature), /Changed below you/)
  })

  test("a global entry that changes under the feature's new text for all products is shown once", () => {
    connect({ [PRINCIPLES]: principles(SIMPLE) })
    own("CORE_PRINCIPLES.md", principles("### Keep it simple\nNew for all.\n"), "global")
    read("--feature", feature)
    commit(global, { [PRINCIPLES]: principles("### Keep it simple\nMerged by another.\n") })
    own("CORE_PRINCIPLES.md", principles("### Keep it simple\nOnly here.\n"))

    const text = read("--feature", feature)
    assert.equal(text.match(/The global constitution now says:/g)?.length, 1)
    assert.match(text, /Merged by another\.[^]*overrules it with:\n\n### Keep it simple\nOnly here\./)
    assert.doesNotMatch(read("--feature", feature), /Changed below you/)
  })

  test("nothing is shown below a complete design system, nor lost while the global one can't be read", () => {
    connect({ [TOKENS]: tokens({ action: "green" }), [PRINCIPLES]: principles(SIMPLE) })
    own("design-system/tokens.json", tokens({ action: "red" }))
    own("CORE_PRINCIPLES.md", principles("### Keep it simple\nOurs.\n"))
    read("--feature", feature)
    put(product, DESIGN, "# Design system\n\nComplete.\n")
    commit(global, { [TOKENS]: tokens({ action: "yellow" }), [PRINCIPLES]: principles("### Keep it simple\nNew.\n") })
    renameSync(global, `${global} away`)
    read("--feature", feature)
    renameSync(`${global} away`, global)

    const text = read("--feature", feature)
    assert.match(text, /# Changed below you\n[^]*New\./)
    assert.doesNotMatch(text, /yellow/)
  })
})

test("a component that changed below is named with its files", () => {
  const button = "docs/constitution/design-system/components/Button"
  connect({ [`${button}/README.md`]: "A button.\n" })
  own("design-system/components/Button/README.md", "Our button.\n")
  read("--feature", feature)
  commit(global, { [`${button}/README.md`]: "Another button.\n", [`${button}/preview.html`]: "x" })

  const files = (paths: string) => `component Button, with the files ${paths}`
  assert.ok(read("--feature", feature).startsWith(`# Changed below you\n\n## Design system: component Button\n\nThe global constitution now says:\n\n${files("components/Button/README.md, components/Button/preview.html")}\n\nThis feature overrules it with:\n\n${files("components/Button/README.md")}\n`))
})

describe("writing the effective design system", () => {
  const BASE = "docs/constitution/design-system"
  let to: string
  beforeEach(() => { to = join(root, "look") })
  const design = (...args: string[]) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, "design", workspace, "--to", to, ...args], { encoding: "utf8", env: ENV })
    return { status, stdout, stderr }
  }

  test("the levels are put together, with tokens.css, and what is gone leaves the folder", () => {
    connect({ [TOKENS]: tokens({ action: "green", text: "black" }), [DESIGN]: "# Design system\n\n## Colors\nGreen.\n", [`${BASE}/components/bundle.css`]: "global", [`${BASE}/components/Old/README.md`]: "x", [`${BASE}/fonts/a.woff2`]: "a" })
    put(product, TOKENS, tokens({ action: "blue" }))
    own("design-system/DESIGN.md", "# Design system\n\nremoved: **component Old**\n", "global")
    own("design-system/components/bundle.css", "ours")

    const before = design()
    assert.ok(existsSync(join(to, "components/Old/README.md")))
    const { status, stdout } = design("--feature", feature)

    assert.equal(status, 0)
    assert.equal(stdout, `design-system: ${designChecksum(readLevels(workspace, { feature }))}\n`)
    assert.notEqual(stdout, before.stdout)
    assert.equal(readFileSync(join(to, "tokens.css"), "utf8"), ":root {\n  --text: black;\n  --action: blue;\n}\n")
    assert.equal(readFileSync(join(to, "components/bundle.css"), "utf8"), "ours")
    assert.equal(readFileSync(join(to, "fonts/a.woff2"), "utf8"), "a")
    assert.match(readFileSync(join(to, "DESIGN.md"), "utf8"), /## Colors\nGreen\./)
    assert.ok(!existsSync(join(to, "components/Old")))
  })

  test("the checksum does not change with how the file is written, nor with what the last import noted", () => {
    put(product, TOKENS, tokens({ action: "blue" }))
    const before = design().stdout
    put(product, TOKENS, JSON.stringify(JSON.parse(tokens({ action: "blue" })), null, 4))
    put(product, `${BASE}/import.json`, "{}")
    assert.equal(design().stdout, before)
    assert.ok(!existsSync(join(to, "import.json")))
    put(product, `${BASE}/fonts/a.woff2`, "a")
    assert.notEqual(design().stdout, before)
  })

  test("without a design system: none, and no folder", () => {
    assert.deepEqual(design(), { status: 0, stdout: "none\n", stderr: "" })
    assert.equal(designChecksum(readLevels(workspace)), "none")
    assert.ok(!existsSync(to))
  })

  test("a folder that holds something else is not touched, and one that is missing prints the usage", () => {
    put(product, TOKENS, tokens({ action: "blue" }))
    put(to, "index.ts", "x")
    assert.deepEqual([design().status, readFileSync(join(to, "index.ts"), "utf8")], [2, "x"])
    const { status, stderr } = spawnSync(process.execPath, [SCRIPT, "design", workspace], { encoding: "utf8", env: ENV })
    assert.equal(status, 2)
    assert.match(stderr, /^Usage/)
  })
})

describe("entries of other open features", () => {
  const other = (text: string, level = "product") => own("CORE_PRINCIPLES.md", principles(text), level, "F-2")

  test("each stands in one line until the PM was told", () => {
    other("### Undo\nEvery step can be undone.\nAlways.\n\n#### Comes from\n- \"undo\" (F-2)\n\nremoved: **Old**\n")
    other("### Same everywhere\nYes.\n", "global")
    assert.match(read("--feature", feature), /# Other open features\n\nF-2: core-principles: Undo: Every step can be undone\. Always\.\nF-2: core-principles: Same everywhere: Yes\.\n$/)

    const script = join(import.meta.dirname, "..", "scripts", "feature-constitution.ts")
    spawnSync(process.execPath, [script, "told", feature, "F-2", "Undo"])
    const text = read("--feature", feature)
    assert.doesNotMatch(text, /Undo/)
    assert.match(text, /Same everywhere/)
  })

  test("a copy this feature holds is left out; another text of the same name is not", () => {
    other("### Undo\nEvery step.\n")
    own("CORE_PRINCIPLES.md", principles('### Undo\nEvery step.\n\n#### Comes from\n- "undo too" (F-1)\n'))
    assert.doesNotMatch(read("--feature", feature), /Other open features/)
    own("CORE_PRINCIPLES.md", principles("### Undo\nOnly the last step.\n"))
    assert.match(read("--feature", feature), /F-2: core-principles: Undo: Every step\./)
  })

  test("closed features, and parts that are not read, are left out; a complete part is one line", () => {
    put(workspace, "features/closed/F-3/constitution/product/CORE_PRINCIPLES.md", principles("### Closed\nYes.\n"))
    own("design-system/DESIGN.md", "# Design system\n\nComplete.\n\n## Colors\nRed.\n", "product", "F-2")
    own("design-system/tokens.json", tokens({ action: "red", text: "black" }), "product", "F-2")

    assert.equal(read("--feature", feature), "")
    assert.equal(read("--feature", feature, "--parts", "all"), "# Other open features\n\nF-2: design-system: Design system: a complete one, in place of the whole part\n")
  })
})

test("an entry right behind a byte order mark is shown as every other", () => {
  put(product, "docs/constitution/CORE_PRINCIPLES.md", "\uFEFF### Be kind\nAlways.\n")
  const { stdout } = spawnSync(process.execPath, [join(import.meta.dirname, "..", "scripts", "constitution.ts"), "read", workspace, "--parts", "all"], { encoding: "utf8" })
  assert.match(stdout, /^#### Be kind$/m)
  assert.doesNotMatch(stdout, /\uFEFF/)
})
