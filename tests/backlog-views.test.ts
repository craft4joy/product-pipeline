import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { featureState } from "../scripts/open-features.ts"
import { useBacklog } from "./lib/backlog.ts"
import { stateOf } from "./lib/progress.ts"

const { run, idea, initiative, put, path, readIdea, readInitiative } = useBacklog()
const TODAY = ["--today", "2026-12-28"]
const shown = (command: string, ...args: string[]) => run(command, ...args, ...TODAY).out

/** Two in Next, two in Later under one objective, one with only parked ideas. */
function filled() {
  put("features/open/F-24/progress.md", "2026-12-27 broad step done\n2026-12-28 plan written\n")
  put("features/open/F-24/spec.md", "# Spec: Objectives and initiatives\n")
  put("features/open/F-9/progress.md", "")
  put("features/open/F-9/one-pager.md", "# Smoother setup\n")
  initiative(4, { Next: "1", Objective: "What we build is right" }, "## Why\n\nIt makes every later feature safer.\n\n## Why, by the AI\n\nBlocks two others.\n")
  initiative(2, { Next: "2", Objective: "Setup runs by itself" })
  initiative(5, { Objective: "Setup runs by itself" })
  initiative(3, { Objective: "What we build is right" })
  initiative(6, { Objective: "Only parked" })
  idea(1, { Initiative: "IN-4", Priority: "2" })
  idea(2, { Initiative: "IN-4", Priority: "1" })
  idea(3, { Initiative: "IN-4", Parked: "we have the first customer" })
  idea(4, { Initiative: "IN-2" })
  idea(5, { Initiative: "IN-5" })
  idea(6, { Initiative: "IN-3" })
  idea(7, { Initiative: "IN-6", Parked: "without a trigger" })
}

const OVERVIEW = `Now
- F-9 Smoother setup — Spec, opened
- F-24 Objectives and initiatives — Build, plan written

Next
1. IN-4 Name 4 — What we build is right — 2 ideas
   Why: It makes every later feature safer.
   Why, by the AI: Blocks two others.
2. IN-2 Name 2 — Setup runs by itself — 1 idea

Later
What we build is right
- IN-3 Name 3 — 1 idea
Setup runs by itself
- IN-5 Name 5 — 1 idea

2 ideas are parked.`

describe("the overview", () => {
  test("Now, Next in its order, Later by objective, then the number of parked ideas; twice the same", () => {
    filled()
    assert.equal(shown("overview"), OVERVIEW)
    assert.equal(shown("overview"), OVERVIEW)
  })

  test("an empty Next is said, an empty Now or Later is left out", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1" })
    assert.equal(shown("overview"), "Next: nothing yet\n\nLater\nObjective A\n- IN-1 Name 1 — 1 idea")
    run("order", "in1")
    assert.equal(shown("overview"), "Next\n1. IN-1 Name 1 — Objective A — 1 idea")
  })

  test("an empty backlog is one line, next to the open features", () => {
    assert.equal(shown("overview"), "The idea backlog is empty.")
    put("features/open/F-1/progress.md", "")
    assert.equal(shown("overview"), "Now\n- F-1 (no name yet) — Spec, opened\n\nThe idea backlog is empty.")
  })

  test("an idea that is back is counted, and named only the first time", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1", Parked: "2026-12-27" })
    const first = shown("overview")

    assert.match(first, /IN-1 Name 1 — 1 idea[^]*\n\nBack from parking:\n- I-1 Title 1 — until 2026-12-27$/)
    assert.doesNotMatch(shown("overview"), /Back from parking/)
  })

  test("new ideas and ideas without an initiative are named with their number", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1" })
    idea(2)
    idea(3, { Initiative: "IN-99" })
    idea(4, { State: "new" })

    assert.match(shown("overview"), /\n2 ideas are not in an initiative yet\.\n1 new idea waits for triage\.$/)
  })
})

describe("a backlog from before there were initiatives", () => {
  const old = () => {
    idea(1, { Priority: "2" })
    idea(2, { Priority: "1" })
    idea(3, { State: "new" })
    idea(4, { Parked: "without a trigger" })
  }

  test("the overview is the list by priority and names what can be moved over", () => {
    old()

    assert.equal(shown("overview"), "I-2 Title 2 — priority 1\nI-1 Title 1 — priority 2\n\n1 idea is parked.\n1 new idea waits for triage.\nNot moved over yet: 4 ideas can be sorted into initiatives once.")
    assert.match(shown("choice"), /\nChoosing between initiatives needs this\.$/)
  })

  test("a backlog with only new ideas, or where one initiative is there, is not named", () => {
    idea(3, { State: "new" })
    assert.doesNotMatch(shown("overview"), /moved over/)
    initiative(1)
    idea(1, { Initiative: "IN-1" })
    idea(2)
    assert.doesNotMatch(shown("overview"), /moved over/)
  })
})

