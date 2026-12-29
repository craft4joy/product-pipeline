import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { useBacklog } from "./lib/backlog.ts"

const { run, idea, initiative, put, readIdea, readInitiative } = useBacklog()
const isParked = (id: number) => /^Parked:/m.test(readIdea(id))
/** Any list the PM asks for ends a parking whose trigger has come. */
const lookOn = (today: string) => run("list", "--today", today)

describe("parking an idea", () => {
  test("until a date: parked the day before, back on that day, and named once", () => {
    idea(1)
    idea(2)
    run("park", "1", "--until", "2027-01-31")
    assert.match(readIdea(1), /^Parked: 2027-01-31$/m)

    assert.doesNotMatch(lookOn("2027-01-30").out, /Title 1/)
    assert.ok(isParked(1))
    assert.match(lookOn("2027-01-31").out, /Back from parking:\n- I-1 Title 1 — until 2027-01-31/)
    assert.ok(!isParked(1))
    assert.doesNotMatch(lookOn("2027-01-31").out, /Back from parking/)
  })

  test("a date that does not exist is refused, and so are two triggers", () => {
    idea(1)
    for (const args of [["--until", "2027-02-30"], ["--until", "soon"], ["--until", "2027-01-31", "--when", "x"], ["--when", " "]]) assert.equal(run("park", "1", ...args).status, 2, args.join(" "))
    assert.ok(!isParked(1))
  })

  test("until a feature is released, in its open or closed folder, but not when it was closed without a release", () => {
    idea(1)
    run("park", "1", "--when", "F-23 is released")
    put("features/open/F-23/progress.md", "2026-12-01 build done\n")
    lookOn("2026-12-28")
    assert.ok(isParked(1))
    put("features/closed/F-23/progress.md", "2026-12-01 closed without a release\n")
    lookOn("2026-12-28")
    assert.ok(isParked(1))
    put("features/closed/F-23/progress.md", "2026-12-01 build done\n2026-12-02 released\n")
    assert.match(lookOn("2026-12-28").out, /Back from parking:\n- I-1 Title 1 — F-23 is released/)
  })

  test("an event only the PM knows, or no trigger, never comes by itself", () => {
    idea(1)
    idea(2, { State: "new" })
    run("park", "1", "--when", "we have the first customer")
    run("park", "2")
    lookOn("2099-01-01")

    assert.match(readIdea(1), /^Parked: we have the first customer$/m)
    assert.match(readIdea(2), /^State: new$[^]*^Parked: without a trigger$/m)
  })

  test("ended by the PM, triage does not park it again", () => {
    idea(1)
    run("park", "1")
    run("unpark", "i1")

    assert.ok(!isParked(1))
    assert.match(readIdea(1), /^Not again: park$/m)
  })
})

describe("parking a whole initiative", () => {
  const parked = () => {
    initiative(1, { Next: "1" }, "## Why\n\nFirst.\n")
    initiative(2, { Next: "2" })
    idea(1, { Initiative: "IN-1" })
    idea(2, { Initiative: "IN-1", Parked: "2027-05-01" })
    idea(3, { Initiative: "IN-2" })
    run("park", "in1")
  }

  test("it leaves Next and keeps its why; a trigger that was there stays", () => {
    parked()

    assert.doesNotMatch(readInitiative(1), /Next:/)
    assert.match(readInitiative(1), /First\./)
    assert.match(readInitiative(2), /^Next: 1$/m)
    assert.match(readIdea(1), /^Parked: without a trigger$[^]*^Parked with: IN-1$/m)
    assert.match(readIdea(2), /^Parked: 2027-05-01$/m)
    assert.doesNotMatch(readIdea(2), /Parked with/)
  })

  test("ending it brings back only the others, and the initiative is in Later", () => {
    parked()
    run("unpark", "in1")

    assert.ok(!isParked(1))
    assert.ok(isParked(2))
    assert.doesNotMatch(readInitiative(1), /Next:/)
  })

  test("an idea that joins later is not parked, and one that leaves stays parked by itself", () => {
    parked()
    idea(4)
    run("set", "4", "--initiative", "in1")
    run("set", "1", "--initiative", "in2")
    run("unpark", "in1")

    assert.ok(!isParked(4))
    assert.ok(isParked(1))
    assert.doesNotMatch(readIdea(1), /Parked with/)
  })
})

test("a wrong --today is refused", () => {
  idea(1)
  assert.equal(run("list", "--today", "tomorrow").status, 2)
})
