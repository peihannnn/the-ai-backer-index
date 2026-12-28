// What every star page draws: the investors, the companies they back, and each investment with its records. No browser code, so tests can use it.
import { claimOf, openingRecord, readLink } from '../lib/explore.js'
import { dating, marks } from './dates.js'
// The four or five investments whose records need a word beside them.
const CAVEAT = { 'jane-street-capital>coreweave': 'Bought existing shares, not a funding round', 'macquarie-capital>coreweave': 'Bought existing shares, not a funding round', 'coreweave>eleutherai': 'Computing power, not money', 'founders-fund>palantir': 'The source mentions it only in passing' }
/** Investors that are easily taken for one another, and are counted apart. */
export const RELATED = { google: 'CapitalG and GV', capitalg: 'Google and GV', gv: 'Google and CapitalG', openai: 'the OpenAI Startup Fund', 'openai-startup-fund': 'OpenAI', 'jeff-bezos': 'Bezos Expeditions', 'bezos-expeditions': 'Jeff Bezos', intel: 'Intel Capital', 'intel-capital': 'Intel', salesforce: 'Salesforce Ventures', 'salesforce-ventures': 'Salesforce' }
const STANDING = { commitment: 'Promised when reported', 'term sheet': 'Term sheet, not yet closed', proposed: 'Proposed, not yet closed' }
export const plainName = (c) => c.name.replace(/ \(.*/, '')
/** What to say beside a tie whose records are weaker than a plain report. */
const caveatOf = (l, records) => CAVEAT[`${l.from}>${l.to}`] ?? (l.type === 'unconfirmed' ? 'Not confirmed' : records.every((r) => r.standing) ? STANDING[records[0].standing] : records.every((r) => r.reported) ? 'Reported by the press, not confirmed' : null)

/** The records of one tie, read the way every other page reads them: the one that opens first, then the rest, latest first. */
export const readTie = (atlas, evidence, l) => { const list = readLink(atlas, evidence, l), opening = openingRecord(atlas, evidence, l); return [...list].sort((p, q) => (q.key === opening.key) - (p.key === opening.key)) }

const made = new WeakMap()
/** The whole chart, worked out once for each pair of files. */
export function starData(atlas, evidence) {
  if (made.has(evidence)) return made.get(evidence)
  const all = new Map(atlas.companies.map((c) => [c.id, { id: c.id, name: plainName(c), full: c.name, names: c.names, g: c.group, country: c.country, founded: c.founded, by: new Map(), backs: new Map() }])), when = dating(atlas)
  for (const l of atlas.links) if (l.type === 'investment') {
    const a = all.get(l.from), b = all.get(l.to), records = l.evidence.map((i) => evidence[i]), dates = marks(records, when)
    const tie = { a, b, records, dates, first: dates[0] ?? null, opening: dates[0] ? records.find((r) => when(r)?.key === dates[0].key) : null, read: () => readTie(atlas, evidence, l), caveat: caveatOf(l, records) }
    a.backs.set(b, tie); b.by.set(a, tie)
  }
  const investors = [...all.values()].filter((c) => c.backs.size).sort((a, b) => b.backs.size - a.backs.size || a.name.localeCompare(b.name))
  const companies = [...all.values()].filter((c) => c.by.size).sort((a, b) => b.by.size - a.by.size || a.name.localeCompare(b.name))
  const data = { all, investors, companies, ties: investors.flatMap((c) => [...c.backs.values()]), when }
  made.set(evidence, data); return data
}

// --- Connect: the shortest way from one name to another ---
const WORD = { investment: 'invested in', supply: 'supplied', partnership: 'partnered with', acquisition: 'acquisition of', ownership: 'parent of', people: 'staff went to' }, ORDER = Object.keys(WORD)
/** Every tie that joins two names. Rivals, lawsuits and unconfirmed ties do not. */
export function web(atlas, money = false) {
  const near = new Map(), put = (a, b, l) => { const m = near.get(a) ?? near.set(a, new Map()).get(a); m.set(b, [...(m.get(b) ?? []), l]) }
  for (const l of atlas.links) if (money ? l.type === 'investment' : l.type in WORD) { put(l.from, l.to, l); put(l.to, l.from, l) }
  for (const m of near.values()) for (const ls of m.values()) ls.sort((p, q) => ORDER.indexOf(p.type) - ORDER.indexOf(q.type) || q.evidence.length - p.evidence.length)
  return near
}
/** How many steps every name is from this one. */
export function stepsFrom(near, from) {
  const far = new Map([[from, 0]]), queue = [from]
  for (const c of queue) for (const n of near.get(c)?.keys() ?? []) if (!far.has(n)) { far.set(n, far.get(c) + 1); queue.push(n) }
  return far
}
/** Up to `most` of the shortest routes, the best documented first. Each route is a list of ids. */
export function routes(near, from, to, most = 24) {
  const far = stepsFrom(near, to); if (!far.has(from) || from === to) return []
  const out = [], walk = (path) => {
    if (out.length >= 400) return
    const at = path.at(-1); if (at === to) { out.push(path); return }
    for (const n of near.get(at).keys()) if (far.get(n) === far.get(at) - 1) walk([...path, n])
  }
  walk([from])
  const proof = (p) => p.slice(1).reduce((n, id, i) => { const ls = near.get(p[i]).get(id); return n + Math.min(4, ls.reduce((m, l) => m + l.evidence.length, 0)) + (ls[0].type === 'investment' ? 2 : 0) }, 0)
  return out.map((p) => ({ p, n: proof(p) })).sort((a, b) => b.n - a.n || a.p.join().localeCompare(b.p.join())).slice(0, most).map((x) => x.p)
}
/** One tie in two or three words, and which way it runs when read from `from`. */
export const word = (l, from) => ({ say: WORD[l.type], way: l.type === 'partnership' ? 0 : l.from === from ? 1 : -1, money: l.type === 'investment' })
export const sayTie = claimOf
export const proofOf = (atlas, evidence, l) => ({ read: () => readTie(atlas, evidence, l), caveat: caveatOf(l, l.evidence.map((i) => evidence[i])) })

// --- Time machine: every dated investment, in the first year on record ---
export function years(data) {
  const dated = data.ties.filter((t) => t.first), from = Math.min(...dated.map((t) => Math.floor(t.first.t))), to = Math.max(...dated.map((t) => Math.floor(t.first.t)))
  return { none: data.ties.length - dated.length, list: Array.from({ length: to - from + 1 }, (_, i) => {
    const y = from + i, ties = dated.filter((t) => Math.floor(t.first.t) === y), tally = (of) => [...ties.reduce((m, t) => m.set(of(t), (m.get(of(t)) ?? 0) + 1), new Map())].map(([c, n]) => ({ c, n })).sort((p, q) => q.n - p.n || p.c.name.localeCompare(q.c.name))
    return { y, ties, into: tally((t) => t.b), by: tally((t) => t.a) }
  }) }
}

// --- Play: questions made from the records, so every right answer has a source ---
const pick = (list, rnd) => list[Math.floor(rnd() * list.length)], mix = (list, rnd) => list.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
const PLAN = ['who', 'missing', 'who', 'first', 'who', 'missing', 'first', 'who']
/** Eight questions, easier ones first. */
export function quiz(data, rnd) {
  const known = data.investors.filter((i) => i.backs.size >= 4), used = new Set(), out = [], fresh = (list) => { const l = list.filter((x) => !used.has(x)), x = pick(l.length ? l : list, rnd); used.add(x); return x }
  const askable = data.companies.filter((c) => { const y = [...c.by.values()].filter((t) => t.first).map((t) => Math.floor(t.first.t)); return y.filter((n) => n > Math.min(...y)).length >= 3 })
  PLAN.forEach((kind, i) => {
    const level = i < 3 ? known.slice(0, 12) : i < 6 ? known.slice(0, 24) : known
    if (kind === 'first') {
      const c = fresh(askable), by = [...c.by.values()].filter((t) => t.first), start = Math.min(...by.map((t) => Math.floor(t.first.t)))
      // Only one of the four may belong to the first year, and the others have to be clearly later.
      const right = by.filter((t) => Math.floor(t.first.t) === start).sort((p, q) => q.a.backs.size - p.a.backs.size)[0], later = by.filter((t) => Math.floor(t.first.t) > start).sort((p, q) => q.a.backs.size - p.a.backs.size)
      out.push({ kind, about: c, right: right.a, tie: right, options: mix([right.a, ...mix(later.slice(0, 8), rnd).slice(0, 3).map((t) => t.a)], rnd) })
    } else {
      const me = fresh(level), own = [...me.backs.keys()]
      if (kind === 'who') { const others = known.filter((o) => o !== me && !own.every((c) => o.backs.has(c))).sort((p, q) => Math.abs(p.backs.size - own.length) - Math.abs(q.backs.size - own.length)).slice(0, 9); out.push({ kind, about: me, right: me, tie: me.backs.get(own[0]), options: mix([me, ...mix(others, rnd).slice(0, 3)], rnd) }) }
      else { const gone = pick(own.toSorted((p, q) => q.by.size - p.by.size).slice(0, 6), rnd), others = data.companies.filter((c) => !me.backs.has(c) && c !== me).sort((p, q) => (q.g === gone.g) - (p.g === gone.g) || q.by.size - p.by.size).slice(0, 8); out.push({ kind, about: me, right: gone, tie: me.backs.get(gone), options: mix([gone, ...mix(others, rnd).slice(0, 3)], rnd) }) }
    }
  })
  return out
}
