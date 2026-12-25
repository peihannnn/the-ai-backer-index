// What the lines on Explore look like, what the numbers count, and how much of it is drawn. No browser code.
import { neighbours, tieOf } from './atlas.js'
import { FILTERS, ONE_WAY, pairsOf } from './explore.js'
import type { Atlas, Company, Link } from './types.ts'

export type Group = 'funded' | 'backs' | 'business' | 'other'
export type Kind = 'investment' | 'business' | 'other' | 'unconfirmed'
export interface Pair { id: string; company: Company; links: Link[]; link: Link; group: Group; groups: Group[]; weight: number }
export interface Neighbour { company: Company; links: Link[]; count: number }
export type Point = [number, number]

export const GROUPS: { id: Group; name: string; more: string }[] = [
  { id: 'funded', name: 'Funded by', more: 'investors' }, { id: 'backs', name: 'Invested in', more: 'companies' },
  { id: 'business', name: 'Business ties', more: 'business ties' }, { id: 'other', name: 'Other ties', more: 'other ties' },
]
/** The kind of line. An unconfirmed investment never looks like a confirmed one. */
export const lineOf = (l: Link): Kind => (l.type === 'investment' || l.type === 'unconfirmed' ? l.type : ['partnership', 'supply', 'acquisition', 'ownership'].includes(l.type) ? 'business' : 'other')
export const oneWay = (l: Link): boolean => ONE_WAY.has(l.type)
/** The company at the other end. */
export const across = (l: Link, id: string): string => (l.from === id ? l.to : l.from)
/** What the other company is to the one in the middle: when that one acted, and when the other did. */
const IS: Record<Link['type'], [string, string]> = {
  investment: ['backed company', 'investor'], unconfirmed: ['unconfirmed investment', 'unconfirmed investor'], partnership: ['partner', 'partner'], supply: ['customer', 'supplier'],
  acquisition: ['acquisition', 'acquirer'], ownership: ['subsidiary', 'parent company'], people: ['staff from', 'staff went to'], rival: ['rival', 'rival'], legal: ['legal dispute', 'legal dispute'],
}
export function roleOf(l: Link, focus: string, name: string, groups: Group[] = []): string {
  const role = IS[l.type][l.from === focus ? 0 : 1] + (l.type === 'people' ? ` ${name}` : ''), also = groups.find((g) => (g === 'funded' || g === 'backs') && g !== tieOf(l, focus))
  // A company in two groups says so where it is listed the second time.
  return role + (!also ? '' : l.type === 'unconfirmed' ? ' in one round, confirmed in another' : also === 'funded' ? ', also an investor' : `, also backed by ${name}`)
}

/** A company counts once in the total, and once in every group it belongs to. */
export function overlapOf(atlas: Atlas, focus: string) {
  const pairs = pairsOf(atlas, focus) as Pair[], twice = pairs.filter((p) => p.groups.length > 1), sets = new Map<string, Pair[]>()
  for (const p of twice) { const k = p.groups.map((g) => FILTERS.find((f) => f.id === g)!.name).join(' and '); sets.set(k, [...(sets.get(k) ?? []), p]) }
  return { companies: pairs.length, entries: pairs.reduce((s, p) => s + p.groups.length, 0), twice: twice.length, sets: [...sets] }
}

export interface Reach { all: number; here: Neighbour[]; hidden: Neighbour[]; beyond: number }
/** Everyone a company is tied to apart from the one in the middle: drawn now, tied to the middle one but not drawn, and the rest. */
export function reachOf(atlas: Atlas, id: string, focus: string, drawn: Set<string>): Reach {
  const near = new Set((neighbours(atlas, focus) as Neighbour[]).map((n) => n.company.id)), all = (neighbours(atlas, id) as Neighbour[]).filter((n) => n.company.id !== focus), left = all.filter((n) => !drawn.has(n.company.id))
  const hidden = left.filter((n) => near.has(n.company.id))
  return { all: all.length, here: all.filter((n) => drawn.has(n.company.id)), hidden, beyond: left.length - hidden.length }
}

/** How many names a list starts with, and how many more it opens at a time. */
export const stepOf = (small: boolean): number => (small ? 5 : 10)
export const startOf = (group: Group, small: boolean, alone: boolean): number => (small || (!alone && (group === 'business' || group === 'other')) ? 5 : 10)
/** The first of a list, then the ones asked for by name and the chosen one, so that a choice never leaves the page. */
export const shownOf = (all: Pair[], most: number, keep: (string | null | undefined)[]): Pair[] => [...all.slice(0, most), ...all.slice(most).filter((p) => keep.includes(p.id))]

/** An arrowhead: its tip, and the direction it points in, in radians. */
export function headPath([x, y]: Point, a: number, size = 9): string {
  const p = (d: number, s: number) => `${(x - d * Math.cos(a) + s * Math.sin(a)).toFixed(1)} ${(y - d * Math.sin(a) - s * Math.cos(a)).toFixed(1)}`
  return `M${x.toFixed(1)} ${y.toFixed(1)}L${p(size, size * 0.42)}L${p(size, -size * 0.42)}z`
}
/** A path of straight pieces with soft corners. */
export function track(points: Point[]): string {
  const pts = points.filter((p, i) => !i || Math.hypot(p[0] - points[i - 1]![0], p[1] - points[i - 1]![1]) > 1), say = (p: Point) => p.map((v) => v.toFixed(1)).join(' ')
  let d = `M${say(pts[0]!)}`
  for (let i = 1; i < pts.length - 1; i++) {
    const c = pts[i]!, to = (e: Point): Point => { const len = Math.hypot(e[0] - c[0], e[1] - c[1]), r = Math.min(12, len / 2); return [c[0] + ((e[0] - c[0]) * r) / len, c[1] + ((e[1] - c[1]) * r) / len] }
    d += `L${say(to(pts[i - 1]!))}Q${say(c)} ${say(to(pts[i + 1]!))}`
  }
  return d + `L${say(pts.at(-1)!)}`
}
