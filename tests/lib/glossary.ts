export type Entry = { term: string; definition: string; avoid: string[] }

const TERM = /^\*\*(.+)\*\*:$/
const AVOID = /^_Avoid_:\s*(.*)$/

/** Entries of a glossary in the format `**Term**:` / definition / `_Avoid_: a, b`. */
export function parseEntries(text: string): { entries: Entry[]; strayLines: number[] } {
  const entries: Entry[] = []
  const strayLines: number[] = []
  let current: Entry | undefined
  let inIntro = false // between the "# " title and the first "## " group: the glossary's description
  let inStrayBlock = false
  text.split("\n").forEach((raw, index) => {
    const line = raw.trim()
    const term = line.match(TERM)
    const avoid = line.match(AVOID)
    if (line.startsWith("# ")) inIntro = true
    if (line.startsWith("## ")) inIntro = false
    if (term) {
      current = { term: term[1], definition: "", avoid: [] }
      entries.push(current)
    } else if (line === "" || line.startsWith("#")) {
      current = undefined
      inStrayBlock = false
    } else if (current && avoid) {
      current.avoid = avoid[1].split(",").map((word) => word.trim()).filter(Boolean)
    } else if (current) {
      current.definition = `${current.definition} ${line}`.trim()
    } else if (!inIntro && !inStrayBlock) {
      strayLines.push(index + 1)
      inStrayBlock = true
    }
  })
  return { entries, strayLines }
}

function sentenceCount(definition: string): number {
  return (definition.match(/[.!?](?=\s|$)/g) ?? []).length
}

export function formatProblems(text: string): string[] {
  const { entries, strayLines } = parseEntries(text)
  const problems = strayLines.map((line) => `line ${line}: an entry must start with a bold term, as **Term**:`)
  for (const entry of entries) {
    if (entry.definition === "") problems.push(`${entry.term}: no definition`)
    else if (sentenceCount(entry.definition) > 2)
      problems.push(`${entry.term}: definition has ${sentenceCount(entry.definition)} sentences, at most 2 allowed`)
  }
  return problems
}