describe("the choice", () => {
  test("asks about each event only the PM can know, not about dates, releases and ideas without a trigger", () => {
    filled()
    idea(8, { Initiative: "IN-3", Parked: "2027-01-01" })
    idea(9, { Initiative: "IN-3", Parked: "F-24 is released" })

    assert.match(shown("choice"), /\n\nHas one of these happened\?\n- I-3 Title 3 — we have the first customer$/)
    assert.doesNotMatch(shown("overview"), /happened/)
  })

  test("without such an idea the question does not come", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1" })

    assert.doesNotMatch(shown("choice"), /happened/)
  })
})

describe("lists", () => {
  test("one initiative: objective, place, why, its ideas by priority, the parked ones last", () => {
    filled()

    assert.equal(
      shown("show", "in4"),
      `IN-4 Name 4
Objective: What we build is right
Next: 1
Why: It makes every later feature safer.
Why, by the AI: Blocks two others.

- I-2 Title 2 — priority 1
- I-1 Title 1 — priority 2

Parked
- I-3 Title 3 — we have the first customer`,
    )
  })

  test("the groups hold every idea once, also a parked one and one without an initiative", () => {
    filled()
    idea(8)
    const groups = shown("groups")

    assert.deepEqual([...groups.matchAll(/I-(\d+) Title/g)].map((match) => Number(match[1])).sort(), [1, 2, 3, 4, 5, 6, 7, 8])
    assert.match(groups, /^Only parked\n {2}IN-6 Name 6\n {4}- I-7 Title 7 — parked$/m)
    assert.match(groups, /^Not in an initiative\n {4}- I-8 Title 8$/m)
  })

  test("parked ideas are left out of a list and counted, or shown when asked for", () => {
    filled()

    assert.match(shown("list", "--initiative", "in4"), /^I-2 .*\nI-1 .*\n\n1 parked idea fits too\.$/)
    assert.match(shown("list", "--parked", "yes"), /^I-3 Title 3 — parked: we have the first customer\nI-7 Title 7 — parked$/)
    assert.match(shown("list", "--initiative", "in4", "--parked", "all"), /I-3/)
    assert.match(shown("list", "--objective", "setup runs by itself"), /^I-4 .*\nI-5 .*$/)
    assert.match(shown("list", "--initiative", "in6"), /^No idea matches\.\n\n1 parked idea fits too\.$/)
  })

  test("the number of ideas changes nothing, also when a date has come", () => {
    assert.equal(shown("count"), "0 ideas")
    idea(1, { Parked: "2026-01-01" })
    assert.equal(shown("count"), "1 idea")
    assert.match(readIdea(1), /^Parked:/m)
  })
})

describe("what triage starts from", () => {
  test("the new ideas with their file and what must stay, then all groups", () => {
    filled()
    initiative(5, { Objective: "Setup runs by itself", "Not again": "split" })
    idea(8, { State: "new", "Set by the PM": "priority", "Not again": 'park; initiative "Old"' })
    idea(9)
    const text = shown("triage")

    assert.match(text, /^To sort\n- I-8 Title 8 — ideas\/I-8\.md — set by the PM: priority — not again: park; initiative "Old"\n\n/)
    assert.match(text, /IN-5 Name 5 — not again: split$/m)
    assert.match(text, /Not in an initiative\n {4}- I-8 Title 8\n {4}- I-9/)
    assert.doesNotMatch(text.split("\n\n")[0], /I-9/)
    assert.match(shown("triage", "--left").split("\n\n")[0], /I-8[^]*I-9/)
    assert.match(shown("triage", "i1", "9").split("\n\n")[0], /I-1[^]*I-9/)
  })

  test("nothing new is said in one line, and a date that has come waits for the PM's view", () => {
    initiative(1)
    idea(1, { Initiative: "IN-1", Parked: "2026-01-01" })

    assert.equal(shown("triage"), "Nothing to sort.")
    assert.match(readIdea(1), /^Parked:/m)
  })

  test("a backlog that is not moved over is sorted without initiatives", () => {
    idea(1)
    idea(2, { State: "new" })
    assert.match(shown("triage"), /\n\nNot moved over yet: sort without initiatives\.$/)
    idea(1, { State: "new" })
    assert.doesNotMatch(shown("triage"), /without initiatives/)
  })

  test("a triaged idea that is left is marked, so that it keeps its values, also in a backlog that is not moved over", () => {
    idea(1, { Size: "L", Priority: "1" })
    idea(2, { State: "new" })
    const left = shown("triage", "--left")
    assert.match(left, /I-1\.md — triaged: give it only an initiative/)
    assert.doesNotMatch(left, /I-2\.md — triaged/)
    assert.match(left, /\n\nNot moved over yet: in a move each of these gets an initiative; in a triage sort only the new ones, without initiatives\.$/)

    initiative(1)
    idea(3, { Initiative: "IN-1" })
    assert.match(shown("triage", "--left"), /I-1\.md — triaged: give it only an initiative/)
  })
})

