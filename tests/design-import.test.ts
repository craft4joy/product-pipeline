import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { beforeEach, describe, test } from "node:test"
import { tokensCss, tokensIn } from "../scripts/design-tokens.ts"

const ROOT = join(import.meta.dirname, "..")
const SCRIPT = join(ROOT, "scripts", "design-import.ts")
const FIXTURE = join(import.meta.dirname, "fixtures", "design-export")
const OWN = "product-pipeline"
const TEXTS = ["README.md#", "README.md#Colour", "README.md#Voice"]
const GENERATED = ["api/components/Button.md", "api/tokens.md", "components/Cover/preview.html", "manifest.json", "tokens.css"]

let root: string
let from: string
let first: string
let second: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pp design import-"))
  from = join(root, "export")
  first = join(root, "first", "design-system")
  second = join(root, "second", "design-system")
  cpSync(FIXTURE, from, { recursive: true })
})

const run = (...args: string[]) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" })
  return { status, stdout, stderr }
}
function ok(...args: string[]): string {
  const { status, stdout, stderr } = run(...args)
  assert.deepEqual([status, stderr], [0, ""], stdout)
  return stdout
}
const inspect = (...args: string[]) => JSON.parse(ok("inspect", from, ...args))
/** The points that are not `unchanged`, each with its state. */
const changes = (...args: string[]): Record<string, string> =>
  Object.fromEntries(inspect(...args).points.filter(({ state }: { state: string }) => state !== "unchanged").map(({ key, state }: { key: string; state: string }) => [key, state]))
const read = (dir: string, file: string) => readFileSync(join(dir, file), "utf8")
function put(dir: string, file: string, text: string): void {
  mkdirSync(dirname(join(dir, file)), { recursive: true })
  writeFileSync(join(dir, file), text)
}
const swap = (dir: string, file: string, old: string, now: string) => {
  assert.ok(read(dir, file).includes(old), `${file}: ${old}`)
  put(dir, file, read(dir, file).replaceAll(old, now))
}
const snapshot = (dir: string): Record<string, string> =>
  !existsSync(dir) ? {} : Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((file) => file.isFile()).map((file) => join(file.parentPath, file.name)).sort().map((path) => [path.slice(dir.length + 1), readFileSync(path, "latin1")]))
const day = (dir: string, name: string): string => tokensCss(JSON.parse(read(dir, "tokens.json"))).match(new RegExp(`--${name}: (.+?);`))![1]

const MAP = {
  "README.md#": { to: ["design-system/section Overview"] },
  "README.md#Colour": { to: ["design-system/section Colors"] },
  "README.md#Voice": { to: ["design-system/section Voice and tone", "interaction-principles/Name the action"] },
  "api/components/Button.md": { to: ["design-system/component Button"] },
  "api/tokens.md": { leftOut: "all in tokens.json" },
  "components/Cover/preview.html": { leftOut: "only the cover page" },
  "manifest.json": { leftOut: "all in the components' README" },
  "tokens.css": { leftOut: "made from tokens.json" },
}
const PROSE = "# Design system\n\nComplete.\n\n## Overview\nCalm.\n\n## Colors\nOnly actions have a colour.\n\n## Voice and tone\nShort sentences.\n"
function mapFile(map: object = MAP): string {
  put(root, "map.json", JSON.stringify(map))
  return join(root, "map.json")
}
const PRINCIPLE = "# Interaction principles\n\n## Self-descriptiveness\n\n### Name the action\nA button names its action.\n"
/** The whole first import into `first`, with the texts and one interaction principle. */
function imported(): void {
  ok("convert", from, first)
  put(first, "DESIGN.md", PROSE)
  put(dirname(first), "INTERACTION_PRINCIPLES.md", PRINCIPLE)
  ok("finish", from, first, mapFile())
}

describe("a folder that is no design system made with Claude", () => {
  for (const [name, spoil, missing] of [
    ["a folder that is not there", () => rmSync(from, { recursive: true }), "the folder is not there"],
    ["without tokens.json", () => rmSync(join(from, "tokens.json")), "no tokens.json"],
    ["without colours", () => put(from, "tokens.json", '{"color":{}}'), "no color.tokens in tokens.json"],
    ["without a manifest", () => rmSync(join(from, "manifest.json")), "no manifest.json"],
    ["without components", () => put(from, "manifest.json", "{}"), "no components in manifest.json"],
    ["with broken JSON", () => put(from, "tokens.json", "{"), "tokens.json is not valid JSON"],
  ] as const)
    test(`${name}: said, exit 1, nothing written`, () => {
      spoil()
      for (const args of [["inspect", from], ["convert", from, first], ["finish", from, first, mapFile()]]) {
        const { status, stdout, stderr } = run(...args)
        assert.deepEqual([status, stdout, stderr], [1, "", `${from}: no design system made with Claude (${missing})\n`])
      }
      assert.ok(!existsSync(first))
    })
})

