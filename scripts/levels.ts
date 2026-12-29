// The levels of a constitution: what each one holds, and what counts where two say something about the same point.
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { docsHomeOf, folderOf } from "../skills/setup/scripts/repos.mjs"
import { baseOf, globalRepo, reasonOf } from "../skills/setup/scripts/newest-state.mjs"
import { checksum, CONSTITUTION, entriesOf, type Files, type Part, readCommit, readFolder } from "./constitution-files.ts"
import { featureFiles, isWholeDesign, type Item, type Level, partItems, withHeadOf, withItem } from "./constitution-items.ts"

export type Levels = { global?: Files; globalProblem?: string; product: Files; feature?: { product: Files; global: Files } }

type LevelName = "feature" | Level

/** `overrules` holds the names on its `Overrules:` lines. */
export type Point = { item: Item; level: LevelName; overrules: string[] }

/** An item of a layer. `by` overrules it; `isRemoved`: the feature takes it out. With neither it counts. */
type Weighed = Point & { by?: Point; isRemoved?: true }

/** What a feature holds for the product and for all products are two layers. */
export type Layer = { level: LevelName; meant: Level; files: Files; items: Weighed[] }

/** The entry that is a complete spec template. */
export const TEMPLATE = "Template"

/** The global constitution comes from its last merged commit. The product's comes from the normal folder, or from `product`. */
export function readLevels(workspace: string, { feature, product }: { feature?: string; product?: string } = {}): Levels {
  const file = join(workspace, "pipeline.yaml")
  if (!existsSync(file)) throw new Error("pipeline.yaml is not there; run /setup first.")
  const yaml = readFileSync(file, "utf8")
  const docsHome = docsHomeOf(yaml)
  const folder = product ?? (docsHome && folderOf(workspace, docsHome))
  return {
    ...readGlobal(workspace, yaml),
    product: folder ? readFolder(join(folder, CONSTITUTION)) : new Map(),
    ...(feature && { feature: { product: featureFiles(feature, "product"), global: featureFiles(feature, "global") } }),
  }
}

function readGlobal(workspace: string, yaml: string): Pick<Levels, "global" | "globalProblem"> {
  const repo = globalRepo(workspace, yaml)
  if (!repo) return {}
  if (repo.folder === undefined) return { globalProblem: repo.problem }
  try {
    const global = readCommit(repo.folder, baseOf(repo.folder).ref)
    // its tokens are the one thing that can be broken: found here, it does not stop the step
    partItems(global, "global", "design-system")
    return { global }
  } catch (error) {
    return { globalProblem: reasonOf(error) }
  }
}

/** Whether the files hold a whole design system or spec template, which replaces the more general one entirely. */
export function isComplete(files: Files, part: "design-system" | "spec-template"): boolean {
  return part === "design-system" ? isWholeDesign(files) : entriesOf(files, part).some((entry) => entry.name === TEMPLATE)
}

/**
 * The layers of a part, the one that counts most first, each with its items weighed against those before it. A complete
 * design system or spec template ends the list: what is below it is replaced as a whole.
 *
 * What a feature holds for all products counts in it right away, over the product's own too.
 */
export function layersOf({ feature, product, global }: Levels, part: Part): Layer[] {
  const layers: Omit<Layer, "items">[] = [
    ...(feature ? [{ level: "feature", meant: "product", files: feature.product } as const] : []),
    ...(feature ? [{ level: "feature", meant: "global", files: feature.global } as const] : []),
    { level: "product", meant: "product", files: product },
    ...(global ? [{ level: "global", meant: "global", files: global } as const] : []),
  ]
  const counting: Point[] = []
  const weighed: Layer[] = []
  for (const layer of layers) {
    const removed = layer.level !== "feature" && feature ? partItems(feature[layer.meant], layer.meant, part).filter((item) => item.text === null).map((item) => item.name) : []
    const items = pointsOf(layer, part).map((point): Weighed => {
      const { name } = point.item
      if (removed.includes(name)) return { ...point, isRemoved: true }
      const by = counting.find((other) => other.item.name === name || other.overrules.includes(name))
      return by ? { ...point, by } : point
    })
    weighed.push({ ...layer, items })
    counting.push(...items.filter(counts))
    const isWhole = (part === "design-system" && isComplete(layer.files, part)) || (part === "spec-template" && isComplete(layer.files, part) && !removed.includes(TEMPLATE))
    if (isWhole) break
  }
  return weighed
}

const counts = ({ by, isRemoved }: Weighed): boolean => !by && !isRemoved

function pointsOf({ files, level, meant }: Omit<Layer, "items">, part: Part): Point[] {
  const lines = new Map(entriesOf(files, part).map((entry) => [entry.name, entry.overrules]))
  return partItems(files, meant, part).filter((item) => item.text !== null).map((item) => ({ item, level, overrules: lines.get(item.name) ?? [] }))
}

/** What counts in a part. `overrules` is the nearest item it stands against; `overruled` gives all of them. */
export function effective(levels: Levels, part: Part): { item: Item; level: LevelName; overrules?: Item }[] {
  const all = overruled(levels, part)
  return layersOf(levels, part).flatMap((layer) => layer.items).filter(counts).map(({ item, level }) => {
    const below = all.find(({ by }) => by.level === level && by.item.level === item.level && by.item.name === item.name)
    return { item, level, ...(below && { overrules: below.item }) }
  })
}

/** Every single point that another one overrules; not what a complete part replaces as a whole. */
export function overruled(levels: Levels, part: Part): { item: Item; level: LevelName; by: Point }[] {
  return layersOf(levels, part).flatMap((layer) => layer.items).flatMap(({ item, level, by }) => (by ? [{ item, level, by }] : []))
}

// The effective design system

/** The files of what counts in the design system, put together from the levels. The notes of an import are no part of it. */
export function designFiles(levels: Levels): Files {
  // the most general one first, so that its order and its layout stay
  const layers = layersOf(levels, "design-system").reverse()
  let files: Files = new Map()
  for (const layer of layers)
    for (const point of layer.items.filter(counts)) if (point.item.name !== "file import.json") files = withItem(files, point.item, layer.files)
  const whole = layers.find((layer) => isComplete(layer.files, "design-system"))
  return whole && files.size > 0 ? withHeadOf(files, whole.files) : files
}

/** Changes with what the design system says, not with how its files are written; `none` without one. */
export function designChecksum(levels: Levels): string {
  const points = partItems(designFiles(levels), "product", "design-system").map(({ name, text }) => `${name}\n${text}\n`)
  return points.length > 0 ? checksum(points.sort().join("")) : "none"
}
