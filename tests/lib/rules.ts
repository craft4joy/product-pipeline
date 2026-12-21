/** Format problems of one rule file (references/rules-format.md). */
export function ruleProblems(file: string, text: string): string[] {
  const lines = text.split("\n")
  const problems: string[] = []
  const title = lines.findIndex((line) => line.startsWith("# "))
  const firstSection = lines.findIndex((line) => line.startsWith("## "))
  const statement = lines.slice(title + 1, firstSection < 0 ? undefined : firstSection).filter((line) => line.trim() !== "")
  if (title < 0) problems.push(`${file}: the rule's name is missing as a '# ' heading`)
  if (statement.length === 0) problems.push(`${file}: the rule's statement is missing under its heading`)

  const start = lines.indexOf("## Generalises")
  const end = lines.findIndex((line, index) => index > start && line.startsWith("## "))
  const items = start < 0 ? [] : lines.slice(start + 1, end < 0 ? undefined : end).filter((line) => line.startsWith("- "))
  for (const item of items)
    if (!/^- [^(]+ \([A-Z]+-\d+\)/.test(item)) problems.push(`${file}: name each behaviour, as '<name> (<ID>)': ${item}`)
  if (items.length < 2) problems.push(`${file}: a rule generalises at least two behaviours, found ${items.length}`)
  return problems
}
