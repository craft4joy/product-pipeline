/**
 * The state table of `skills/ask-product-pipeline/SKILL.md` as code, so a test can hold the table to sample progress files.
 * The skill itself is prose; this is the test's reading of its table.
 */
export function stateOf(progress: string): number {
  const lines = progress.split("\n").filter((line) => line.trim() !== "")
  const last = lines.at(-1) ?? ""
  const open = last.match(/spec reviewed, version \d+, (\d+) open questions?$/)
  if (open) return Number(open[1]) > 0 ? 6 : 7
  if (/plan written$/.test(last)) return 8
  if (/build done$/.test(last)) return 9
  if (/merge request created$/.test(last)) return 10
  if (/build discarded$/.test(last)) return 11
  if (/released$/.test(last)) return 12
  if (/answers saved, spec not generated again$/.test(last)) return 6
  if (/spec generated, version \d+$/.test(last)) return lines.some((line) => /spec reviewed, version \d+/.test(line)) ? 7 : 5
  if (/all modules done$/.test(last)) return 4
  if (/capability map written$|module ".+" done$/.test(last)) return 3
  if (/broad step done$/.test(last)) return 2
  return 1 // no line, or `intent saved`
}

/** A round of changes is open when its last `Round <n>:` line in `wanted-changes.md` is neither `built` nor `not built`. */
export function roundIsOpen(wantedChanges: string): boolean {
  const last = wantedChanges.split("\n").filter((line) => /^Round \d+: /.test(line)).at(-1)
  return last !== undefined && !/: (not )?built$/.test(last.trimEnd())
}