describe("inspect", () => {
  test("a first import: every point is new, with the sections and the files the script does not convert", () => {
    const { points, ...rest } = inspect()
    assert.deepEqual(rest, { name: "Harbor", version: 1, same: false, sections: TEXTS, generated: GENERATED })
    assert.ok(points.every(({ state }: { state: string }) => state === "new"))
    const keys = points.map(({ key }: { key: string }) => key)
    for (const key of ["token color.action", "token shadow", "token type.style.type-body", "component Button", "component Notice", "file components/bundle.css", "file fonts/Harbor-Latin.woff2", ...TEXTS, ...GENERATED]) assert.ok(keys.includes(key), key)
    assert.ok(!keys.includes("component Cover"))
  })

  test("each state is told apart", () => {
    imported()
    assert.deepEqual([inspect("--last", first).same, changes("--last", first)], [true, {}])

    swap(from, "tokens.json", "#1f5fa8", "#111111")
    swap(from, "README.md", "Short sentences.", "Long ones.")
    swap(from, "tokens.json", '"64ch"', '"70ch"')
    swap(first, "tokens.json", '"$value": 64,', '"$value": 50,')
    put(first, "components/bundle.css", "/* ours */\n")
    rmSync(join(from, "components/Button"), { recursive: true })
    rmSync(join(from, "components/Notice"), { recursive: true })
    put(first, "components/Notice/README.md", "Ours.\n")
    put(from, "fonts/More.woff2", "more")

    assert.deepEqual(changes("--last", first), {
      "token color.action": "changed in the export",
      "token size.measure": "changed in both",
      "component Button": "removed in the export",
      "component Notice": "removed in the export, changed in the constitution",
      "file components/bundle.css": "changed in the constitution",
      "file fonts/More.woff2": "new",
      "README.md#Voice": "changed in the export",
    })
  })

  test("another name is another design system", () => {
    imported()
    swap(from, "tokens.json", '"name": "Harbor"', '"name": "Quay"')
    assert.equal(inspect("--last", first).same, false)
  })
})

