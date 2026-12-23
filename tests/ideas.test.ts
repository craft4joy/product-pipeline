import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { afterEach, beforeEach, describe, test } from "node:test"
import { parseIdea, parseIdeaId, renderIdea } from "../scripts/idea-file.ts"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "ideas.ts")
const SAMPLE = `# I-12 Notify me when a long step is finished

State: triaged
Date: 2026-12-23
Features: F-17
Size: S
Priority: 1
Product part: Progress and next step
Kind: enhancement
Similar: I-3, I-7

## The PM's words

Notify my remote connection.

## Solution hints

Like upstream.
`

let workspace: string
beforeEach(() => {
  workspace = mkdtempSync(join(tmpdir(), "pp-ideas-"))
})
afterEach(() => rmSync(workspace, { recursive: true, force: true }))

const run = (...args: string[]) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, args[0], workspace, ...args.slice(1)], { encoding: "utf8" })
  return { status, out: stdout.trimEnd(), err: stderr }
}
const file = (id: number) => join(workspace, "ideas", `I-${id}.md`)
const read = (id: number) => readFileSync(file(id), "utf8")
const put = (path: string, text = "") => {
  mkdirSync(dirname(join(workspace, path)), { recursive: true })
  writeFileSync(join(workspace, path), text)
}
/** An idea with these header lines; `triaged` unless they say otherwise. */
const idea = (id: number, lines: Record<string, string> = {}, body = `## The PM's words\n\nWords of ${id}.\n`) => {
  const header = Object.entries({ State: "triaged", Date: "2026-12-01", ...lines }).map(([name, value]) => `${name}: ${value}`)
  put(`ideas/I-${id}.md`, `# I-${id} Title ${id}\n\n${header.join("\n")}\n\n${body}`)
}
/** The IDs a list shows, in order. */
const ids = (...args: string[]) => [...run("list", ...args).out.matchAll(/^I-(\d+) /gm)].map((match) => Number(match[1]))

describe("the file of an idea", () => {
  test("an idea survives reading and writing unchanged", () => {
    assert.equal(renderIdea(parseIdea(SAMPLE, 12)), SAMPLE)
  })

  test("a line without a value is left out", () => {
    const text = renderIdea({ ...parseIdea(SAMPLE, 12), priority: "", features: [] })

    assert.doesNotMatch(text, /Priority:|Features:/)
  })

  test("the PM can type an ID in each form", () => {
    for (const text of ["I-12", "i12", "I12", "idea 12", "Idea-012", "12"]) assert.equal(parseIdeaId(text), 12, text)
    for (const text of ["F-12", "f12", "idea", "", "0"]) assert.equal(parseIdeaId(text), undefined, text)
  })
})

describe("the next ID", () => {
  test("is one more than any idea had, also after the newest was deleted", () => {
    idea(1)
    idea(2)

    assert.equal(run("next").out, "I-3")
    assert.equal(run("next").out, "I-4") // no file I-3 was written
  })

  test("without last-id it still passes every idea in the backlog and in the feature folders", () => {
    idea(2)
    put("features/open/F-1/ideas/I-5.md")
    put("features/closed/F-2/ideas/I-7.md")

    assert.equal(run("next").out, "I-8")
  })

  test("the first idea creates the folder", () => {
    assert.equal(run("next").out, "I-1")
    assert.ok(existsSync(join(workspace, "ideas")))
  })
})

