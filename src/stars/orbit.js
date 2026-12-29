// Explore: where each tie of one company stands around it. No browser code, so tests can use it.
import { kindOf, neighbours, tieOf } from '../lib/atlas.js'
import { pairsOf } from '../lib/explore.js'
import { BLUE, GOLD, ROSE } from './tones.js'
export const CX = 800, CY = 480, R = 246
/** The four kinds of tie, in the order they go round, and what runs along their lines: 1 towards the middle, -1 away from it. */
export const KINDS = [
  { id: 'funded', name: 'Funded by', c: GOLD }, { id: 'backs', name: 'Invested in', c: ROSE },
  { id: 'business', name: 'Business', c: BLUE }, { id: 'other', name: 'Other ties', c: '#c3a5ff' },
]
const BOTH = new Set(['partnership', 'rival', 'legal'])
/** One star for each company in each kind of tie, so a company with two kinds has two stars. */
export function orbit(atlas, focus, filter = 'all') {
  const groups = KINDS.filter((k) => filter === 'all' || k.id === filter).map((k) => ({ ...k, pairs: pairsOf(atlas, focus, k.id) })).filter((k) => k.pairs.length)
  const n = groups.reduce((s, k) => s + k.pairs.length, 0), gap = groups.length > 1 ? 0.16 : 0, slot = n ? Math.min(0.3, (Math.PI * 2 - gap * groups.length) / n) : 0
  // Few ties do not huddle in one place: what is left of the circle goes between the kinds.
  const rest = (Math.PI * 2 - slot * n) / Math.max(1, groups.length), most = Math.max(1, ...groups.flatMap((k) => k.pairs.map((p) => p.weight)))
  let at = -Math.PI - ((groups[0]?.pairs.length ?? 0) * slot) / 2
  const stars = [], arcs = []
  for (const k of groups) {
    arcs.push({ id: k.id, c: k.c, a: at, b: at + k.pairs.length * slot })
    k.pairs.forEach((p, i) => {
      // The more records, the nearer. Neighbours take turns, so that no star hides another.
      const a = at + (i + 0.5) * slot, near = Math.log(p.weight) / Math.log(most + 1), r = R * (0.88 - 0.36 * near - (i % 3) * 0.075), l = p.link
      stars.push({ key: `${k.id}/${p.id}`, id: p.id, company: p.company, group: k.id, c: k.c, a, r, size: 3 + 2.6 * near, x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r, link: l, kind: kindOf(l), n: p.weight, way: BOTH.has(l.type) ? 0 : l.to === focus ? 1 : -1, unsure: l.type === 'unconfirmed' })
    })
    at += k.pairs.length * slot + rest
  }
  return { stars, arcs, slot, room: (R + 18) * (slot || 1) }
}
/** Which of the others this one is tied to as well. */
export const alsoTied = (atlas, id, focus) => new Set(neighbours(atlas, id).map((n) => n.company.id).filter((x) => x !== focus))
/** The link an address means: the one it names, or else the first of the kind on show. */
export function linkOf(atlas, focus, to, { type, from, filter } = {}) {
  const p = pairsOf(atlas, focus).find((p) => p.id === to); if (!p) return null
  const link = p.links.find((l) => l.type === type && (!from || l.from === from)) ?? p.links.find((l) => tieOf(l, focus) === filter) ?? p.link
  return { link, links: [link, ...p.links.filter((l) => l !== link)], company: p.company, group: tieOf(link, focus) }
}