describe("convert", () => {
  test("tokens, components, CSS and fonts are taken over; it is complete and holds no generated file", () => {
    ok("convert", from, first)
    assert.deepEqual(Object.keys(snapshot(first)), [
      "DESIGN.md", "components/Button/README.md", "components/Button/preview.html", "components/Notice/README.md", "components/Notice/preview.html", "components/bundle.css", "fonts/Harbor-Latin.woff2", "import.json", "tokens.json",
    ])
    assert.equal(read(first, "DESIGN.md"), "# Design system\n\nComplete.\n")
    assert.equal(read(first, "components/Button/README.md"), read(from, "components/Button/README.md"))
  })

  test("again without a change: byte for byte the same, before and after finish", () => {
    ok("convert", from, first)
    ok("convert", from, second, "--last", first)
    assert.deepEqual(snapshot(second), snapshot(first))

    imported()
    ok("convert", from, second, "--last", first)
    assert.deepEqual(snapshot(second), snapshot(first))
  })

  test("one colour changed in the constitution and another in the export: both stay, without a question", () => {
    imported()
    swap(first, "tokens.json", '"hex": "#0a1e32"', '"hex": "#0b1e32"')
    swap(from, "tokens.json", "#1f5fa8", "#111111")

    ok("convert", from, second, "--last", first)

    assert.equal(day(second, "action"), "#111111")
    assert.ok(read(second, "tokens.json").includes("#0b1e32"))
    assert.equal(read(second, "DESIGN.md"), PROSE)
  })

  test("the same colour in both: the question names both values, and nothing is written", () => {
    imported()
    swap(first, "tokens.json", '"$value": {\n        "colorSpace": "srgb",\n        "components": [\n          0.1216,', '"$value": {\n        "colorSpace": "srgb",\n        "components": [\n          1,')
    swap(from, "tokens.json", "#1f5fa8", "#111111")

    const { status, stdout } = run("convert", from, second, "--last", first)
    assert.deepEqual([status, stdout], [1, "changed in both: token color.action: #ff5fa8 / #111111\n"])
    assert.ok(!existsSync(second))

    const take = (side: string) => {
      put(root, "take.json", JSON.stringify({ "token color.action": side }))
      ok("convert", from, second, "--last", first, "--take", join(root, "take.json"))
      return day(second, "action")
    }
    assert.equal(take("export"), "#111111")
    assert.equal(take("constitution"), "#ff5fa8")
  })

  test("what the PM changed is asked about at every later import, not overwritten after the first", () => {
    imported()
    put(first, "components/bundle.css", "/* ours */\n")
    put(from, "fonts/More.woff2", "more")
    ok("convert", from, second, "--last", first)
    ok("finish", from, second, mapFile(), "--level", dirname(first))
    ok("finish", from, second, mapFile(), "--level", dirname(first))
    assert.deepEqual(changes("--last", second, "--level", dirname(first)), { "file components/bundle.css": "changed in the constitution" })

    put(from, "components/bundle.css", "/* theirs */\n")
    const { status, stdout } = run("convert", from, first, "--last", second, "--level", dirname(first))
    assert.deepEqual([status, stdout], [1, `changed in both: file components/bundle.css: ${join(second, "components/bundle.css")} / ${join(from, "components/bundle.css")}\n`])
  })

  test("a component removed in the export is gone, one changed in the constitution too is asked about", () => {
    imported()
    rmSync(join(from, "components/Button"), { recursive: true })
    ok("convert", from, second, "--last", first)
    assert.ok(!existsSync(join(second, "components/Button")))
    assert.ok(existsSync(join(second, "components/Notice")))

    put(first, "components/Button/README.md", "Ours.\n")
    const { status, stdout } = run("convert", from, second, "--last", first)
    assert.equal(status, 1)
    assert.match(stdout, /^removed in the export, changed in the constitution: component Button: /)
    ok("convert", from, second, "--last", first, "--take", '{"component Button":"constitution"}')
    assert.equal(read(second, "components/Button/README.md"), "Ours.\n")
  })

  test("what the PM removed from the constitution does not come back", () => {
    imported()
    rmSync(join(first, "components/Notice"), { recursive: true })
    ok("convert", from, second, "--last", first)
    assert.ok(!existsSync(join(second, "components/Notice")))
  })

  test("a different design system, without --last: nothing of the old look is left", () => {
    imported()
    put(from, "tokens.json", JSON.stringify({ name: "Quay", version: 1, color: { tokens: [{ name: "main", value: "#abcdef" }] } }))
    put(from, "manifest.json", '{"components":[{"name":"Card"}]}')
    put(from, "components/Card/README.md", "A card.\n")
    rmSync(join(from, "fonts"), { recursive: true })

    ok("convert", from, first)

    assert.deepEqual(tokensIn(read(first, "tokens.json")).map(({ path }) => path), ["color.main"])
    assert.deepEqual(readdirSync(join(first, "components")).sort(), ["Card", "bundle.css"])
    assert.equal(read(first, "DESIGN.md"), "# Design system\n\nComplete.\n")
    assert.ok(!existsSync(join(first, "fonts")))
  })

  test("a first import keeps what was made entry by entry, and asks where one contradicts it", () => {
    put(first, "DESIGN.md", "# Design system\n\n## Icons\nNever a sad one.\n")
    put(first, "tokens.json", '{"color":{"action":{"$type":"color","$value":"lightgreen"},"own":{"$type":"color","$value":"red"}}}')

    const { status, stdout } = run("convert", from, second, "--last", first)
    assert.deepEqual([status, stdout], [1, "changed in both: token color.action: lightgreen, night lightgreen / #1f5fa8, night #9cc4f0\n"])

    ok("convert", from, second, "--last", first, "--take", '{"token color.action":"constitution"}')
    assert.equal(read(second, "DESIGN.md"), "# Design system\n\nComplete.\n\n## Icons\nNever a sad one.\n")
    assert.deepEqual([day(second, "action"), day(second, "own"), day(second, "space-1")], ["lightgreen", "red", "4px"])
  })

  test("a target that holds something else is not touched", () => {
    put(root, "code/index.ts", "x")
    const { status, stderr } = run("convert", from, join(root, "code"))
    assert.equal(status, 2)
    assert.match(stderr, /holds something else \(index\.ts\)/)
    assert.deepEqual(snapshot(join(root, "code")), { "index.ts": "x" })
  })
})

