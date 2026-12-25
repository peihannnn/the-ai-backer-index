// Which record of a tie comes first, and who backs the most companies. No browser code, so tests can use it.
import { evidenceDate } from './atlas.js'

// The one piece of evidence to show in a line or two: a whole, short, recent quote if there is one,
// and a press report only if nothing firmer exists.
const whole = (e) => /[.!?”"]$/.test(e.quote)
const rank = (e) => (!e.quote ? 1 : !whole(e) ? 0 : e.quote.length > 200 ? 2 : 3) - (e.reported ? 2.5 : 0)
export const recordsOf = (evidence, link) => link.evidence.map((i) => evidence[i]).sort((a, b) => rank(b) - rank(a) || evidenceDate(b) - evidenceDate(a))

// Who put money into the most companies here, and which ones.
export function topBackers(atlas, most) {
  const into = new Map()
  for (const l of atlas.links) if (l.type === 'investment') into.set(l.from, (into.get(l.from) ?? new Set()).add(l.to))
  return [...into].map(([id, to]) => ({ c: atlas.byId.get(id), n: to.size, to: [...to].map((t) => atlas.byId.get(t)).sort((a, b) => b.degree - a.degree) }))
    .sort((a, b) => b.n - a.n || b.c.degree - a.c.degree).slice(0, most)
}
