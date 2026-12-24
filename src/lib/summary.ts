// The homepage's pair: which two companies it is about, and a short summary of the full comparison on the Compare page.
import { compareInvestors, investorsOf, type ComparedInvestor } from './compare.ts'
import { exploreHash } from './explore.js'
import { shortName } from './world.js'
import type { Atlas } from './types.ts'

export interface Pair { left: string; right: string }
/** How many records one investor has for the left company and for the right one. */
export interface Backer { id: string; name: string; records: [number, number] }
export interface Summary extends Pair { names: [string, string]; shared: Backer[]; leftOnly: Backer[]; rightOnly: Backer[]; total: number; /** Names of the companies with no investor on record. */ missing: string[] }

/** The pair that shares the most investors. */
export const FIRST: Pair = { left: 'openai', right: 'anthropic' }
/** The pair in the address, or the first one if the address doesn't name two companies we have. */
export function pairFrom(atlas: Atlas, { left, right }: { left?: string; right?: string }): Pair {
  return left && right && left !== right && atlas.byId.has(left) && atlas.byId.has(right) ? { left, right } : FIRST
}
export const homeAddress = ({ left, right }: Pair): string => (left === FIRST.left && right === FIRST.right ? '#/' : `#/?${new URLSearchParams({ left, right })}`)
export const compareAddress = ({ left, right }: Pair, investor?: string): string => `#/compare/${left}/${right}${investor ? `?${new URLSearchParams({ investor })}` : ''}`
/** Every recorded investor of one company, as a list. */
export const investorsAddress = (id: string): string => exploreHash({ focus: id, filter: 'funded', view: 'list' })
/** Where all the investors of a summary are listed. Compare has nothing to draw when one company has none on record. */
export const allAddress = (s: Summary): string => (s.total && s.missing.length ? investorsAddress(s.leftOnly.length ? s.left : s.right) : compareAddress(s))

export function summarize(atlas: Atlas, { left, right }: Pair): Summary {
  const investments = atlas.links.filter((l) => l.type === 'investment'), backed = new Map<string, number>()
  for (const l of investments) backed.set(l.from, (backed.get(l.from) ?? 0) + 1)
  const name = (id: string): string => shortName(atlas.byId.get(id)!)
  // Only some names fit, so the investors that backed the most companies come first.
  const ranked = (list: ComparedInvestor[]): Backer[] => list
    .map((x): Backer => ({ id: x.id, name: name(x.id), records: [x.leftEvidence.length, x.rightEvidence.length] }))
    .sort((a, b) => backed.get(b.id)! - backed.get(a.id)! || a.name.localeCompare(b.name, 'en'))
  const c = compareInvestors(left, right, investments), [shared, leftOnly, rightOnly] = [ranked(c.shared), ranked(c.leftOnly), ranked(c.rightOnly)]
  return { left, right, names: [name(left), name(right)], shared, leftOnly, rightOnly, total: shared.length + leftOnly.length + rightOnly.length, missing: [left, right].filter((id) => !investorsOf(id, investments).length).map(name) }
}
