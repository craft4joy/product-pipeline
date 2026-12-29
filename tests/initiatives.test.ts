import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { describe, test } from "node:test"
import { parseIdea, parseIdeaId, renderIdea } from "../scripts/idea-file.ts"
import { parseInitiative, parseInitiativeId, renderInitiative } from "../scripts/initiative-file.ts"
import { useBacklog } from "./lib/backlog.ts"

const { run, idea, initiative, put, readIdea, readInitiative, path } = useBacklog()

const INITIATIVE = `# IN-4 How do I know the build does what the spec says?

Objective: What we build matches what we specified
Next: 2
Set by the PM: name
Not again: split

## Why

It makes every later feature safer.

## Why, by the AI

Blocks two others.
`

describe("the files", () => {
  test("an idea with everything a triage and a parking add survives reading and writing", () => {
    const text = `# I-3 Test at every merge

State: triaged
Date: 2026-12-01
Initiative: IN-4
Priority: 1
Parked: when we have the first customer
Parked with: IN-4
Set by the PM: priority, initiative
Not again: duplicate of I-9; park

## The PM's words

Words.
`
    const read = parseIdea(text, 3)

    assert.equal(renderIdea(read), text)
    assert.equal(read.initiative, 4)
    assert.equal(read.parkedWith, 4)
    assert.deepEqual(read.byPm, ["priority", "initiative"])
    assert.deepEqual(read.notAgain, ["duplicate of I-9", "park"])
  })

  test("an initiative survives reading and writing, also with a line of the PM", () => {
    for (const text of [INITIATIVE, INITIATIVE.replace("Next: 2\n", "").replace("Not again: split\n", "Not again: split\nMood: good\n")]) assert.equal(renderInitiative(parseInitiative(text, 4)), text)
    assert.equal(parseInitiative(INITIATIVE, 4).place, 2)
  })

  test("a section the PM wrote into an initiative by hand stays", () => {
    const text = `${INITIATIVE}\n## Notes\n\nAsk Dana.\n`

    assert.equal(renderInitiative(parseInitiative(text, 4)), text)
  })

  test("the PM can type an initiative in each form, and it is never an idea", () => {
    for (const text of ["IN-4", "in4", "In 04", "initiative 4"]) assert.equal(parseInitiativeId(text), 4, text)
    for (const text of ["4", "i4", "in", "in0", "f4"]) assert.equal(parseInitiativeId(text), undefined, text)
    assert.equal(parseIdeaId("in4"), undefined)
  })
})

describe("making a group", () => {
  test("a new initiative is in Later, and its ideas are triaged and name it", () => {
    idea(1, { State: "new" })
    idea(2)

    assert.match(run("group", "1", "2", "--name", "A", "--objective", "O").out, /^New: IN-1 A — O\n/)
    for (const id of [1, 2]) assert.match(readIdea(id), /^State: triaged\n[^]*^Initiative: IN-1$/m)
    assert.doesNotMatch(readInitiative(1), /Next:/)
  })

  test("an ID is never used again, also without the saved one", () => {
    idea(1)
    run("group", "1", "--name", "A", "--objective", "O")
    run("delete", "1")
    idea(2)
    run("group", "2", "--name", "B", "--objective", "O")
    assert.ok(existsSync(path("ideas/IN-2.md")))

    put("ideas/last-initiative-id", "")
    put("features/closed/F-2/ideas/IN-7.md")
    idea(3)
    assert.match(run("group", "3", "--name", "C", "--objective", "O").out, /IN-8 C/)
  })

  test("an objective that is there keeps its spelling", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1" })
    idea(2)
    run("group", "2", "--name", "B", "--objective", "objective a")

    assert.match(readInitiative(2), /^Objective: Objective A$/m)
  })

  test("ideas taken out of an initiative leave it its ID, place and why", () => {
    initiative(1, { Next: "1" }, "## Why\n\nFirst.\n")
    idea(1, { Initiative: "IN-1" })
    idea(2, { Initiative: "IN-1" })
    run("group", "2", "--name", "B", "--objective", "Objective A")

    assert.match(readInitiative(1), /^Next: 1$[^]*First\./m)
    assert.doesNotMatch(readInitiative(2), /Next:|Why/)
  })

  test("a call without a name, an objective or an idea changes nothing", () => {
    idea(1)
    for (const args of [["1", "--name", "A"], ["1", "--objective", "O"], ["--name", "A", "--objective", "O"], ["1", "--name", " ", "--objective", "O"]]) assert.equal(run("group", ...args).status, 2, args.join(" "))
    assert.ok(!existsSync(path("ideas/last-initiative-id")))
  })
})

