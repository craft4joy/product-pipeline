// Git guardrails: blocks git commands that throw work away, also on the remote. Commits and a normal push pass.
// Text that only mentions such a command passes, and so does a command of which it is unclear what it runs.
// Adapted from mattpocock/skills `git-guardrails-claude-code`.
import { hook, shellCommands } from "./hook-tools.mjs"

const GLOBAL_WITH_VALUE = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--exec-path", "--config-env"])
const EVERYTHING = new Set([".", "./", ":/", "*", ":/*"])

hook("Git guardrails", ({ tool_input }) => {
  for (const { words, text } of shellCommands(tool_input?.command ?? "")) {
    const rule = /(?:^|\/)git$/.test(words[0] ?? "") && brokenRule(...subcommand(words))
    if (rule) return `\`${rule}\` is blocked (${text}). The PM can run the command.`
  }
})

/** `git -C x push origin` → ["push", ["origin"]] */
function subcommand(words) {
  let i = 1
  while (words[i]?.startsWith("-")) i += GLOBAL_WITH_VALUE.has(words[i]) ? 2 : 1
  return [words[i], words.slice(i + 1)]
}

function brokenRule(name, args) {
  if (name === "push") args = withoutPushOptionValues(args)
  const end = args.indexOf("--")
  const options = (end === -1 ? args : args.slice(0, end)).filter((arg) => arg.startsWith("-"))
  const paths = args.filter((arg) => !arg.startsWith("-"))
  const has = (long, short) => options.some((option) => option === long || (short && /^-[A-Za-z]+$/.test(option) && option.includes(short)))
  const everything = paths.some((path) => EVERYTHING.has(path))

  if (name === "push" && !has("--dry-run", "n")) {
    const forced = options.some((option) => option.startsWith("--force-with-lease=")) || paths.some((path) => path.startsWith("+"))
    if (forced || has("--force", "f") || has("--force-with-lease")) return "git push --force"
    if (has("--mirror")) return "git push --mirror"
    if (has("--delete", "d") || has("--prune") || paths.some((path) => /^:./.test(path))) return "git push --delete"
  }
  if (name === "reset" && has("--hard")) return "git reset --hard"
  if (name === "clean" && has("--force", "f") && !has("--dry-run", "n")) return "git clean --force"
  if (name === "branch" && (has("", "D") || (has("--delete", "d") && has("--force", "f")))) return "git branch -D"
  if (name === "checkout" && (everything || has("--force", "f"))) return "git checkout of all changes"
  if (name === "restore" && everything && (!has("--staged", "S") || has("--worktree", "W"))) return "git restore of all changes"
}

/** The value of `-o` is not read as options or as a refspec: `-oforce` → `-o`, `-o :x` → `-o` */
function withoutPushOptionValues(args) {
  const kept = []
  for (let i = 0; i < args.length; i++) {
    const cluster = /^-[A-Za-z]*?o/.exec(args[i])?.[0]
    kept.push(cluster ?? args[i])
    if (args[i] === cluster || args[i] === "--push-option") i++
  }
  return kept
}
