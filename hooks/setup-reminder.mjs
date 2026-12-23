// The reminder that `/setup` has to run again in this workspace. It only reads, and it is silent when anything goes wrong.
// It runs in every project of every user of the plugin, so an old Node must be able to run it:
// plain JavaScript, built-in modules without `node:`, and the plugin's scripts loaded where an error can be caught.
//
// Usage: as a SessionStart hook, with the call on stdin, or
//        node setup-reminder.mjs --check <workspace>   prints the line as text
import { readFileSync } from "fs"
import { join } from "path"

const START = "Product Pipeline: run /setup again; "

/** The line for the PM, empty when nothing is due. */
async function reminder(yaml) {
  const { parts, savedParts } = await import("../skills/setup/scripts/parts.mjs")
  const text = yaml.replace(/^\uFEFF/, "")
  const now = parts()
  const saved = savedParts(text)
  // Other tools have a pipeline.yaml too, also one with a `setup:` map: only the names of the pipeline's parts count
  if (!Object.keys(now).some((key) => saved[key])) {
    return /^(repos|plugin-version):(\s|$)/m.test(text) ? `${START}this workspace was set up with an earlier version.` : ""
  }
  const changed = Object.entries(now)
    // Without its checksum, the PM does not want the auto mode entries or has not saved them yet
    .filter(([key, part]) => saved[key] !== part.checksum && !(key === "auto-mode" && !saved[key]))
    .map(([, part]) => part.words)
  if (changed.length === 0) return ""
  const last = changed.pop()
  return `${START}it has changed ${changed.length ? `${changed.join(", ")} and ${last}` : last}.`
}

const reminderFor = (workspace) => reminder(readFileSync(join(workspace, "pipeline.yaml"), "utf8"))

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
  if (option === "--check") {
    const line = await reminderFor(folder)
    if (line) console.log(line)
    return
  }
  const { cwd } = JSON.parse(await call())
  const line = await reminderFor(process.env.CLAUDE_PROJECT_DIR || cwd)
  if (line) console.log(JSON.stringify({ systemMessage: line }))
}

// No pipeline.yaml, broken input, a plugin file that is missing: the session starts as without the reminder
main(process.argv.slice(2)).catch(() => {})
