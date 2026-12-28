// The first homepage, the quiz and the industry pages are gone. Their addresses lead to the page that now answers the same question.
import { KINDS, whoId } from './kinds.ts'
import { exploreHash, parseHash } from './explore.js'
import { topBackers } from './journey.js'
import type { Atlas, Company } from './types.ts'

/** Where an old address leads now, or null if it isn't one, or if the companies are needed to tell and haven't arrived. */
export function forward(hash: string, atlas: Atlas | null): string | null {
  const { parts, query } = parseHash(hash) as { parts: string[]; query: Record<string, string> }, [first, id, other] = parts.map(encodeURIComponent)
  // One company's investors, with the chosen one open.
  if (first === 'who') return id ? `#/company/${id}${other ? `/${other}/funded` : ''}` : '#/'
  // Everything one investor backed.
  if (first === 'backs') return id ? `#/company/${id}/backs` : '#/sea'
  // The homepage was once about two companies. Compare is now.
  if (!first && query.left && query.right) return `#/compare/${encodeURIComponent(query.left)}/${encodeURIComponent(query.right)}`
  if (first !== 'sea' || !atlas) return null
  // "Who backs the most AI companies?" opens on the answer.
  if (id === 'most') return `#/sea/${(topBackers(atlas, 1)[0] as { c: Company }).c.id}?filter=backs`
  // An investment we could not confirm is now filed under other ties. The two may also have a confirmed one, so the record decides.
  if (query.type === 'investment' && other && query.record && atlas.links.some((l) => l.moved?.includes(query.record!) && [l.from, l.to].includes(id!) && [l.from, l.to].includes(other)))
    return exploreHash({ ...query, focus: id, pair: other, type: 'unconfirmed', filter: query.filter && query.filter !== 'all' ? 'other' : 'all' })
  // An industry opens on its best-connected company.
  const group = Object.keys(KINDS).find((g) => whoId(g) === id)
  return group ? `#/sea/${atlas.companies.filter((c) => c.group === group).reduce((a, b) => (b.degree > a.degree ? b : a)).id}` : null
}