describe("the overview", () => {
  test("without a selection: triaged ideas by priority, empty last, then S before M before L, then by ID", () => {
    idea(1, { Size: "S" })
    idea(2, { Size: "L", Priority: "2" })
    idea(3, { Size: "S", Priority: "2" })
    idea(4, { Size: "M", Priority: "2" })
    idea(5, { Size: "L", Priority: "1" })
    idea(6, { Size: "S", Priority: "3" })
    idea(7, { State: "new" })
    idea(10, { Size: "S", Priority: "2" })

    assert.deepEqual(ids(), [5, 3, 10, 4, 2, 6, 1])
  })

  test("without a selection it ends with the number of new ideas", () => {
    idea(1)
    assert.doesNotMatch(run("list").out, /triage\./)
    idea(2, { State: "new" })
    assert.match(run("list").out, /\n1 new idea waits for triage\.$/)
    idea(3, { State: "new" })
    assert.match(run("list").out, /\n2 new ideas wait for triage\.$/)
    assert.match(run("list", "--sort", "size").out, /\n2 new ideas wait for triage\.$/)
  })

  test("only new ideas: it says that none is triaged", () => {
    idea(1, { State: "new" })

    assert.match(run("list").out, /^No triaged ideas\.\n\n1 new idea waits for triage\.$/)
  })

  test("the ideas from F-16 are exactly those that name F-16, in both states", () => {
    idea(1, { Features: "F-16" })
    idea(2, { Features: "F-160" })
    idea(3, { Features: "F-15, F-16", State: "new" })
    idea(4)

    for (const text of ["F-16", "f16", "16"]) assert.deepEqual(ids("--feature", text), [1, 3], text)
    assert.deepEqual(ids("--feature", "none"), [4])
  })

  test("each selection holds, and two together both hold", () => {
    idea(1, { Size: "S", Priority: "1", "Product part": "Spec generation", Kind: "bug" })
    idea(2, { Size: "M", "Product part": "Spec generation", Kind: "enhancement" })
    idea(3, { State: "new" })

    assert.deepEqual(ids("--size", "s"), [1])
    assert.deepEqual(ids("--size", "S,M"), [1, 2])
    assert.deepEqual(ids("--priority", "1"), [1])
    assert.deepEqual(ids("--priority", "none"), [2, 3])
    assert.deepEqual(ids("--part", "spec GENERATION"), [1, 2])
    assert.deepEqual(ids("--part", "spec generation", "--kind", "bug"), [1])
    idea(4, { "Product part": "Search, find" })
    assert.deepEqual(ids("--part", "search, find"), [4])
    assert.deepEqual(ids("--state", "new"), [3])
    assert.deepEqual(ids("--state", "all").toSorted(), [1, 2, 3, 4])
  })

  test("the PM's order counts, empty values come last, equal ones go by ID", () => {
    idea(1)
    idea(2, { Size: "L" })
    idea(3, { Size: "S", Date: "2026-12-03" })
    idea(12, { Size: "S", Date: "2026-12-02" })

    assert.deepEqual(ids("--sort", "size"), [3, 12, 2, 1])
    assert.deepEqual(ids("--sort", "size,date"), [12, 3, 2, 1])
    assert.deepEqual(ids("--sort", "id"), [1, 2, 3, 12])
  })

  test("the same question twice gives the same output", () => {
    for (const id of [3, 1, 2]) idea(id, { Size: "S" })

    assert.equal(run("list", "--sort", "size").out, run("list", "--sort", "size").out)
  })

  test("ideas linked to the named ones are listed without the named ones", () => {
    idea(1, { Similar: "I-2, I-3" })
    idea(2, { Similar: "I-1" })
    idea(3, { Similar: "I-1", State: "new" })
    idea(4)

    assert.deepEqual(ids("--similar-to", "1,i2"), [3])
  })

  test("each line has ID and title", () => {
    put("ideas/I-12.md", SAMPLE)
    idea(13, { State: "new", Features: "F-17" })

    assert.deepEqual(run("list", "--state", "all").out.split("\n"), [
      "I-12 Notify me when a long step is finished — priority 1, S, Progress and next step, enhancement, from F-17",
      "I-13 Title 13 — new, from F-17",
    ])
  })

  test("an empty backlog and a selection without a match are one line, exit 0", () => {
    assert.deepEqual([run("list").status, run("list").out], [0, "The idea backlog is empty."])
    idea(1)
    assert.deepEqual([run("list", "--size", "L").status, run("list", "--size", "L").out], [0, "No idea matches."])
  })

  test("an unknown option, order or value is refused with the usage, exit 2", () => {
    idea(1)
    for (const args of [["--colour", "red"], ["--sort", "colour"], ["--state", "done"], ["--size", "XL"], ["--priority"], ["--similar-to", "x"]]) {
      const { status, err } = run("list", ...args)
      assert.equal(status, 2, args.join(" "))
      assert.match(err, /Usage: node/)
    }
  })

  test("an idea edited by hand is still listed", () => {
    put("ideas/I-1.md", "# I-1 By hand\r\n\r\nSize: XL\r\nPriority: 1\r\nOwner: x\r\n\r\nNo heading here.\r\n")
    put("ideas/I-2.md", "just words")
    idea(3, { Size: "L", Priority: "1" })

    assert.match(run("list").out, /2 new ideas wait/)
    assert.deepEqual(ids("--state", "all"), [3, 1, 2])
    assert.match(run("list", "--state", "all").out, /^I-1 By hand — new, priority 1, XL$/m)
    assert.match(run("list", "--state", "all").out, /^I-2 \(no title\) — new$/m)
  })

  test("a file in ideas/ that is no idea is ignored", () => {
    put("ideas/last-id", "4\n")
    put("ideas/notes.md", "# Notes")

    assert.equal(run("list").out, "The idea backlog is empty.")
  })
})
