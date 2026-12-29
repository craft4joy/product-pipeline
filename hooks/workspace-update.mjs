// Brings a pipeline workspace, and the folders of its docs home and its global constitution, up to date at the start of
// a session, and is silent when it can't run.
// It runs in every project of every user of the plugin, so an old Node must be able to run it:
// plain JavaScript, built-in modules without `node:`, and the plugin's scripts loaded where an error can be caught.
//
// Usage: as a SessionStart hook, with the call on stdin, or
//        node workspace-update.mjs --update <workspace>  the same, at the start of /setup; prints the line as text
//        node workspace-update.mjs --check <workspace>   writes and fetches nothing and prints what waits for the PM as text
import { existsSync } from "fs"
import { join } from "path"

/** The line for the PM; empty when there is nothing to say or this is no workspace. */
async function lineOf(workspace, { check = false } = {}) {
  if (!existsSync(join(workspace, "pipeline.yaml"))) return ""
  const { update, lineFor } = await import("../skills/setup/scripts/update.mjs")
  if (check) return lineFor({ ...update(workspace, { write: false }), updated: [], failed: [] })
  const { bringUpToDate } = await import("../skills/setup/scripts/newest-state.mjs")
  // first: what the PM merged since is not named as waiting any more
  const { failed } = await bringUpToDate(workspace)
  const result = update(workspace)
  result.failed.push(...failed)
  return lineFor(result)
}

/** The call of the hook. Gives up when nothing closes the input, so that no session start waits for it. */
function call() {
  return new Promise((resolve, reject) => {
    if (process.stdin.isTTY) return reject(new Error("no input"))
    let text = ""
    const timer = setTimeout(() => {
      process.stdin.destroy()
      reject(new Error("the input was not closed"))
    }, 2000)
    process.stdin.setEncoding("utf8")
    process.stdin.on("data", (chunk) => (text += chunk))
    process.stdin.on("error", reject)
    process.stdin.on("end", () => {
      clearTimeout(timer)
      resolve(text)
    })
  })
}

async function main([option, folder]) {
  if (option === "--check" || option === "--update") {
    const line = await lineOf(folder, { check: option === "--check" })
    if (line) console.log(line)
    return
  }
  const { cwd } = JSON.parse(await call())
  const line = await lineOf(process.env.CLAUDE_PROJECT_DIR || cwd)
  if (line) console.log(JSON.stringify({ systemMessage: line }))
}

// Broken input, a plugin file that is missing, a pipeline.yaml that can't be read: the session starts as without the update
main(process.argv.slice(2)).catch(() => {})