describe("finish", () => {
  test("each section and file the map lacks is named, and nothing is written", () => {
    ok("convert", from, first)
    put(first, "DESIGN.md", PROSE)
    const before = snapshot(first)
    const { "README.md#Voice": _, "tokens.css": __, ...rest } = MAP
    const { status, stdout } = run("finish", from, first, mapFile(rest))
    assert.deepEqual([status, stdout], [1, "missing: README.md#Voice\nmissing: tokens.css\n"])
    assert.deepEqual(snapshot(first), before)
  })

  test("an answer that says nothing is missing too; a place that is not in the design system is named", () => {
    ok("convert", from, first)
    const { status, stdout } = run("finish", from, first, mapFile({ ...MAP, "tokens.css": { leftOut: "" }, "api/tokens.md": { to: [] } }))
    assert.deepEqual([status, stdout], [1, ["missing: api/tokens.md", "missing: tokens.css", "not there: design-system/section Overview", "not there: design-system/section Colors", "not there: design-system/section Voice and tone", "not there: interaction-principles/Name the action", ""].join("\n")])
  })

  test("with a full map it writes import.json and lists what was left out", () => {
    imported()
    const { name, version, points } = JSON.parse(read(first, "import.json"))
    assert.deepEqual([name, version], ["Harbor", 1])
    assert.match(points["token color.action"].source, /^\w{12}$/)
    assert.equal(points["token color.action"].written, points["token color.action"].source)
    assert.deepEqual(points["README.md#Colour"].to, MAP["README.md#Colour"].to)
    assert.equal(points["tokens.css"].leftOut, "made from tokens.json")
    assert.match(ok("finish", from, first, mapFile()), /^left out: tokens\.css: made from tokens\.json$/m)
  })

  test("a place in another constitution part that is not there is named too", () => {
    imported()
    const before = snapshot(first)
    const { status, stdout } = run("finish", from, first, mapFile({ ...MAP, "api/tokens.md": { to: ["interaction-principles/Does not exist"] } }))
    assert.deepEqual([status, stdout], [1, "not there: interaction-principles/Does not exist\n"])
    assert.deepEqual(snapshot(first), before)
  })

  test("a converted point that is absent is named, and does not come back without a question", () => {
    ok("convert", from, first)
    put(first, "DESIGN.md", PROSE)
    put(dirname(first), "INTERACTION_PRINCIPLES.md", PRINCIPLE)
    rmSync(join(first, "components/Notice"), { recursive: true })
    rmSync(join(first, "fonts"), { recursive: true })
    const printed = ok("finish", from, first, mapFile())
    assert.deepEqual(printed.match(/^absent: .+$/gm), ["absent: component Notice", "absent: file fonts/Harbor-Latin.woff2"])
    assert.equal(JSON.parse(read(first, "import.json")).points["component Notice"].written, null)
    assert.deepEqual(changes("--last", first), { "component Notice": "changed in the constitution", "file fonts/Harbor-Latin.woff2": "changed in the constitution" })

    ok("convert", from, second, "--last", first)
    assert.deepEqual(snapshot(second), snapshot(first))
    put(from, "components/Notice/README.md", "New.\n")
    const { status, stdout } = run("convert", from, second, "--last", first)
    assert.deepEqual([status, stdout], [1, `changed in both: component Notice: (removed) / ${join(from, "components/Notice")}\n`])

    // back in the folder: no longer absent
    cpSync(join(from, "components/Notice"), join(first, "components/Notice"), { recursive: true })
    cpSync(join(from, "fonts"), join(first, "fonts"), { recursive: true })
    assert.doesNotMatch(ok("finish", from, first, mapFile()), /absent/)
    assert.deepEqual(changes("--last", first), {})
  })

  for (const isExportChanged of [false, true])
    test(`the PM's own version of a point that was absent is never overwritten without a question (${isExportChanged ? "after --take constitution" : "after an unchanged export"})`, () => {
      ok("convert", from, first)
      put(first, "DESIGN.md", PROSE)
      put(dirname(first), "INTERACTION_PRINCIPLES.md", PRINCIPLE)
      rmSync(join(first, "components/Notice"), { recursive: true })
      ok("finish", from, first, mapFile())
      put(first, "components/Notice/README.md", "The PM's own.\n")

      if (isExportChanged) put(from, "components/Notice/README.md", "Second.\n")
      ok("convert", from, second, "--last", first, ...(isExportChanged ? ["--take", '{"component Notice":"constitution"}'] : []))
      ok("finish", from, second, mapFile(), "--level", dirname(first))
      ok("finish", from, second, mapFile(), "--level", dirname(first))
      assert.deepEqual(changes("--last", second, "--level", dirname(first)), { "component Notice": "changed in the constitution" })

      put(from, "components/Notice/README.md", "Third.\n")
      const { status, stdout } = run("convert", from, join(root, "third", "design-system"), "--last", second, "--level", dirname(first))
      assert.equal(status, 1)
      assert.match(stdout, /^changed in both: component Notice: /)
    })

  test("a change of the export between convert and finish is not noted as taken over", () => {
    ok("convert", from, first)
    put(first, "DESIGN.md", PROSE)
    put(dirname(first), "INTERACTION_PRINCIPLES.md", PRINCIPLE)
    put(from, "components/bundle.css", "/* newer */\n")
    swap(from, "README.md", "only actions have a colour", "nothing has a colour")
    ok("finish", from, first, mapFile())
    assert.deepEqual(changes("--last", first), { "file components/bundle.css": "changed in the export", "README.md#Colour": "changed in the export" })
  })

  test("without a finish, what differs from the export is asked about", () => {
    ok("convert", from, first)
    put(first, "components/bundle.css", "/* ours */\n")
    put(from, "components/bundle.css", "/* newer */\n")
    assert.equal(changes("--last", first)["file components/bundle.css"], "changed in both")
  })

  test("each record of a point means one state", () => {
    imported()
    const key = "file components/bundle.css"
    const record = JSON.parse(read(first, "import.json"))
    const old = record.points[key].source
    const was = "0123456789ab"
    /** The state with this record; `here` and `there` are the texts now, undefined for the imported one, null for none. */
    const state = (noted: object | undefined, here?: string | null, there?: string | null) => {
      for (const [dir, text] of [[first, here], [from, there]] as const) {
        if (text === null) rmSync(join(dir, "components/bundle.css"), { force: true })
        else put(dir, "components/bundle.css", text ?? read(FIXTURE, "components/bundle.css"))
      }
      put(first, "import.json", JSON.stringify({ ...record, points: { ...record.points, [key]: noted } }))
      return inspect("--last", first).points.find((point: { key: string }) => point.key === key)?.state
    }
    const table: [object | undefined, (string | null | undefined)?, (string | null | undefined)?, string?][] = [
      [undefined, null, undefined, "new"],
      [undefined, undefined, undefined, "unchanged"],
      [undefined, "ours", undefined, "changed in both"],
      [{ source: old }, undefined, "new", "changed in the export"],
      [{ source: old }, "ours", undefined, "changed in the constitution"],
      [{ source: old, written: old }, undefined, undefined, "unchanged"],
      [{ source: old, written: old }, undefined, "new", "changed in the export"],
      [{ source: old, written: old }, "ours", "new", "changed in both"],
      [{ source: old, written: old }, "same", "same", "unchanged"],
      [{ source: old, written: old }, null, undefined, "changed in the constitution"],
      [{ source: old, written: old }, null, "new", "changed in both"],
      [{ source: old, written: old }, undefined, null, "removed in the export"],
      [{ source: old, written: was, kept: true }, "ours", undefined, "changed in the constitution"],
      [{ source: old, written: was, kept: true }, "ours", null, "removed in the export, changed in the constitution"],
      [{ source: old, written: null, kept: true }, null, undefined, "changed in the constitution"],
      [{ source: old, written: null, kept: true }, null, "new", "changed in both"],
      [{ source: old, written: null, kept: true }, "ours", "new", "changed in both"],
      [{ source: old, written: null, kept: true }, null, null, "unchanged"],
    ]
    assert.deepEqual(table.map(([noted, here, there]) => state(noted, here, there)), table.map((row) => row[3]))
  })

  describe("a second import, with only the changed principles in the feature folder", () => {
    const LEVEL = () => join(root, "docs", "constitution")
    const look = () => join(LEVEL(), "design-system")
    const second = () => join(root, "F-2", "design-system")
    /** The first import merged, a second one finished and merged, its principles as given. */
    function twice(principles?: string): void {
      imported()
      cpSync(dirname(first), LEVEL(), { recursive: true })
      ok("convert", from, second(), "--last", look())
      if (principles) put(dirname(second()), "INTERACTION_PRINCIPLES.md", principles)
      ok("finish", from, second(), mapFile(), "--level", LEVEL())
      cpSync(second(), look(), { recursive: true })
      if (principles) put(LEVEL(), "INTERACTION_PRINCIPLES.md", principles)
    }

    test("nothing changed, and only the export changed", () => {
      twice()
      assert.deepEqual(changes("--last", look()), {})
      swap(from, "README.md", "Short sentences.", "Long ones.")
      assert.deepEqual(changes("--last", look()), { "README.md#Voice": "changed in the export" })
    })

    test("the feature's own text of a principle counts over the level's", () => {
      twice(PRINCIPLE.replace("names its action", "says what it does"))
      assert.deepEqual(changes("--last", look()), {})
    })

    test("a principle the PM removed is asked about when its section changes, also after one more import", () => {
      twice()
      rmSync(join(LEVEL(), "INTERACTION_PRINCIPLES.md"))
      const third = join(root, "F-3", "design-system")
      ok("convert", from, third, "--last", look())
      ok("finish", from, third, mapFile(), "--level", LEVEL())
      for (const last of [look(), third]) {
        assert.deepEqual(changes("--last", last, "--level", LEVEL()), { "README.md#Voice": "changed in the constitution" })
      }
      swap(from, "README.md", "Short sentences.", "Long ones.")
      for (const last of [look(), third]) assert.deepEqual(changes("--last", last, "--level", LEVEL()), { "README.md#Voice": "changed in both" })
    })

    test("a principle this feature removes is not there", () => {
      imported()
      cpSync(dirname(first), LEVEL(), { recursive: true })
      ok("convert", from, second(), "--last", look())
      put(dirname(second()), "INTERACTION_PRINCIPLES.md", "removed: **Name the action**\n")
      const { status, stdout } = run("finish", from, second(), mapFile(), "--level", LEVEL())
      assert.deepEqual([status, stdout], [1, "not there: interaction-principles/Name the action\n"])
    })
  })

  test("a component whose interaction rules moved out counts as unchanged", () => {
    ok("convert", from, first)
    put(first, "DESIGN.md", PROSE)
    put(dirname(first), "INTERACTION_PRINCIPLES.md", PRINCIPLE)
    put(first, "components/Notice/README.md", "Says what happened.\n")
    ok("finish", from, first, mapFile())
    assert.deepEqual(changes("--last", first), {})
  })
})

