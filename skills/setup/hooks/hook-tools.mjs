// Shared by the three hooks: reading the call, answering Claude Code, and splitting a shell command.
// Needs only Node. An accident guard, not a security boundary.
import { readFileSync } from "node:fs"

/**
 * Runs `check` on the tool call from stdin. `check` returns nothing to let the call through, or the refusal in words.
 * When the check itself fails, the call goes through and the reason is shown: a broken hook must not stop all work.
 */
export function hook(name, check) {
  try {
    const refusal = check(JSON.parse(readFileSync(0, "utf8")))
    if (!refusal) return
    const reason = `${name}: ${refusal}`
    answer({
      systemMessage: reason,
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason },
    })
  } catch (error) {
    answer({ systemMessage: `${name}: could not check this action (${error.message}); it was let through.` })
  }
}

function answer(output) {
  process.stdout.write(JSON.stringify(output))
}

/**
 * Splits a shell command line into its simple commands: `{ words, files, text }`.
 * `files` are the targets of redirections. Comments and the bodies of here-documents are text and left out;
 * commands inside `$(…)` and backticks are listed as commands of their own.
 * What another program runs (`bash -c "…"`, a script) stays one word: unclear, so the guards let it through.
 */
export function shellCommands(line) {
  const commands = []
  const heredocs = [] // delimiters whose bodies start after the next line break
  let words = []
  let files = []
  let word // undefined between words, so that "" is a word
  let redirect = "" // the operator that waits for its target
  let start = 0
  let i = 0

  const endWord = () => {
    if (word === undefined) return
    if (redirect === "<<" || redirect === "<<-") heredocs.push({ end: word, tabs: redirect === "<<-" })
    else if (redirect === "<<<") {
      // a here-string is text
    } else if (redirect) files.push(word)
    else words.push(word)
    word = undefined
    redirect = ""
  }
  const endCommand = () => {
    endWord()
    if (words.length || files.length) commands.push({ words: withoutPrefixes(words), files, text: line.slice(start, i).trim() })
    words = []
    files = []
    redirect = ""
  }
  const substitution = () => {
    // at "$(" or "`": lists the inner commands, moves behind the end, keeps the source as the word's text
    const from = i
    let inner
    if (line[i] === "`") {
      const end = line.indexOf("`", i + 1)
      inner = line.slice(i + 1, end === -1 ? line.length : end)
      i = end === -1 ? line.length : end + 1
    } else {
      const end = closingBracket(line, i + 2)
      inner = line.slice(i + 2, end)
      i = end + 1
    }
    commands.push(...shellCommands(inner))
    word = (word ?? "") + line.slice(from, i)
  }

  while (i < line.length) {
    const char = line[i]
    if (char === "\\") {
      if (line[i + 1] !== "\n") word = (word ?? "") + (line[i + 1] ?? "")
      i += 2
    } else if (char === "'") {
      const end = line.indexOf("'", i + 1)
      word = (word ?? "") + line.slice(i + 1, end === -1 ? line.length : end)
      i = end === -1 ? line.length : end + 1
    } else if (char === '"') {
      word ??= ""
      i++
      while (i < line.length && line[i] !== '"') {
        if (line[i] === "\\") {
          word += line[i + 1] ?? ""
          i += 2
        } else if (line[i] === "`" || line.startsWith("$(", i)) substitution()
        else word += line[i++]
      }
      i++
    } else if (char === "`" || line.startsWith("$(", i)) substitution()
    else if (char === "#" && word === undefined) {
      while (i < line.length && line[i] !== "\n") i++
    } else if (char === "\n") {
      endCommand()
      i++
      while (heredocs.length) i = afterHeredoc(line, i, heredocs.shift())
      start = i
    } else if (/\s/.test(char)) {
      endWord()
      i++
    } else if (char === "<" || char === ">" || line.startsWith("&>", i)) {
      if (word !== undefined && /^\d+$/.test(word)) word = undefined // the "2" of "2>"
      endWord()
      redirect = line.slice(i).match(/^(?:<<<|<<-|<<|<>|&>>|&>|>>|>\||<|>)/)[0]
      i += redirect.length
      if (line[i] === "&") {
        // ">&2" copies a stream, it names no file
        i++
        while (/[\d-]/.test(line[i] ?? "")) i++
        redirect = ""
      } else if (line[i] === "(") {
        redirect = "" // "<(…)" runs commands
      }
    } else if (/[;&|()]/.test(char)) {
      endCommand()
      i++
      start = i
    } else {
      word = (word ?? "") + char
      i++
    }
  }
  endCommand()
  return commands
}

/** The end of "$(…)". The body of a here-document inside it is text and may hold any quote or bracket. */
function closingBracket(line, from) {
  let depth = 1
  let quote = ""
  const heredocs = []
  for (let i = from; i < line.length; i++) {
    const char = line[i]
    const heredoc = quote ? undefined : line.slice(i).match(/^<<(-?)\s*(['"]?)([\w.-]+)\2/)
    if (heredoc && line[i - 1] !== "<") {
      heredocs.push({ end: heredoc[3], tabs: heredoc[1] === "-" })
      i += heredoc[0].length - 1
    } else if (char === "\n" && !quote && heredocs.length) {
      let next = i + 1
      while (heredocs.length) next = afterHeredoc(line, next, heredocs.shift())
      i = next - 1
    } else if (char === "\\") i++
    else if (quote) quote = char === quote ? "" : quote
    else if (char === "'" || char === '"') quote = char
    else if (char === "(") depth++
    else if (char === ")" && --depth === 0) return i
  }
  return line.length
}

function afterHeredoc(line, from, { end, tabs }) {
  let i = from
  while (i < line.length) {
    const next = line.indexOf("\n", i)
    const row = line.slice(i, next === -1 ? line.length : next)
    i = next === -1 ? line.length : next + 1
    if ((tabs ? row.replace(/^\t+/, "") : row) === end) break
  }
  return i
}

const PREFIXES = new Set(["sudo", "command", "env", "time", "nohup", "exec", "builtin", "if", "then", "else", "elif", "while", "until", "do", "!", "{"])

/** Drops what may stand before the program: `A=b`, `sudo`, `then` and the like. */
function withoutPrefixes(words) {
  let from = 0
  while (from < words.length && (PREFIXES.has(words[from]) || /^\w+=/.test(words[from]))) from++
  return words.slice(from)
}