describe("Next", () => {
  const five = () => {
    for (const id of [1, 2, 3, 4, 5, 6]) {
      initiative(id)
      idea(id, { Initiative: `IN-${id}` })
    }
  }

  test("holds the named initiatives in this order, the others are in Later", () => {
    five()
    run("order", "IN-2", "in1")
    assert.match(readInitiative(2), /^Next: 1$/m)
    assert.match(readInitiative(1), /^Next: 2$/m)

    run("order", "in3")
    assert.doesNotMatch(readInitiative(2), /Next:/)
    run("order", "none")
    assert.doesNotMatch(readInitiative(3), /Next:/)
  })

  test("holds five at most, and none that is unknown or has only parked ideas", () => {
    five()
    const refused = run("order", "in1", "in2", "in3", "in4", "in5", "in6")
    assert.equal(refused.status, 1)
    assert.match(refused.err, /Next holds five at most/)
    assert.equal(run("order", "in9").status, 1)
    idea(6, { Initiative: "IN-6", Parked: "without a trigger" })
    assert.equal(run("order", "in6").status, 1)
    for (const id of [1, 6]) assert.doesNotMatch(readInitiative(id), /Next:/)
  })

  test("closes the gap when an initiative loses its last idea", () => {
    five()
    run("order", "in1", "in2")
    run("delete", "1")

    assert.ok(!existsSync(path("ideas/IN-1.md")))
    assert.match(readInitiative(2), /^Next: 1$/m)
  })

  test("leaves the why where it is", () => {
    five()
    run("change", "in1", "--why", "Must be.")
    run("order", "in1")
    run("order", "none")

    assert.match(readInitiative(1), /Must be\./)
  })
})