test("a wrong call prints the usage", () => {
  for (const args of [[], ["inspect"], ["convert", from], ["finish", from, first], ["inspect", from, "--last"], ["convert", from, first, "--take", '{"token color.action":"both"}'], ["other", from]]) {
    const { status, stderr } = run(...args)
    assert.equal(status, 2, args.join(" "))
    assert.match(stderr, /^Usage/)
  }
})

// A real export is large and can be private, so this test takes one of your own: the folder of a complete design system.
const EXPORT = process.env.PRODUCT_PIPELINE_DESIGN_EXPORT
test("a complete design system of your own loses nothing", { skip: EXPORT ? false : "PRODUCT_PIPELINE_DESIGN_EXPORT names no folder" }, () => {
  ok("convert", EXPORT!, first)
  const source = JSON.parse(read(EXPORT!, "tokens.json"))
  const tokens = JSON.parse(read(first, "tokens.json"))
  // each note the export holds is a description of the converted tokens
  const notes = [...read(EXPORT!, "tokens.json").matchAll(/"(?:usage|note)": ("(?:[^"\\]|\\.)*")/g)].map(([, text]) => JSON.parse(text))
  const held = new Set(tokensIn(read(first, "tokens.json")).map(({ token }) => (token as { $description?: string }).$description))
  assert.deepEqual(notes.filter((note) => !held.has(note)), [])
  // without themes neither side has any
  assert.deepEqual(tokens.color?.$extensions?.[OWN]?.themes, source.color?.themes)
  const { components } = JSON.parse(read(EXPORT!, "manifest.json"))
  assert.deepEqual(components.map(({ name }: { name: string }) => name).filter((name: string) => !existsSync(join(first, "components", name))), [])
  const css = read(EXPORT!, "tokens.css")
  assert.equal(tokensCss(tokens), css.slice(css.indexOf("\n") + 1))
})

test("a global design system is compared only when its folder is up to date", () => {
  const text = readFileSync(join(ROOT, "references/design-import.md"), "utf8")
  assert.match(text.split("## 2.")[0], /for all products[^\n]*`not updated:`[^\n]*global constitution/i)
})
