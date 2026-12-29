import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

/** What `gh` answers: JSON on stdout, `text` as it is, or a failure; with `inTurn` another one at each call, the last one from then on. */
export type Answer = unknown | { text: string } | { fails: number; stderr: string } | { inTurn: Answer[] }

/**
 * An executable `gh` in a folder of its own, for the `PATH` of a test. It answers by its arguments, joined with a blank;
 * an unknown call fails like a missing page of GitHub.
 */
export function fakeGh(answers: Record<string, Answer>) {
  const dir = mkdtempSync(join(tmpdir(), "pp-gh-"))
  const log = join(dir, "calls.jsonl")
  writeFileSync(join(dir, "answers.json"), JSON.stringify(answers))
  writeFileSync(
    join(dir, "gh"),
    `#!${process.execPath}
const { appendFileSync, existsSync, readFileSync } = require("node:fs")
const args = process.argv.slice(2)
const input = args.includes("--input") ? readFileSync(0, "utf8") : ""
const calls = existsSync(${JSON.stringify(log)}) ? readFileSync(${JSON.stringify(log)}, "utf8").trim().split("\\n") : []
const turn = calls.filter((line) => JSON.stringify(JSON.parse(line).args) === JSON.stringify(args)).length
appendFileSync(${JSON.stringify(log)}, JSON.stringify({ args, input }) + "\\n")
let answer = JSON.parse(readFileSync(${JSON.stringify(join(dir, "answers.json"))}, "utf8"))[args.join(" ")] ?? { fails: 1, stderr: "gh: Not Found (HTTP 404)" }
if (answer.inTurn) answer = answer.inTurn[Math.min(turn, answer.inTurn.length - 1)]
if (answer.fails) {
  process.stderr.write(answer.stderr)
  process.exit(answer.fails)
}
process.stdout.write(answer === "" ? "" : typeof answer.text === "string" ? answer.text : JSON.stringify(answer))
`,
  )
  chmodSync(join(dir, "gh"), 0o755)
  return {
    env: { PATH: dir },
    calls: (): { args: string[]; input: string }[] => (existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").map((line) => JSON.parse(line)) : []),
  }
}