describe("changing the groups", () => {
  test("deleting an initiative makes its ideas new, keeps what the PM set, and it is not made again", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1", Priority: "2", "Set by the PM": "priority, initiative" })
    run("delete", "in1")

    assert.ok(!existsSync(path("ideas/IN-1.md")))
    assert.match(readIdea(1), /^State: new$/m)
    assert.match(readIdea(1), /^Priority: 2$/m)
    assert.match(readIdea(1), /^Set by the PM: priority$/m)
    assert.match(readIdea(1), /^Not again: initiative "Name 1"$/m)
    assert.doesNotMatch(readIdea(1), /^Initiative:/m)
  })

  test("joining keeps the one that stands higher in Next, with the whys of both", () => {
    initiative(1, {}, "## Why\n\nOne.\n")
    initiative(3, { Next: "1" }, "## Why\n\nThree.\n")
    idea(1, { Initiative: "IN-1" })
    idea(3, { Initiative: "IN-3" })
    run("join", "in1", "in3")

    assert.ok(!existsSync(path("ideas/IN-1.md")))
    assert.match(readInitiative(3), /^Next: 1$[^]*Three\.[^]*One\./m)
    assert.match(readIdea(1), /^Initiative: IN-3$/m)
  })

  test("joining keeps the older one when none is in Next, and ideas and initiatives are not joined", () => {
    for (const id of [1, 3]) {
      initiative(id)
      idea(id, { Initiative: `IN-${id}` })
    }
    assert.equal(run("join", "in1", "1").status, 2)
    run("join", "in3", "in1")

    assert.match(readIdea(3), /^Initiative: IN-1$/m)
  })

  test("what the PM joined stays together when the groups are made again, with the name the PM gave", () => {
    initiative(1, { "Not again": "split", Owner: "Ann" })
    initiative(2, { Objective: "Objective B", "Set by the PM": "name, objective", "Not again": "join with IN-5", Team: "Core" })
    idea(1, { Initiative: "IN-1" })
    idea(2, { Initiative: "IN-2" })
    assert.equal(run("join", "in1", "in2").status, 0)
    for (const line of [/^# IN-1 Name 2$/m, /^Objective: Objective B$/m, /^Set by the PM: name, objective$/m, /^Not again: split; join with IN-5$/m, /^Owner: Ann$/m, /^Team: Core$/m]) assert.match(readInitiative(1), line)

    initiative(3)
    initiative(4)
    idea(3, { Initiative: "IN-3" })
    idea(4, { Initiative: "IN-4" })
    run("join", "in3", "in4")
    run("ungroup")
    for (const id of [1, 2]) assert.match(readIdea(id), /^Initiative: IN-1$/m)
    for (const id of [3, 4]) assert.match(readIdea(id), /^Initiative: IN-3$/m)
  })

  test("joining a parked idea with an active one is active; two parked ones stay parked", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1", Parked: "2030-01-01" })
    idea(2, { Initiative: "IN-1" })
    idea(3, { Initiative: "IN-1", Parked: "2031-01-01" })
    idea(4, { Initiative: "IN-1", Parked: "2032-01-01" })
    run("join", "1", "2")
    run("join", "3", "4")
    assert.doesNotMatch(readIdea(1), /^Parked/m)
    assert.match(readIdea(3), /^Parked: 2031-01-01$/m)
  })

  test("a joined idea without an initiative takes the one of the other", () => {
    initiative(1)
    idea(1)
    idea(2, { Initiative: "IN-1" })
    run("join", "1", "2")

    assert.match(readIdea(1), /^Initiative: IN-1$/m)
  })

  test("a why of the PM is not replaced by one of the AI", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1" })
    run("change", "in1", "--ai-why", "Guess.")
    assert.match(readInitiative(1), /## Why, by the AI\n\nGuess\./)
    run("change", "in1", "--why", "Because.")
    assert.doesNotMatch(readInitiative(1), /Guess/)
    assert.match(run("change", "in1", "--ai-why", "Guess.").out, /Kept, because the PM set it: why of IN-1/)
    assert.doesNotMatch(readInitiative(1), /Guess/)
  })

  test("an objective is renamed in all its initiatives, or joined into one that is there", () => {
    initiative(1)
    initiative(2)
    initiative(3, { Objective: "Objective B" })
    for (const id of [1, 2, 3]) idea(id, { Initiative: `IN-${id}` })
    run("objective", "objective a", "--name", "Objective B")

    for (const id of [1, 2, 3]) assert.match(readInitiative(id), /^Objective: Objective B$/m)
    assert.equal(run("objective", "Nothing", "--name", "X").status, 1)
  })

  test("making the groups again keeps what is in Next, has a why or was set by the PM", () => {
    initiative(1, { Next: "1" })
    initiative(2, {}, "## Why, by the AI\n\nWhy.\n")
    initiative(3, { "Set by the PM": "name" })
    initiative(4)
    initiative(5)
    for (const id of [1, 2, 3, 4]) idea(id, { Initiative: `IN-${id}` })
    idea(5, { Initiative: "IN-5", "Set by the PM": "initiative" })
    idea(6, { Initiative: "IN-5" })
    run("ungroup")

    for (const id of [1, 2, 3, 5]) assert.match(readIdea(id), new RegExp(`^Initiative: IN-${id}$`, "m"))
    for (const id of [4, 6]) assert.doesNotMatch(readIdea(id), /^Initiative:/m)
    assert.ok(!existsSync(path("ideas/IN-4.md")))
  })
})

describe("what the PM set", () => {
  test("stays when a later triage sets something else", () => {
    initiative(1)
    initiative(2)
    idea(1, { Initiative: "IN-1" })
    idea(2, { Initiative: "IN-2" })
    idea(3, { Initiative: "IN-1" })
    run("set", "1", "--priority", "2", "--initiative", "in2", "--by-pm")
    const later = run("set", "1", "--priority", "3", "--size", "S", "--initiative", "in1")

    assert.match(readIdea(1), /^Initiative: IN-2$[^]*^Size: S$[^]*^Priority: 2$/m)
    assert.match(later.out, /^Kept, because the PM set it: priority, initiative of I-1$/m)
    run("set", "1", "--priority", "1", "--by-pm")
    assert.match(readIdea(1), /^Priority: 1$/m)
  })

  test("an idea put into an initiative is triaged; an unknown initiative changes nothing", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1" })
    idea(2, { State: "new" })
    assert.equal(run("set", "2", "--initiative", "in9").status, 1)
    run("set", "2", "--initiative", "in1")

    assert.match(readIdea(2), /^State: triaged$/m)
  })

  test("what must not come again is added once, to an idea and to an initiative", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1" })
    for (const words of ["park", "duplicate of I-9", "park"]) run("set", "1", "--not-again", words)
    run("change", "in1", "--not-again", "split")

    assert.match(readIdea(1), /^Not again: park; duplicate of I-9$/m)
    assert.match(readInitiative(1), /^Not again: split$/m)
  })

  test("an idea that names an initiative without a file is still changed and listed", () => {
    idea(1, { Initiative: "IN-9" })

    assert.equal(run("set", "1", "--size", "S").status, 0)
    assert.match(run("list").out, /I-1 Title 1/)
  })
})