describe("the open features", () => {
  test("each state has the name it has in the table of ask-product-pipeline", () => {
    const table = readFileSync(join(import.meta.dirname, "..", "skills", "ask-product-pipeline", "SKILL.md"), "utf8")
    const rows = [...table.matchAll(/^\| (\d+) \| (\w+) \| ([^|]+) \|/gm)].map(([, number, phase, state]) => ({ number: Number(number), phase, state: state.trim() }))
    const folder = join(import.meta.dirname, "fixtures", "progress")
    const files = readdirSync(folder).map((name) => join(folder, name)).filter((name) => statSync(name).isFile())
    assert.ok(files.length >= rows.length)
    for (const file of files) {
      const text = readFileSync(file, "utf8")
      const row = rows.find(({ number }) => number === stateOf(text))!
      const [phase, state] = featureState(text).split(/, (.*)/)
      assert.equal(phase, row.phase, file)
      assert.ok(row.state === state || row.state.split(", or ").includes(state), `${file}: ${state}`)
    }
  })
})

describe("taking an initiative into a feature", () => {
  const four = () => {
    initiative(1, { Next: "1" }, "## Why, by the AI\n\nFirst.\n")
    initiative(2, { Next: "2" })
    for (const id of [1, 2, 3]) idea(id, { Initiative: "IN-1" })
    idea(4, { Initiative: "IN-1", Parked: "2027-01-01" })
    idea(5, { Initiative: "IN-2" })
  }

  test("its ideas in one numbered list, the parked ones apart, then similar ones from outside", () => {
    four()
    idea(3, { Initiative: "IN-1", Similar: "I-9" })
    idea(9, { State: "new" })

    assert.equal(
      shown("candidates", "in1"),
      `IN-1 Name 1
1. I-1 Title 1
2. I-2 Title 2
3. I-3 Title 3

Parked in IN-1 Name 1
4. I-4 Title 4 — until 2027-01-01

Similar, outside
5. I-9 Title 9 — new`,
    )
  })

  test("two initiatives stand in one list", () => {
    four()

    assert.match(shown("candidates", "in1", "in2"), /4\. I-4 [^\n]*\n\nIN-2 Name 2\n5\. I-5/)
  })

  test("one idea and nothing similar is no question; with something similar it is one", () => {
    four()
    assert.equal(shown("candidates", "in2"), "No question: I-5 Title 5")
    idea(6, { Similar: "I-5" })
    assert.match(shown("candidates", "in2"), /^IN-2 Name 2\n1\. I-5 Title 5\n\nSimilar, outside\n2\. I-6 Title 6$/)
  })

  test("a single idea lists the others of its initiative and the similar ones, without itself", () => {
    four()
    idea(6, { State: "new" })

    const text = shown("candidates", "i1")
    assert.match(text, /^IN-1 Name 1\n1\. I-2 Title 2\n2\. I-3 Title 3\n\nParked in IN-1 Name 1\n3\. I-4/)
    assert.equal(shown("candidates", "i6"), "No question: I-6 Title 6")
    assert.equal(run("candidates", "in99").status, 1)
  })

  test("the feature folder keeps the initiative as it was, and only the chosen ideas move", () => {
    four()
    const before = readInitiative(1)
    run("take", path("features/open/F-1"), "in1", "1", "3")

    assert.equal(readFileSync(path("features/open/F-1/ideas/IN-1.md"), "utf8"), before)
    assert.deepEqual([1, 2, 3, 4].map((id) => existsSync(path(`ideas/I-${id}.md`))), [false, true, false, true])
    assert.match(readInitiative(1), /^Next: 1$/m)

    run("change", "in1", "--name", "Other")
    run("take", path("features/open/F-1"), "in1", "2")
    assert.equal(readFileSync(path("features/open/F-1/ideas/IN-1.md"), "utf8"), before)
    assert.doesNotMatch(readInitiative(1), /Next:/) // only the parked one is left
    assert.match(readInitiative(2), /^Next: 1$/m)
  })

  test("with its last idea the initiative is gone from the backlog, not from the folder", () => {
    four()
    run("take", path("features/open/F-1"), "in1", "1", "2", "3", "4")

    assert.ok(!existsSync(path("ideas/IN-1.md")))
    assert.ok(existsSync(path("features/open/F-1/ideas/IN-1.md")))
    assert.match(readInitiative(2), /^Next: 1$/m)
  })

  test("an initiative without chosen ideas moves nothing", () => {
    four()

    assert.equal(run("take", path("features/open/F-1"), "in1").status, 2)
    assert.ok(!existsSync(path("features/open/F-1")))
  })
})
