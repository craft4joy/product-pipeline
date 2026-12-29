import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { beforeEach, describe, test } from "node:test"
import { parseChange } from "../scripts/change.ts"
import { mergeChange } from "../scripts/merge-change.ts"
import { readRecord, withoutFeature } from "../scripts/merge-record.ts"
import { type Behaviour, readTree } from "../scripts/tree.ts"

const FIXTURES = join(import.meta.dirname, "fixtures")
const SAMPLE = join(FIXTURES, "tree", "docs", "behaviour")
const TEXT = readFileSync(join(FIXTURES, "feature", "change.md"), "utf8")
const CHANGE = parseChange(TEXT)
const SPEC_3 = "The rendered spec lists the directions considered and rejected, each with why."
const SPEC_1 = "The spec is generated from the feature folder alone, never from the chat, also in a new session."

let dir: string
let feature: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "pp-tree-"))
  cpSync(SAMPLE, dir, { recursive: true })
  feature = mkdtempSync(join(tmpdir(), "pp-feature-"))
  cpSync(join(FIXTURES, "feature"), feature, { recursive: true })
})

function snapshot(folder: string): Record<string, string> {
  return Object.fromEntries(readdirSync(folder).sort().map((name) => [name, readFileSync(join(folder, name), "utf8")]))
}

/** The fixture's change with one text replaced. */
function changed(from: string | RegExp, to: string) {
  const text = TEXT.replace(from, to)
  assert.notEqual(text, TEXT)
  return parseChange(text)
}

/** Changes a document as another feature or the knowledge scan would. */
function edit(file: string, from: string, to: string): void {
  const text = readFileSync(join(dir, file), "utf8")
  assert.ok(text.includes(from), `${file} holds '${from}'`)
  writeFileSync(join(dir, file), text.replace(from, to))
}

const behaviour = (id: string): Behaviour | undefined => readTree(dir).flatMap((doc) => doc.behaviours).find((b) => b.id === id)
const run = (script: string) => spawnSync(process.execPath, [join(import.meta.dirname, "..", "scripts", script), feature, dir], { encoding: "utf8" })
const idsOf = (code: string) => readTree(dir).find((doc) => doc.code === code)?.behaviours.map((b) => b.id)
const otherFeature = (text: string) => mergeChange(parseChange(`# Change: other\n\n${text}`), dir)

