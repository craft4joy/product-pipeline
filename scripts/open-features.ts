import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

/** The table "Where a feature stands" of skills/ask-product-pipeline/SKILL.md; a test holds the two to each other. */
const STATES: [RegExp, string][] = [
  [/plan written$/, "Build, plan written"],
  [/build done$/, "Build, build done"],
  [/merge request created$/, "Build, merge request created"],
  [/build discarded$/, "Build, build discarded"],
  [/build checked, \d+ points open, \d+ with the devs$/, "Build, build checked"],
  [/closed without a release$/, "Ship, closed without a release"],
  [/released$/, "Ship, released"],
  [/answers saved, spec not generated again$/, "Spec, open questions"],
  [/spec reviewed, version \d+, 0 open questions$/, "Spec, reviewed"],
  [/spec reviewed, version \d+/, "Spec, open questions"],
  [/spec generated, version \d+, \d+ open questions?$/, "Spec, open questions"],
  [/open questions ignored$/, "Spec, reviewed"],
  [/spec generated, version \d+$/, "Spec, spec generated"],
  [/all modules done$/, "Spec, modules done"],
  [/capability map written$|module ".+" done$/, "Spec, modules in progress"],
  [/broad step done$|constitution alignment (opened|started)$/, "Spec, broad picture done"],
]

/** Phase and state, read from the last line of the progress file. */
export function featureState(progress: string): string {
  const lines = progress.split("\n").map((line) => line.trimEnd()).filter(Boolean)
  const state = STATES.find(([line]) => line.test(lines.at(-1) ?? ""))?.[1] ?? "Spec, opened"
  const wasReviewed = lines.some((line) => /spec reviewed, version \d+/.test(line))
  return state === "Spec, spec generated" && wasReviewed ? "Spec, reviewed" : state
}

const NAMED_IN = ["spec.md", "capability-map.md", "one-pager.md", "design.md", "constitution-check.md"]

function nameOf(folder: string): string {
  for (const file of NAMED_IN) {
    const title = existsSync(join(folder, file)) && readFileSync(join(folder, file), "utf8").match(/^# (?:Spec: |Capability Map: )?(.+)$/m)?.[1]
    if (title) return title.trim()
  }
  return "(no name yet)"
}

/** The oldest first. */
export function openFeatures(workspace: string): { id: string; name: string; state: string }[] {
  const open = join(workspace, "features", "open")
  if (!existsSync(open)) return []
  return readdirSync(open)
    .flatMap((name) => Number(name.match(/^F-(\d+)$/)?.[1]) || [])
    .sort((a, b) => a - b)
    .map((number) => {
      const folder = join(open, `F-${number}`)
      const progress = join(folder, "progress.md")
      return { id: `F-${number}`, name: nameOf(folder), state: featureState(existsSync(progress) ? readFileSync(progress, "utf8") : "") }
    })
}
