import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "migrations", "0.3.5-remove-round-entity.sh")

const FROZEN_MAP = "# F-01 Frozen\n\nState: released\nFrozen: 2026-12-14\nCatch-up: 2026-12-14\n\n## Rounds\n\n| Round | Kind |\n|---|---|\n| step-1 | step |\n\n## Decisions so far\n"
const FROZEN_TICKET = "# 01 Q\n\nRound: step-1 · state: specification\nStatus: resolved\n\n## Answer\n\nRound: step-1 stays here.\n"
const OPEN_MAP = "# F-02 Open\n\nState: specification\nCatch-up: 2026-12-16\nTargets:\n\n## Notes\n\n- a note\n\n## Rounds\n\n| Round | Kind |\n|---|---|\n| step-1 | step |\n\n## Decisions so far\n\n- one\n"
const OPEN_TICKET = "# 01 Q\n\nType: grilling\nRound: step-1 · state: specification\nStatus: resolved\n\n## Answer\n\nRound: step-1 · state: specification\n"
const NO_ROUND_TICKET = "# 02 Q\n\nType: grilling\nRequested by: Dana\nStatus: open\n\n## Question\n"
const CHANGELOG = "# Changelog\n\n## 2026-12-14 — change-1 · state: build\n\n- item\n"
const MATERIAL = "# Run\n\nRound: step-1 · state: specification\n"

const GATED = `# profile
downstream: [build, released]

round-kinds:
  step:   { opens-in: [specification, review], gate: "Ready to build?" }
  change: { opens-in: [finished, build], fed-by: [review, test], changelog: always, records: requester, gate: "Ship it?" }
  check:  { opens-in: any, gate: "Ready to build?" }
  other:  { opens-in: downstream, gate: "Other, question?" }
  clash:  { opens-in: [review], gate: "A different question" }

deferred-outcome: new idea
issue-tracker: local

pipeline-version: 0.3.4
`
const UNGATED = `# profile
downstream: [build, released]

round-kinds:
  step:   { opens-in: [specification, review] }
  change: { opens-in: [finished, build], fed-by: [review, test, build], changelog: always }

target-types: {}
deferred-outcome: new idea

pipeline-version: 0.3.4
`

function write(root: string, rel: string, text: string) {
  const path = join(root, rel)
  mkdirSync(join(path, ".."), { recursive: true })
  writeFileSync(path, text)
}

function fixture(profile: string): string {
  const root = mkdtempSync(join(tmpdir(), "mig035-"))
  write(root, "pipeline.yaml", profile)
  write(root, "features/closed/F-01/map.md", FROZEN_MAP)
  write(root, "features/closed/F-01/tickets/closed/01-q.md", FROZEN_TICKET)
  write(root, "features/open/F-02/map.md", OPEN_MAP)
  write(root, "features/open/F-02/tickets/closed/01-q.md", OPEN_TICKET)
  write(root, "features/open/F-02/tickets/open/02-q.md", NO_ROUND_TICKET)
  write(root, "features/open/F-02/CHANGELOG.md", CHANGELOG)
  write(root, "features/open/F-02/material/run.md", MATERIAL)
  return root
}

function snapshot(root: string): Record<string, string> {
  const out: Record<string, string> = {}
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else out[path.slice(root.length)] = readFileSync(path, "utf8")
    }
  }
  walk(root)
  return out
}

function run(root: string) {
  const result = spawnSync("bash", [SCRIPT, root], { encoding: "utf8" })
  assert.equal(result.status, 0, result.stderr)
  return result.stdout
}

const read = (root: string, rel: string) => readFileSync(join(root, rel), "utf8")

describe("migration 0.3.5 remove the round entity", () => {
  test("T7.1 a frozen feature is untouched", () => {
    const root = fixture(GATED)
    const before = snapshot(root)
    run(root)
    const after = snapshot(root)
    const frozen = Object.keys(before).filter((key) => key.includes("F-01"))
    assert.equal(frozen.length, 2)
    for (const key of frozen) assert.equal(after[key], before[key])
  })

  test("T7.2 changelog headings and run records stay", () => {
    const root = fixture(GATED)
    run(root)
    assert.equal(read(root, "features/open/F-02/CHANGELOG.md"), CHANGELOG)
    assert.equal(read(root, "features/open/F-02/material/run.md"), MATERIAL)
  })

  test("T7.4 an open feature loses its round data", () => {
    const root = fixture(GATED)
    run(root)
    const map = read(root, "features/open/F-02/map.md")
    assert.doesNotMatch(map, /## Rounds|Catch-up:/)
    assert.match(map, /## Notes\n\n- a note\n\n## Decisions so far\n\n- one\n/)
    const ticket = read(root, "features/open/F-02/tickets/closed/01-q.md")
    assert.match(ticket, /^State: specification$/m)
    const [header, answer] = ticket.split("## Answer")
    assert.doesNotMatch(header, /Round:/)
    assert.equal(answer, "\n\nRound: step-1 · state: specification\n")
  })

  test("T7.5 header-only cases stay", () => {
    const root = fixture(GATED)
    run(root)
    assert.equal(read(root, "features/open/F-02/tickets/open/02-q.md"), NO_ROUND_TICKET)
  })

  test("T7.6 a second run changes nothing", () => {
    for (const profile of [GATED, UNGATED]) {
      const root = fixture(profile)
      run(root)
      const once = snapshot(root)
      const second = run(root)
      assert.deepEqual(snapshot(root), once)
      assert.doesNotMatch(second, /changed|removed|wrote/i)
    }
  })

  test("T7.8 to T7.12 gates from kinds", () => {
    const root = fixture(GATED)
    const out = run(root)
    const yaml = read(root, "pipeline.yaml")
    assert.doesNotMatch(yaml, /round-kinds/)
    const gates = yaml.match(/^gates: \{(.*)\}$/m)
    assert.ok(gates)
    const body = gates[1]
    assert.match(body, /specification: "Ready to build\?"/)
    assert.match(body, /finished: "Ship it\?"/)
    assert.match(body, /build: "Ship it\?"/)
    for (const state of ["idea", "backlog", "selected", "specification", "review", "finished", "build", "released"]) {
      assert.match(body, new RegExp(`\\b${state}: "`))
    }
    assert.match(body, /released: "Ready to build\?"/)
    assert.match(body, /review: "Ready to build\?"/)
    assert.doesNotMatch(body, /A different question/)
    assert.match(out, /A different question/)
    assert.match(out, /changelog: always/)
    assert.match(out, /records: requester/)
    assert.match(out, /fed-by: \[review, test\]/)
    assert.doesNotMatch(yaml, /fed-by|changelog: always|records:/)
    assert.match(yaml, /^deferred-outcome: new idea$/m)
    assert.match(yaml, /^issue-tracker: local$/m)
    assert.match(yaml, /^pipeline-version: 0\.3\.5$/m)
  })

  test("T7.13 a profile without a gate", () => {
    const root = fixture(UNGATED)
    const out = run(root)
    const yaml = read(root, "pipeline.yaml")
    assert.doesNotMatch(yaml, /round-kinds|^gates:/m)
    assert.match(yaml, /^target-types: \{\}$/m)
    assert.match(yaml, /^deferred-outcome: new idea$/m)
    assert.match(out, /changelog: always/)
    assert.match(out, /fed-by: \[review, test, build\]/)
  })
})