describe("merge a feature's change again", () => {
  test("a second merge without a change in between changes no file", () => {
    mergeChange(CHANGE, dir, feature)
    const before = snapshot(dir)
    const record = snapshot(feature)

    mergeChange(CHANGE, dir, feature)

    assert.deepEqual(snapshot(dir), before)
    assert.deepEqual(snapshot(feature), record)
  })

  test("a changed text replaces the one merged before", () => {
    mergeChange(CHANGE, dir, feature)

    mergeChange(changed(/The rendered spec lists[\s\S]*?chosen\./, "New text."), dir, feature)

    assert.deepEqual(behaviour("SPEC-3")?.body, ["New text."])
    assert.deepEqual(idsOf("SPEC"), ["SPEC-1", "SPEC-2", "SPEC-3"])
  })

  describe("onto the base branch's docs tree, after a conflict in it", () => {
    /** This feature was merged on its branch; then the tree is the base branch's, with another feature's change. */
    function conflictWith(other: string) {
      mergeChange(CHANGE, dir, feature)
      rmSync(dir, { recursive: true })
      cpSync(SAMPLE, dir, { recursive: true })
      otherFeature(other)
    }

    test("both features' changes of one document stand in it, each once", () => {
      conflictWith("## MODIFIED\n\n### SPEC-2 Never edited by hand\nTheir text.\n")

      assert.deepEqual(mergeChange(CHANGE, dir, feature), { skipped: [], replaced: [] })
      assert.deepEqual(idsOf("SPEC"), ["SPEC-1", "SPEC-2", "SPEC-3"])
      assert.deepEqual(behaviour("SPEC-2")?.body, ["Their text."])
      assert.equal(behaviour("SPEC-1")?.body[0], SPEC_1)
      assert.equal(behaviour("SPEC-3")?.body[0], SPEC_3)
    })

    test("a behaviour both added under one ID is reported, and comes in under the next one", () => {
      conflictWith("## ADDED\n\n### SPEC-3 Theirs\nTheir text.\n")

      assert.deepEqual(mergeChange(CHANGE, dir, feature).skipped.map((item) => item.id), ["SPEC-3"])
      mergeChange(changed("### SPEC-3", "### SPEC-4"), dir, feature)

      assert.deepEqual(behaviour("SPEC-3")?.body, ["Their text."])
      assert.equal(behaviour("SPEC-4")?.body[0], SPEC_3)
    })

    test("a behaviour both changed is reported, and takes the text that joins them", () => {
      conflictWith("## MODIFIED\n\n### SPEC-1 Theirs\nTheir text.\n")

      assert.deepEqual(mergeChange(CHANGE, dir, feature).skipped.map((item) => item.id), ["SPEC-1"])
      mergeChange(changed(SPEC_1, "Both texts."), dir, feature)

      assert.equal(behaviour("SPEC-1")?.body[0], "Both texts.")
    })
  })

  test("a behaviour added and dropped again is gone, not retired, and an empty new document is deleted", () => {
    mergeChange(CHANGE, dir, feature)

    mergeChange(changed(/### REV-1[\s\S]*?(?=## MODIFIED)/, ""), dir, feature)

    assert.equal(existsSync(join(dir, "ai-review.md")), false)
    assert.doesNotMatch(Object.values(snapshot(dir)).join("\n"), /REV-1/)
  })

  test("a modification that was dropped gives the text before back", () => {
    mergeChange(CHANGE, dir, feature)
    const before = readTree(SAMPLE).flatMap((doc) => doc.behaviours).find((b) => b.id === "SPEC-1")

    mergeChange(changed(/## MODIFIED[\s\S]*?(?=## REMOVED)/, ""), dir, feature)

    assert.deepEqual(behaviour("SPEC-1"), before)
    assert.deepEqual(idsOf("SPEC"), ["SPEC-1", "SPEC-2", "SPEC-3"])
  })

  test("a removal that was dropped comes back at its old place and is no longer retired", () => {
    mergeChange(CHANGE, dir, feature)
    otherFeature("## ADDED\n\n### FOLD-3 Another\nText.\n")

    mergeChange(changed(/## REMOVED[\s\S]*$/, ""), dir, feature)

    assert.deepEqual(idsOf("FOLD"), ["FOLD-1", "FOLD-2", "FOLD-3"])
    assert.deepEqual(readTree(dir).find((doc) => doc.code === "FOLD")?.retired, [])
  })

  test("an entry followed since the first merge stays, unless the change removes it", () => {
    mergeChange(CHANGE, dir, feature)
    edit("spec-generation.md", "Added value: devs see why the direction was chosen.", "Added value: devs see why the direction was chosen.\nFollows: Folder first")
    const followed = snapshot(dir)

    mergeChange(CHANGE, dir, feature)
    assert.deepEqual(snapshot(dir), followed)
    mergeChange(CHANGE, dir, feature)
    assert.deepEqual(snapshot(dir), followed)

    mergeChange(changed(SPEC_3, "New text."), dir, feature)
    assert.equal(behaviour("SPEC-3")?.body[0], "New text.")
    assert.equal(behaviour("SPEC-3")?.body.at(-1), "Follows: Folder first")

    mergeChange(changed(SPEC_3, "New text.\nRemoves: Follows: Folder first"), dir, feature)
    assert.doesNotMatch(behaviour("SPEC-3")!.body.join("\n"), /Follows/)
  })

  for (const line of ["Follows: Taken over, unless a change adds value", "Follows: Folder first, Taken over, unless a change adds value"])
    test(`'${line}', added after the first merge, stays one unchanged line`, () => {
      mergeChange(CHANGE, dir, feature)
      edit("spec-generation.md", "Added value: devs see why the direction was chosen.", `Added value: devs see why the direction was chosen.\n${line}`)
      const newText = changed(SPEC_3, "New text.")

      mergeChange(newText, dir, feature)
      assert.deepEqual(behaviour("SPEC-3")?.body.filter((other) => other.startsWith("Follows: ")), [line])

      const before = [snapshot(dir), snapshot(feature)]
      mergeChange(newText, dir, feature)
      assert.deepEqual([snapshot(dir), snapshot(feature)], before)
    })

  test("an entry followed since the first merge stays when the modification is dropped, before the exceptions", () => {
    edit("spec-generation.md", "Added value: a new session can pick up any feature.", "Exception: not for drafts")
    const change = changed("only in the chat.\n", "only in the chat.\nException: not for drafts\n")
    mergeChange(change, dir, feature)
    edit("spec-generation.md", "Exception: not for drafts", "Follows: Folder first\nException: not for drafts")

    mergeChange(changed(/## MODIFIED[\s\S]*?(?=## REMOVED)/, ""), dir, feature)

    assert.deepEqual(behaviour("SPEC-1")?.body, [
      "The spec is generated from the feature folder alone, never from the chat.",
      "Reason: the broad picture got lost when it lived only in the chat.",
      "Follows: Folder first",
      "Exception: not for drafts",
    ])
  })

  test("an entry the change itself named and names no longer is gone", () => {
    mergeChange(changed(SPEC_3, `${SPEC_3}\nFollows: Folder first`), dir, feature)

    mergeChange(CHANGE, dir, feature)

    assert.doesNotMatch(behaviour("SPEC-3")!.body.join("\n"), /Follows/)
  })

  test("a behaviour of another feature merged in between stays", () => {
    mergeChange(CHANGE, dir, feature)
    otherFeature("## ADDED\n\n### SPEC-4 Another\nText.\n")
    const before = snapshot(dir)

    mergeChange(CHANGE, dir, feature)

    assert.deepEqual(behaviour("SPEC-4")?.body, ["Text."])
    assert.deepEqual(snapshot(dir), before)
  })

  test("removals of another feature in the same documents change no order", () => {
    mergeChange(CHANGE, dir, feature)
    otherFeature("## ADDED\n\n### SPEC-4 Another\nText.\n\n## REMOVED\n\n### SPEC-2 Never edited by hand\n\n### FOLD-1 One folder per feature\n")
    const before = snapshot(dir)

    mergeChange(CHANGE, dir, feature)

    assert.deepEqual(snapshot(dir), before)
  })

  test("a text another feature changed since stays when this feature's item is unchanged", () => {
    mergeChange(CHANGE, dir, feature)
    edit("spec-generation.md", SPEC_1, "Text of another feature.")
    const before = snapshot(dir)
    const record = snapshot(feature)

    mergeChange(CHANGE, dir, feature)

    assert.deepEqual(snapshot(dir), before)
    assert.deepEqual(snapshot(feature), record)
  })

  test("a behaviour of this feature that another feature removed since stays removed", () => {
    mergeChange(CHANGE, dir, feature)
    otherFeature("## REMOVED\n\n### SPEC-3 Rejected alternatives in the spec\n")
    const before = snapshot(dir)

    mergeChange(CHANGE, dir, feature)

    assert.deepEqual(snapshot(dir), before)
  })

  test("a tree without the feature gets the change, also with a record", () => {
    mergeChange(CHANGE, dir, feature)
    const merged = snapshot(dir)
    dir = mkdtempSync(join(tmpdir(), "pp-tree-"))
    cpSync(SAMPLE, dir, { recursive: true })

    mergeChange(CHANGE, dir, feature)

    assert.deepEqual(snapshot(dir), merged)
  })

  test("of two behaviours with the same ID only this feature's one is replaced", () => {
    mergeChange(CHANGE, dir, feature)
    edit("spec-generation.md", "### SPEC-3 Rejected", "### SPEC-3 Another\nText.\n\n### SPEC-3 Rejected")

    mergeChange(changed("### SPEC-3", "### SPEC-4"), dir, feature)

    const names = readTree(dir).find((doc) => doc.code === "SPEC")?.behaviours.map((b) => `${b.id} ${b.name}`)
    assert.deepEqual(names?.slice(2), ["SPEC-3 Another", "SPEC-4 Rejected alternatives in the spec"])
  })

  test("a change that does not fit leaves the tree and the record as they were", () => {
    mergeChange(CHANGE, dir, feature)
    const before = snapshot(dir)
    const record = snapshot(feature)

    assert.throws(() => mergeChange(changed("### SPEC-1", "### SPEC-9"), dir, feature), /SPEC-9/)

    assert.deepEqual(snapshot(dir), before)
    assert.deepEqual(snapshot(feature), record)
  })

  test("the commands merge twice, and check-change accepts a tree that already holds this feature's change", () => {
    assert.equal(run("merge-change.ts").status, 0)
    assert.ok(existsSync(join(feature, "merge-record.json")))
    const before = snapshot(dir)

    const check = run("check-change.ts")
    assert.equal(check.status, 0, check.stdout + check.stderr)
    assert.equal(run("merge-change.ts").status, 0)
    assert.deepEqual(snapshot(dir), before)
  })

  test("a behaviour another feature changed since is named by the merge and is no problem for check-change", () => {
    mergeChange(CHANGE, dir, feature)
    edit("spec-generation.md", SPEC_3, "Text of another feature.")
    const before = snapshot(dir)

    const check = run("check-change.ts")
    assert.equal(check.status, 0, check.stdout + check.stderr)
    const merge = run("merge-change.ts")
    assert.equal(merge.status, 0, merge.stderr)
    assert.equal(merge.stdout, "kept: SPEC-3 Rejected alternatives in the spec, changed by another feature since\nMerged.\n")
    assert.deepEqual(snapshot(dir), before)
  })

  test("the merge returns the items it skipped, and none when it skipped none", () => {
    assert.deepEqual(mergeChange(CHANGE, dir, feature).skipped, [])
    edit("spec-generation.md", SPEC_1, "Text of another feature.")

    assert.deepEqual(mergeChange(CHANGE, dir, feature).skipped.map((item) => item.id), ["SPEC-1"])
  })

  test("a changed item that replaces another feature's text is named before 'Merged.'", () => {
    assert.equal(run("merge-change.ts").stdout, "Merged.\n")
    edit("spec-generation.md", SPEC_1, "Text of another feature.")
    writeFileSync(join(feature, "change.md"), TEXT.replace(SPEC_1, "New text."))

    const merge = run("merge-change.ts")

    assert.equal(merge.stdout, "replaced: SPEC-1 Generate from the folder, changed by another feature since\nMerged.\n")
    assert.equal(behaviour("SPEC-1")?.body[0], "New text.")
    assert.equal(run("merge-change.ts").stdout, "Merged.\n")
  })

  test("a removal of a behaviour another feature changed since is named too", () => {
    mergeChange(CHANGE, dir, feature)
    edit("spec-generation.md", SPEC_1, "Text of another feature.")

    const result = mergeChange(changed(/## MODIFIED[\s\S]*?## REMOVED\n/, "## REMOVED\n\n### SPEC-1 Generate from the folder\n"), dir, feature)

    assert.deepEqual(result.replaced.map((item) => item.id), ["SPEC-1"])
    assert.equal(behaviour("SPEC-1"), undefined)
  })

  /** As after a git merge that brings the behaviour this feature removed back into the tree. */
  const bringBackRemoved = () => cpSync(join(SAMPLE, "feature-folders.md"), join(dir, "feature-folders.md"))

  test("a removal that takes another feature's text out again is named", () => {
    run("merge-change.ts")
    bringBackRemoved()
    edit("feature-folders.md", "After release the folder moves", "Text of another feature: the folder moves")

    assert.equal(run("merge-change.ts").stdout, "replaced: FOLD-2 Closed after release, changed by another feature since\nMerged.\n")
    assert.equal(behaviour("FOLD-2"), undefined)
  })

  test("a removal of a behaviour that holds the text from before the merge names nothing", () => {
    run("merge-change.ts")
    bringBackRemoved()

    assert.equal(run("merge-change.ts").stdout, "Merged.\n")
    assert.equal(behaviour("FOLD-2"), undefined)
  })

  test("a normal second merge with a changed text names nothing as replaced", () => {
    run("merge-change.ts")
    writeFileSync(join(feature, "change.md"), TEXT.replace(SPEC_1, "New text."))

    assert.equal(run("merge-change.ts").stdout, "Merged.\n")
  })

  test("an ID twice in the change is a problem, also when another feature changed the behaviour since", () => {
    mergeChange(CHANGE, dir, feature)
    edit("spec-generation.md", SPEC_3, "Text of another feature.")

    assert.throws(() => mergeChange(changed("### REV-1", "### SPEC-3 Twice\nText.\n\n### REV-1"), dir, feature), /more than once/)
  })

  test("withoutFeature gives the tree before the merge back", () => {
    mergeChange(CHANGE, dir, feature)

    assert.deepEqual(withoutFeature(readTree(dir), readRecord(feature)), readTree(SAMPLE))
  })

  test("withoutFeature leaves a tree without the change as it is", () => {
    mergeChange(CHANGE, dir, feature)

    assert.deepEqual(withoutFeature(readTree(SAMPLE), readRecord(feature)), readTree(SAMPLE))
  })

  const DROPS_ALL = "# Change: round 2\n\n## ADDED\n\n### SPEC-3 Rejected alternatives in the spec\nNew text.\n"
  const ROUND_2 = {
    "changes a text": TEXT.replace(SPEC_3, "New text.").replace(SPEC_1, "Another new text."),
    "drops an addition, a modification and a removal": DROPS_ALL,
    "removes what it modified, and brings back what it removed": TEXT.replace(/## MODIFIED[\s\S]*?## REMOVED\n/, "## REMOVED\n\n### SPEC-1 Generate from the folder\n").replace(/### FOLD-2[\s\S]*$/, ""),
    "modifies what it removed": TEXT.replace(/## REMOVED[\s\S]*$/, "").replace("## MODIFIED\n", "## MODIFIED\n\n### FOLD-2 Closed after release\nKept open.\nReason: replaced by close-feature, which keeps the folder as history.\n"),
  }

  for (const [name, round2] of Object.entries(ROUND_2))
    test(`a tree that still holds the version of an earlier round gets the current one, when the round ${name}`, () => {
      mergeChange(CHANGE, dir, feature)
      const first = snapshot(dir)
      writeFileSync(join(feature, "change.md"), round2)
      assert.equal(run("merge-change.ts").stdout, "Merged.\n")
      const second = [snapshot(dir), snapshot(feature)]

      assert.equal(run("merge-change.ts").stdout, "Merged.\n")
      assert.deepEqual([snapshot(dir), snapshot(feature)], second)

      for (const file of readdirSync(dir)) rmSync(join(dir, file))
      for (const [file, text] of Object.entries(first)) writeFileSync(join(dir, file), text)
      assert.equal(run("merge-change.ts").stdout, "Merged.\n")
      assert.deepEqual([snapshot(dir), snapshot(feature)], second)
    })

  test("an entry that a later round dropped is not kept from a tree of the earlier round", () => {
    mergeChange(changed(SPEC_3, `${SPEC_3}\nFollows: Folder first`), dir, feature)
    const first = readFileSync(join(dir, "spec-generation.md"), "utf8")
    mergeChange(CHANGE, dir, feature)
    const second = snapshot(dir)
    writeFileSync(join(dir, "spec-generation.md"), first)

    mergeChange(CHANGE, dir, feature)

    assert.deepEqual(snapshot(dir), second)
  })

  test("a record without earlier texts still merges again", () => {
    mergeChange(CHANGE, dir, feature)
    assert.doesNotMatch(readFileSync(join(feature, "merge-record.json"), "utf8"), /"earlier"/)

    mergeChange(changed(SPEC_3, "New text."), dir, feature)

    assert.equal(behaviour("SPEC-3")?.body[0], "New text.")
    assert.deepEqual(readRecord(feature)?.touched.find((entry) => entry.id === "SPEC-3")?.earlier?.map((b) => b.body[0]), [SPEC_3])
  })

  test("the record holds each earlier text once", () => {
    for (const text of ["One.", "Two.", "One.", "Two."]) mergeChange(changed(SPEC_3, text), dir, feature)

    assert.deepEqual(readRecord(feature)?.touched.find((entry) => entry.id === "SPEC-3")?.earlier?.map((b) => b.body[0]), ["One."])
  })

  const NOTHING = "# Change: x\n\nNo behaviour changes.\n"

  test("a change that says that no behaviour changes merges, also again, and creates no docs tree", () => {
    writeFileSync(join(feature, "change.md"), NOTHING)
    dir = join(mkdtempSync(join(tmpdir(), "pp-none-")), "docs", "behaviour")

    for (const _ of [1, 2]) {
      const { status, stdout, stderr } = run("merge-change.ts")
      assert.deepEqual({ status, stdout, stderr }, { status: 0, stdout: "Merged.\n", stderr: "" })
      assert.equal(existsSync(join(dir, "..")), false)
    }
  })

  test("a later round that changes no behaviour any more takes the earlier change out again", () => {
    mergeChange(CHANGE, dir, feature)
    writeFileSync(join(feature, "change.md"), NOTHING)

    assert.equal(run("merge-change.ts").stdout, "Merged.\n")

    assert.deepEqual(readTree(dir), readTree(SAMPLE))
  })
})
