// What the index holds and how it was made, counted from the data.
import type { Atlas, Stats } from './types.ts'

const STEPS = [[1, 1], [2, 2], [3, 5], [6, 10], [11, 20], [21, Infinity]] as const

export function coverage(atlas: Atlas) {
  const investments = atlas.links.filter((l) => l.type === 'investment'), backers = new Map<string, Set<string>>()
  for (const l of investments) backers.set(l.to, (backers.get(l.to) ?? new Set()).add(l.from))
  const sizes = [...backers.values()].map((s) => s.size)
  return {
    companies: backers.size,
    investors: new Set(investments.map((l) => l.from)).size,
    records: new Set(investments.flatMap((l) => l.evidence)).size,
    /** How many companies have 1 investor on record, how many have 2, and so on. */
    depth: STEPS.map(([from, to]) => ({ label: from === to ? `${from}` : to === Infinity ? `${from} or more` : `${from} to ${to}`, companies: sizes.filter((n) => n >= from && n <= to).length })),
  }
}
/** The build keeps each record once. What was neither rejected nor kept was a repeat. */
export const repeatsIn = (s: Stats): number => s.reviewed - s.rejected - s.kept
export const collectedOn = (s: Stats): string => new Date(s.collected).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
