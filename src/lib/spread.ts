// Where everything goes in the homepage drawing. Numbers in, numbers out.
// The two company names in the headline are the ends of every line, so the sentence and the drawing are one thing.
export const TICK = 4
/** Room for the count and its two short lines on each side of the middle, clear of the curves. */
const CAPTION = 112
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
const curve = (x1: number, y1: number, x2: number, y2: number) => `C${x1 + (x2 - x1) * 0.35} ${y1} ${x2} ${y1 * 0.72} ${x2} ${y2}`
const fall = (x1: number, y1: number, x2: number, y2: number) => { const m = (y1 + y2) / 2; return `M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}` }

export interface SpreadInput {
  width: number
  /** How wide the two company names are drawn. */
  words: [number, number]
  /** How far "and" can move sideways before it comes too close to a name. */
  slack: number
  /** How many investors are on record for only the left and only the right company. */
  counts: [number, number]
  /** How wide each shared investor's name is drawn. */
  names: number[]
  /** The height of one name, and where the first one starts. */
  row: number
  top: number
  /** On a phone the company names are on two lines. `rise` is how much higher the left one sits. */
  stacked: boolean
  /** The least height, so short lists still leave the outer lines room to spread. */
  least: number
  rise: number
}

export function layoutSpread({ width, words: [wl, wr], slack, counts, names, row, top, stacked, least, rise }: SpreadInput) {
  const reach = (n: number, w: number) => (stacked ? 12 : clamp(n * 6 + 24, w * 0.5, w - 14))
  // Halfway between the names. Beside a very short name the count would touch the curves, so the middle moves away from it.
  const half = (wl + width - wr) / 2, free = Math.max(0, slack), near = reach(counts[0], wl) + CAPTION, far = width - reach(counts[1], wr) - CAPTION
  const column = Math.max(0, ...names), mid = stacked ? width / 2 : near > far ? half : clamp(clamp(half, near, far), half - free, half + free)
  const edge = [mid - column / 2 - 12, mid + column / 2 + 12] as const
  // However many lines a side has, the curves to the shared names keep room to bend.
  const xl = Math.min(reach(counts[0], wl), Math.max(12, edge[0] - 44)), xr = Math.max(width - reach(counts[1], wr), Math.min(width - 12, edge[1] + 44))
  const depth = top + names.length * row, foot = stacked ? depth : Math.max(depth + 6, least)
  const shared = names.map((w, i) => {
    const y = top + i * row + row / 2
    return { y, left: `M${mid - w / 2 - 10} ${y}L${edge[0]} ${y}${curve(edge[0], y, xl, 10 - rise)}`, right: `M${mid + w / 2 + 10} ${y}L${edge[1]} ${y}${curve(edge[1], y, xr, 10)}` }
  })
  // One short line for each investor found for only one of the two. The slider under them stops at the same places.
  const side = (n: number, right: boolean) => {
    const room = stacked ? width / 2 - 14 : (right ? width - xr : xl) - 26, w = n ? Math.min(room, Math.max(24, n * 11)) : 0
    const x0 = right ? width - w : 0, at = right ? xr + 14 : xl - 14
    return { w, x0, ticks: Array.from({ length: n }, (_, i) => { const x = x0 + (n > 1 ? TICK / 2 + (i / (n - 1)) * (w - TICK) : TICK / 2); return { x, d: stacked ? '' : fall(x, foot, at, 10) } }) }
  }
  return { mid, xl, xr, foot, shared, sides: [side(counts[0], false), side(counts[1], true)] }
}
