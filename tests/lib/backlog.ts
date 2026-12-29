import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { afterEach, beforeEach } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "..", "scripts", "ideas.ts")

/** A fresh workspace for each test of a file, and the ways to fill and read its idea backlog. */
export function useBacklog() {
  let workspace = ""
  beforeEach(() => {
    workspace = mkdtempSync(join(tmpdir(), "pp-backlog-"))
  })
  afterEach(() => rmSync(workspace, { recursive: true, force: true }))

  const path = (name = "") => join(workspace, name)
  const put = (name: string, text = "") => {
    mkdirSync(dirname(path(name)), { recursive: true })
    writeFileSync(path(name), text)
  }
  const header = (lines: Record<string, string>) => Object.entries(lines).map(([name, value]) => `${name}: ${value}`).join("\n")
  return {
    path,
    put,
    run: (...args: string[]) => {
      const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, args[0], workspace, ...args.slice(1)], { encoding: "utf8" })
      return { status, out: stdout.trimEnd(), err: stderr }
    },
    /** An idea with these header lines; `triaged` unless they say otherwise. */
    idea: (id: number, lines: Record<string, string> = {}) =>
      put(`ideas/I-${id}.md`, `# I-${id} Title ${id}\n\n${header({ State: "triaged", Date: "2026-12-01", ...lines })}\n\n## The PM's words\n\nWords of ${id}.\n`),
    initiative: (id: number, lines: Record<string, string> = {}, why = "") =>
      put(`ideas/IN-${id}.md`, `# IN-${id} Name ${id}\n\n${header({ Objective: "Objective A", ...lines })}\n${why ? `\n${why}` : ""}`),
    readIdea: (id: number) => readFileSync(path(`ideas/I-${id}.md`), "utf8"),
    readInitiative: (id: number) => readFileSync(path(`ideas/IN-${id}.md`), "utf8"),
  }
}
