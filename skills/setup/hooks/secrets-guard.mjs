// Secrets guard: blocks access to an env file (.env, .env.<suffix>, <name>.env), by a file tool or by a command.
// Text that only mentions one passes, and so do .envrc and templates (.example, .sample, .template).
import { hook, shellCommands } from "./hook-tools.mjs"

const PATH_FIELD = /^(file_?path|notebook_path|path|paths|glob|uri|source|destination)$/i

// Commands whose words are text, or that only look whether a file is there
const TEXT_ONLY = new Set(["echo", "printf", "ls", "test", "[", "[[", "which", "mkdir", ":"])
const GIT_TEXT_ONLY = new Set(["check-ignore", "log", "status", "ls-files"])
// Commands whose first plain word is a pattern or a script, not a file
const PATTERN_FIRST = new Set(["grep", "egrep", "fgrep", "rg", "ag", "sed", "awk", "gawk", "jq", "yq", "perl"])
const PATTERN_OPTION = new Set(["-e", "--regexp", "--expression"])
const TEXT_OPTION = new Set(["-m", "--message", "-t", "--title", "-b", "--body", "-e", "--regexp", "--expression", "--grep"])

hook("Secrets guard", ({ tool_name, tool_input = {} }) => {
  const file = (tool_input.command === undefined ? pathsOf(tool_name, tool_input) : filesOf(tool_input.command)).find(isEnvFile)
  if (file) return `access to an env file is blocked (${file}). The PM can run the command or open the file.`
})

function isEnvFile(path) {
  const name = path.split(/[/\\]/).at(-1).toLowerCase()
  if (/\.(example|sample|template)$/.test(name) || /^(process|deno|bun|import\.meta)\.env$/.test(name)) return false
  return /^\.env(\.[\w-]+)*$/.test(name) || /^\.env\.?[*?[{]/.test(name) || /^[\w.*-]+\.env$/.test(name)
}

function pathsOf(tool, input) {
  const fields = Object.entries(input).filter(([field]) => PATH_FIELD.test(field) || (tool === "Glob" && field === "pattern"))
  return fields.flatMap(([, value]) => value).filter((value) => typeof value === "string")
}

/** The files a command line names as its own: arguments and targets of redirections. */
function filesOf(line) {
  return shellCommands(line).flatMap(({ words, files }) => [...files, ...fileArguments(words).flatMap(filesIn)])
}

/** `--env-file=.env`, `file=@.env` and `HEAD:.env` name a file inside a word. */
function filesIn(word) {
  return word.includes("://") ? [] : word.split(/[=@:,]/)
}

function fileArguments([program = "", ...args]) {
  const name = program.split("/").at(-1)
  if (TEXT_ONLY.has(name)) return []
  if (name === "git" && args.some((arg) => GIT_TEXT_ONLY.has(arg))) return []
  if (name === "find" && !args.some((arg) => /^-(exec|execdir|ok|delete)$/.test(arg))) return []

  let patternDue = PATTERN_FIRST.has(name) && !args.some((arg) => PATTERN_OPTION.has(arg))
  const takesText = name === "git" || name === "gh" || PATTERN_FIRST.has(name)
  const found = []
  for (let i = 0; i < args.length; i++) {
    if (takesText && TEXT_OPTION.has(args[i])) i++
    else if (patternDue && !args[i].startsWith("-")) patternDue = false
    else found.push(args[i])
  }
  return found
}
