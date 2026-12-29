import { spawnSync } from "node:child_process"
import { tmpdir } from "node:os"
import { join } from "node:path"

const HOOKS = join(import.meta.dirname, "..", "..", "skills", "setup", "hooks")

export type HookResult = { decision?: string; reason?: string; message?: string }

/** Runs a hook as Claude Code does: the call as JSON on stdin, with an empty PATH, so it can need nothing but Node. */
export function runHook(hook: string, input: unknown, env: Record<string, string> = {}): HookResult {
  const run = spawnSync(process.execPath, [join(HOOKS, hook)], {
    input: typeof input === "string" ? input : JSON.stringify(input),
    encoding: "utf8",
    env: { PATH: "", HOME: process.env.HOME ?? "", TMPDIR: tmpdir(), ...env },
  })
  if (run.status !== 0 || run.stderr) throw new Error(`${hook} exited ${run.status}: ${run.stderr}`)
  if (!run.stdout) return {}
  const output = JSON.parse(run.stdout)
  return {
    ...(output.hookSpecificOutput && { decision: output.hookSpecificOutput.permissionDecision, reason: output.hookSpecificOutput.permissionDecisionReason }),
    ...(output.systemMessage && { message: output.systemMessage }),
  }
}
