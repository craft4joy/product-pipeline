/** Format problems of one rule file (references/rules-format.md). */
export function ruleProblems(file: string, text: string): string[] {
  const lines = text.split("\n")
  const problems: string[] = []
  const title = lines.findIndex((line) => line.startsWith("# "))
  const firstSection = lines.findIndex((line) => line.startsWith("## "))
  const statement = lines.slice(title + 1, firstSection < 0 ? undefined : firstSection).filter((line) => line.trim() !== "")
  if (title < 0) problems.push(`${file}: the rule's name is missing as a '# ' heading`)
  if (statement.length === 0) problems.push(`${file}: the rule's statement is missing under its heading`)

  const itemsOf = (section: string) => {
    const start = lines.indexOf(`## ${section}`)
    const end = lines.findIndex((line, index) => index > start && line.startsWith("## "))
    return start < 0 ? [] : lines.slice(start + 1, end < 0 ? undefined : end).filter((line) => line.startsWith("- ") && line !== "- None")
  }
  const items = itemsOf("Generalises")
  for (const item of items)
    if (!/^- [^(]+ \([A-Z]+-\d+\)/.test(item)) problems.push(`${file}: name each behaviour, as '<name> (<ID>)': ${item}`)
  if (items.length < 2 && itemsOf("Comes from").length === 0) problems.push(`${file}: a rule generalises at least two behaviours, found ${items.length}`)
  return problems
}
