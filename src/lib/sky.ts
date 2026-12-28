// Where everything on the homepage's sky goes. Plain numbers, so it can be tested without a browser.
// Nothing here is decoration: a star is a company or an investor on record, and a line is an investment on record.
export interface Point { x: number; y: number }
export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Named extends Point { /** Which of the given names this is. */ index: number; /** Where the name starts and ends. The star is just before it. */ from: number; to: number }
export interface Cluster extends Point { index: number; spokes: Point[]; labelY: number }
interface Request {
  width: number; height: number; phone: boolean; /** Two lines at each of the two companies, not one. */ labelled?: boolean
  /** How far the world goes on beyond each side of the window. */ beyond: Point
  /** Room kept free for words above and below the map. */ top: number; bottom: number; /** Where those words are. */ words: Box[]
  /** Widths of the shared investors' names. */ names: number[]; row: number
  /** How many investors only the left and only the right company have. */ only: [number, number]; titles: [number, number]
  /** The other companies. The first ones get the places nearest to the middle. */ others: { investors: number; label: number }[]; /** Companies and investors shown as a single star. */ singles: number
}

/** The same sky every time, for the same window and pair. */
function dice(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 } }
const grow = (b: Box, by: number): Box => ({ x0: b.x0 - by, y0: b.y0 - by, x1: b.x1 + by, y1: b.y1 + by })
const meet = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1
/** Whether a straight line passes through a box. */
export function hits(a: Point, b: Point, box: Box): boolean {
  let low = 0, high = 1
  for (const [p, d, min, max] of [[a.x, b.x - a.x, box.x0, box.x1], [a.y, b.y - a.y, box.y0, box.y1]] as const) {
    if (!d) { if (p < min || p > max) return false; continue }
    const [s, t] = [(min - p) / d, (max - p) / d]
    low = Math.max(low, Math.min(s, t)); high = Math.min(high, Math.max(s, t))
  }
  return low < high
}

/** A thread of light: it leaves the investor level, so it stays clear of the other names, and bends into the company. */
const bend = (from: Point, to: Point): [Point, Point, Point, Point] => { const dx = to.x - from.x; return [from, { x: from.x + dx * 0.5, y: from.y }, { x: to.x - dx * 0.26, y: to.y + (from.y - to.y) * 0.34 }, to] }
export const thread = (from: Point, to: Point): string => { const [a, b, c, d] = bend(from, to); return `M${a.x} ${a.y}C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}` }
/** One soft arc, for the far reaches between an investor and another company. */
export const arc = (a: Point, b: Point): string => { const [dx, dy] = [b.x - a.x, b.y - a.y]; return `M${a.x} ${a.y}Q${(a.x + b.x) / 2 - dy * 0.14} ${(a.y + b.y) / 2 + dx * 0.14} ${b.x} ${b.y}` }
const pieces = (from: Point, to: Point, n: number): [Point, Point][] => {
  const [a, b, c, d] = bend(from, to), at = (t: number): Point => { const u = 1 - t, [p, q, r, s] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return { x: p * a.x + q * b.x + r * c.x + s * d.x, y: p * a.y + q * b.y + r * c.y + s * d.y } }
  return Array.from({ length: n }, (_, i) => [at(i / n), at((i + 1) / n)])
}

