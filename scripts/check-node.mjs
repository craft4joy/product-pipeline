// Usage: node scripts/check-node.mjs
// Exits 1 and names the needed version when this Node is too old for the plugin's scripts.
// Plain JavaScript on purpose: an old Node must be able to run it.
import { readFileSync, realpathSync } from "node:fs"
import { fileURLToPath } from "node:url"

/** Empty when `version` satisfies `range` (`>=major.minor`), else what to tell the PM. */
export function nodeProblem(version, range) {
  const needed = range.replace(/^>=\s*/, "")
  const [major, minor] = version.split(".").map(Number)
  const [neededMajor, neededMinor = 0] = needed.split(".").map(Number)
  const enough = major > neededMajor || (major === neededMajor && minor >= neededMinor)
  return enough ? "" : `Node ${needed} or later is needed; this is Node ${version}.`
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url) // `import.meta.main` is missing in an old Node
if (isMain) {
  const { engines } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
  const problem = nodeProblem(process.versions.node, engines.node)
  if (problem) {
    console.error(problem)
    process.exit(1)
  }
}
