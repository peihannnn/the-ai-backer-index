// The first homepage, the quiz and the industry pages are gone. Their addresses lead to the page that now answers the same question.
import { KINDS, whoId } from './creatures.js'
import { parseHash } from './explore.js'
import { topBackers } from './journey.js'
import type { Atlas, Company } from './types.ts'

/** Where an old address leads now, or null if it isn't one, or if the companies are needed to tell and haven't arrived. */
export function forward(hash: string, atlas: Atlas | null): string | null {
  const { parts } = parseHash(hash) as { parts: string[] }, [first, id, other] = parts.map(encodeURIComponent)
  // One company's investors, with the chosen one open.
  if (first === 'who') return id ? `#/company/${id}${other ? `/${other}/funded` : ''}` : '#/'
  // Everything one investor backed.
  if (first === 'backs') return id ? `#/company/${id}/backs` : '#/sea'
  if (first !== 'sea' || !atlas) return null
  // "Who backs the most AI companies?" opens on the answer.
  if (id === 'most') return `#/sea/${(topBackers(atlas, 1)[0] as { c: Company }).c.id}?filter=backs`
  // An industry opens on its best-connected company.
  const group = Object.keys(KINDS).find((g) => whoId(g) === id)
  return group ? `#/sea/${atlas.companies.filter((c) => c.group === group).reduce((a, b) => (b.degree > a.degree ? b : a)).id}` : null
}