export function layoutSky({ width, height, phone, labelled, beyond, top, bottom, words, names, row, only, titles, others, singles }: Request) {
  const w = width, middle = phone ? height / 2 - 26 : top + (height - top - bottom) / 2, tall = (names.length * row) / 2
  const ends: [Point, Point] = phone
    ? [{ x: 30, y: middle - tall - 18 }, { x: width - 30, y: middle + tall + 18 }]
    : [{ x: w * 0.2, y: middle - height * 0.07 }, { x: w * 0.8, y: middle + height * 0.07 }]
  // A long company name needs room beside its star.
  if (!phone) { ends[0].x = Math.max(ends[0].x, titles[0]); ends[1].x = Math.min(ends[1].x, width - titles[1] - 8) }
  const mid = (ends[0].x + ends[1].x) / 2, n = names.length

  // The names form a lens between the two companies: the longest in the middle, the shortest at the tips. That keeps the lines off
  // the names. What still touches is solved by trading places.
  const seat = (index: number, at: number): Named => {
    const y = middle + (at - (n - 1) / 2) * row, lean = phone ? 0 : (y - middle) * 0.08 + Math.sin(at * 2.4) * 9
    return { index, x: mid + lean - names[index]! / 2 - 8, y, from: mid + lean - names[index]! / 2 + 7, to: mid + lean + names[index]! / 2 + 7 }
  }
  const box = (s: Named): Box => ({ x0: s.x - 4, x1: s.to + 2, y0: s.y - 8, y1: s.y + 8 })
  const touching = (seats: Named[]) => seats.reduce((sum, s) => sum + seats.filter((o) => o !== s && [...pieces(s, ends[0], 9), ...pieces({ x: s.to + 7, y: s.y }, ends[1], 9)].some(([p, q]) => hits(p, q, box(o)))).length, 0)
  const order: number[] = []
  names.map((_, i) => i).sort((a, b) => names[b]! - names[a]!).forEach((i, k) => (k % 2 ? order.push(i) : order.unshift(i)))
  let shared = order.map(seat), clash = touching(shared)
  for (let pass = 0, better = true; clash && better && pass < 6; pass++) {
    better = false
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      [order[i], order[j]] = [order[j]!, order[i]!]
      const next = order.map(seat), now = touching(next)
      if (now < clash) { shared = next; clash = now; better = true } else [order[i], order[j]] = [order[j]!, order[i]!]
    }
  }

  // Then whoever is still in the way steps aside.
  const aside = (s: Named, by: number): Named => ({ ...s, x: s.x + by, from: s.from + by, to: s.to + by })
  const edge = phone ? 52 : 90
  for (let pass = 0; clash && pass < 4; pass++) for (let i = 0; i < n; i++) for (const by of [14, -14, 28, -28, 46, -46, 70, -70]) {
    if (!clash) break
    const moved = aside(shared[i]!, by)
    if (moved.x < ends[0].x + edge || moved.to > ends[1].x - edge) continue
    const next = shared.with(i, moved), now = touching(next)
    if (now < clash) { shared = next; clash = now }
  }

  // The investors of only one company fan out on its far side.
  const roll = dice(7919)
  const fan = (end: Point, count: number, from: number, to: number, reach: number): Point[] => Array.from({ length: count }, (_, i) => {
    const a = ((from + ((i + 0.5) / count) * (to - from)) * Math.PI) / 180, r = reach * (0.52 + [0, 0.36, 0.16, 0.48][i % 4]! * (0.85 + roll() * 0.3))
    return { x: end.x + Math.cos(a) * r, y: end.y + Math.sin(a) * r }
  })
  const reach = phone ? 0 : Math.min(150, w * 0.11)
  const fans: [Point[], Point[]] = phone ? [[], []] : [fan(ends[0], only[0], 78, 184, reach), fan(ends[1], only[1], -100, 6, reach)]

  // Everything the rest of the sky has to stay clear of.
  const taken: Box[] = [...shared.map((s) => grow(box(s), 10)), ...words]
  ends.forEach((e, k) => {
    const t = titles[k]!
    taken.push(phone ? { x0: k ? width - t - 24 : 0, x1: k ? width : t + 24, y0: e.y - 46, y1: e.y + 46 } : k ? { x0: e.x - 24, x1: e.x + t + 20, y0: e.y - 40, y1: e.y + 92 } : { x0: e.x - t - 20, x1: e.x + 24, y0: e.y - 92, y1: e.y + 40 })
    if (fans[k]!.length) { const p = [e, ...fans[k]!]; taken.push(grow({ x0: Math.min(...p.map((q) => q.x)), x1: Math.max(...p.map((q) => q.x)), y0: Math.min(...p.map((q) => q.y)), y1: Math.max(...p.map((q) => q.y)) }, 12)) }
  })
  const lines = shared.flatMap((s) => [...pieces(s, ends[0], 7), ...pieces({ x: s.to + 7, y: s.y }, ends[1], 7)])
  const free = (b: Box) => b.x0 > 6 - beyond.x && b.x1 < width + beyond.x - 6 && b.y0 > 10 - beyond.y && b.y1 < height + beyond.y - 10 && !taken.some((t) => meet(b, t)) && !lines.some(([p, q]) => hits(p, q, b))
  const anywhere = (): Point => ({ x: roll() * (width + 2 * beyond.x) - beyond.x, y: roll() * (height + 2 * beyond.y) - beyond.y })

  // The rest of the universe grows outwards: each company takes the free place nearest to the middle among those it tries.
  const clusters: Cluster[] = []
  if (!phone) others.forEach((o, index) => {
    const r = 20 + Math.sqrt(o.investors) * 7.5, half = Math.max(r, o.label / 2)
    let best: Point | null = null, far = Infinity
    for (let go = 0; go < 16 || (!best && go < 400); go++) {
      const p = anywhere(), away = Math.hypot((p.x - width / 2) / (width / 2 + beyond.x), (p.y - height / 2) / (height / 2 + beyond.y))
      if (away < far && free({ x0: p.x - half, x1: p.x + half, y0: p.y - r, y1: p.y + r + 22 })) { best = p; far = away }
    }
    if (!best) return
    const { x, y } = best, turn = roll() * 6.28
    const spokes = Array.from({ length: o.investors }, (_, i) => { const a = turn + ((i + roll() * 0.55) / o.investors) * 6.28, l = r * (0.42 + roll() * 0.58); return { x: x + Math.cos(a) * l, y: y + Math.sin(a) * l } })
    clusters.push({ index, x, y, spokes, labelY: y + r + 12 }); taken.push({ x0: x - half - 18, x1: x + half + 18, y0: y - r - 18, y1: y + r + 40 })
  })
  const dust = Array.from({ length: singles }, anywhere)
  return { ends, shared, fans, clusters, dust, clash }
}

/** Where the card about one star goes: beside it, where it leaves both companies in view, and always inside the map. */
export function placeCard(star: Box, card: { width: number; height: number }, room: Box, side: 'left' | 'right'): Point {
  const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(Math.max(low, high), v))
  const beside = side === 'right' ? star.x1 + 30 : star.x0 - 30 - card.width, fits = beside >= room.x0 && beside + card.width <= room.x1
  // Without room beside the star, the card goes under it or over it, never on it.
  const under = star.y1 + 18, over = star.y0 - 18 - card.height
  const y = fits ? star.y0 - 24 : side === 'right' ? (under + card.height <= room.y1 ? under : over) : over >= room.y0 ? over : under
  return { x: clamp(beside, room.x0, room.x1 - card.width), y: clamp(y, room.y0, room.y1 - card.height) }
}
