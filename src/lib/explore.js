// The logic behind Explore: addresses, the companies one is tied to, and what a piece of evidence
// says about money. No browser code, so tests can use it.
import { TIES, neighbours, otherEnd, tieOf } from './atlas.js'
import { recordsOf } from './journey.js'
import { shortName } from './world.js'

export const START = 'openai'
// What each view asks, for a wide screen and for a phone, and what its companies are called in a count.
export const FILTERS = [
  { id: 'all', name: 'Overview', ask: (n) => `Who is connected to ${n}?`, short: (n) => n, one: 'unique connection', more: 'unique connections' },
  { id: 'funded', name: 'Funded by', ask: (n) => `Who invested in ${n}?`, short: (n) => `${n}’s investors`, one: 'recorded investor', more: 'recorded investors', key: (n) => ['Investor', n] },
  { id: 'backs', name: 'Invested in', ask: (n) => `Which companies did ${n} invest in?`, short: (n) => `${n}’s investments`, one: 'recorded investment', more: 'recorded investments', key: (n) => [n, 'recipient'] },
  { id: 'business', name: 'Business', ask: (n) => `Who does ${n} do business with?`, short: (n) => `${n}’s business ties`, one: 'business tie', more: 'business ties' },
  { id: 'other', name: 'Other', ask: (n) => `What other ties does ${n} have?`, short: (n) => `${n}’s other ties`, one: 'other tie', more: 'other ties' },
]

// ---- Addresses: #/sea/openai/nvidia?type=investment&from=nvidia&record=1x9k2f0&filter=funded&view=list
export function parseHash(hash) {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?')
  return { parts: path.split('/').map((p) => { try { return decodeURIComponent(p) } catch { return p } }), query: Object.fromEntries(new URLSearchParams(query)) }
}
/** @param {{ focus?: string, pair?: string, type?: string, from?: string, record?: string, filter?: string, also?: string, view?: string, look?: string }} state */
export function exploreHash({ focus, pair, type, from, record, filter, also, view, look }) {
  const q = new URLSearchParams()
  if (pair && type) { q.set('type', type); if (from) q.set('from', from); if (record) q.set('record', record) }
  if (filter && filter !== 'all') q.set('filter', filter)
  if (also && filter === 'funded') q.set('also', also)
  if (view) q.set('view', view)
  // Chosen on the map, with the evidence closed.
  if (pair && look) q.set('look', look)
  return `#/sea/${focus}${pair ? `/${pair}` : ''}${q.size ? `?${q}` : ''}`
}
// The same record gets the same key however the data is ordered. A record whose words or type had to change carries the key it had before.
export function recordKey(e) {
  if (e.key) return e.key
  let h = 0xcbf29ce484222325n
  for (const ch of [e.type, e.from, e.to, e.quote ?? e.note, e.page ?? e.cited[0]?.url].join('|')) h = BigInt.asUintN(64, (h ^ BigInt(ch.codePointAt(0))) * 0x100000001b3n)
  return h.toString(36)
}

// ---- What a line says
export const ONE_WAY = new Set(['investment', 'supply', 'acquisition', 'ownership', 'people', 'unconfirmed'])
export const VERB = { investment: 'invested in', supply: 'supplied', partnership: 'partnered with', acquisition: 'acquisition of', ownership: 'parent of', people: 'staff went to', rival: 'competes with', legal: 'legal dispute with', unconfirmed: 'unconfirmed' }
const CLAIM = {
  acquisition: (a, b) => `${a} acquired or agreed to acquire ${b}`, ownership: (a, b) => `${b} is, or was, part of ${a}`,
  people: (a, b) => `People from ${a} founded or joined ${b}`, legal: (a, b) => `${a} and ${b} have been in a legal dispute`, supply: (a, b) => `${a} supplied technology to ${b}`,
  unconfirmed: (a, b) => `Unconfirmed investment by ${a} in ${b}`,
}
export const claimOf = (atlas, l) => { const [a, b] = [l.from, l.to].map((id) => shortName(atlas.byId.get(id))); return CLAIM[l.type]?.(a, b) ?? `${a} ${VERB[l.type]} ${b}` }

// ---- Who is connected. Each pair once, with every link kept, filed under the groups it belongs to.
const ORDER = ['funded', 'backs', 'business', 'other']
export function pairsOf(atlas, focus, filter = 'all') {
  return neighbours(atlas, focus).map((n) => {
    const groups = ORDER.filter((g) => n.links.some((l) => tieOf(l, focus) === g)), group = filter === 'all' ? groups[0] : filter
    const links = n.links.toSorted((a, b) => (tieOf(b, focus) === group) - (tieOf(a, focus) === group) || b.evidence.length - a.evidence.length)
    return { id: n.company.id, company: n.company, links, link: links[0], group, groups, weight: links.filter((l) => tieOf(l, focus) === group).reduce((s, l) => s + l.evidence.length, 0) }
  }).filter((p) => p.groups.includes(p.group)).sort((a, b) => b.weight - a.weight || b.company.degree - a.company.degree || a.company.name.localeCompare(b.company.name))
}
// Investors that also have a recorded partnership or supply deal with the same company.
export const alsoWork = (pairs) => pairs.filter((p) => p.links.some((l) => l.type === 'partnership' || l.type === 'supply'))
export const countsOf = (atlas, focus) => Object.fromEntries(FILTERS.map((f) => [f.id, pairsOf(atlas, focus, f.id).length]))

// ---- What one piece of evidence says
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
const NAMES = MONTHS.split('|')
const day = (d) => (/^\d{4}-\d\d$/.test(d ?? '') ? `${NAMES[d.slice(5) - 1]} ${d.slice(0, 4)}` : /^\d{4}-\d\d-\d\d$/.test(d ?? '') ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : d?.replace(/^(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/, '$2 $1, $3') || null)
// When it happened, if the words say so, kept apart from when it was published.
export function whenOf(e) {
  if (!e.quote) return { event: e.cited[0]?.publisher === 'Wikidata' ? null : day(e.date ?? e.cited[0]?.date), published: null }
  // The day a company was founded is not the day of its round. With two dates left in a sentence, only one at its start is surely the date of the event.
  const all = [...e.quote.matchAll(new RegExp(`(?<!\\b[Ff]ounded (?:in |on )?)(?:\\b(?:${MONTHS})(?: \\d{1,2},?)? \\d{4}\\b|\\b(?:in|In) (?:early |late |mid-)?((?:19|20)\\d\\d)\\b)`, 'g'))], m = all.length === 1 || all[0]?.index < 5 ? all[0] : null
  return { event: m ? (m[1] ? m[0].replace(/^\w+ /, '') : m[0]) : null, published: day(e.cited[0]?.date) }
}
export const sourcesOf = (e) => [
  ...e.cited.filter((c, i) => e.cited.findIndex((d) => d.url === c.url) === i).map((c) => ({ name: (c.publisher || new URL(c.url).hostname).replace(/^www\./, ''), title: c.title, date: e.quote || e.date ? day(c.date) : null, url: c.url, gives: c.gives ?? null, archive: c.archive ?? null })),
  ...(e.quote ? [{ name: `Wikipedia: ${e.page}`, title: 'The version quoted here', date: null, url: e.pageUrl }] : []),
  // Sources we added ourselves. They are never part of what a quotation cites.
  ...(e.support ?? []).map((c) => ({ name: c.publisher, title: c.title, date: day(c.date), url: c.url, gives: c.gives, extra: true })),
]

// Money, only where the sentence states it plainly about one round. Anything unclear is left out. Only US dollars are written as a bare $.
const SUM = '(?:US)?((?:[AC])?[$€£¥])\\s?(\\d[\\d,.]*)[ -]?(billion|million|trillion|[BMT]\\b)'
const LETTER = { billion: 'B', million: 'M', trillion: 'T' }
const show = (m, i) => `${m[0].match(/\b(?:over|more than|about|around|roughly|approximately|nearly)\b(?=[^$€£¥]*[$€£¥]\s?[\d,.]+[ -]?\w+$)/)?.[0].concat(' ') ?? ''}${m[i]}${m[i + 1].replace(/[.,]$/, '')}${LETTER[m[i + 2]] ?? m[i + 2]}`
const VAGUE = /\b(?:up to|commit\w*|cumulative|as of|total funding of|in total|to date|combined|secondary|tender|option|loan|debt|credit|plans?|planned|expected|talks|annuali[sz]ed|revenue|acqui\w+|total funding|in funding rounds|rounds)\b/i
// One investor's own money, a running total since a company began, or a sum split into parts: none of these is a round's total.
const OWN = /\b(?:investment of|(?:billion|million) investment|in investment from)\b|\bBy [\w ]*\d{4}, [\w ]+ had raised\b|\([$€£¥][^)]* in a /
export function figuresOf(e, investor) {
  if (e.type !== 'investment') return null
  if (e.round) return { round: e.round.name, total: e.round.total, valuation: null, share: null }
  if (!e.quote) { const m = e.note.match(/, (.*?): (.+)$/) ?? e.note.match(/, (.*)$/); return m && !/^Listed/.test(e.note) ? { round: m[1], total: null, valuation: null, share: m[2] ?? null } : null }
  // "bringing its total funding to $83.3 million" is not this round.
  const q = e.quote.replace(new RegExp(`,? (?:and )?(?:bringing|bring|for a total|raising its total)[^.;]*`, 'g'), ''), all = [...q.matchAll(new RegExp(SUM, 'g'))]
  if (!all.length || VAGUE.test(q)) return null
  // A valuation is looked for in the whole sentence, because it can stand in the part left out above.
  const mixed = OWN.test(q), said = e.quote
  const worth = [...said.matchAll(new RegExp(`(?:valuation (?:of|at|to|was)|valued (?:the \\w+ |it )?at|valuing (?:the (?:\\w+ ){1,4}|it |\\w+ )?at|at (?:a|an))(?: (?:over|about|around|roughly|approximately|more than|nearly|post-money|valuation|of|reported|a))*\\s${SUM}(?! (?:Series|round|raise|investment|funding))`, 'g'))]
  const before = [...said.matchAll(new RegExp(`${SUM}(?: post-money)? valuation`, 'g'))], values = [...new Set([...worth, ...before].map((m) => show(m, 1)))]
  const own = investor.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const part = q.match(new RegExp(`(?:${own}) \\(${SUM}\\)`)) ?? q.match(new RegExp(`(?:${own}) (?:has |had |also |then )*invested ${SUM}(?! (?:round|Series))`))
  const total = [...q.matchAll(new RegExp(`\\b(?:raised|raise|raising|completed|closed|secured|announced|received|led)\\b(?! by)[^$€£¥.;()]{0,40}?${SUM}(?! (?:valuation|post-money))`, 'g'))].map((m) => show(m, 1))
  const share = part ? show(part, 1) : null, totals = mixed ? [] : [...new Set(total)].filter((x) => x !== share && !values.includes(x))
  // Two different sums raised in one sentence means two rounds.
  if (totals.length > 1 || values.length > 1 || (!totals.length && !share)) return null
  const round = q.match(/\b(?:pre-seed|seed|Series [A-Z]\+*\d?)(?= |,|\.)/i)?.[0] ?? null
  return { round: round && round[0].toUpperCase() + round.slice(1), total: totals[0] ?? null, valuation: totals.length ? values[0] ?? null : null, share }
}

// ---- One investor's records, read together
// "October 2, 2024" becomes 20241002, so dates can be put in order, and "Oct 2024" where there is little room.
const parts = (text) => ({ y: +(text?.match(/\b(?:19|20)\d\d\b/)?.[0] ?? 0), m: NAMES.findIndex((n) => text?.includes(n)) + 1, d: +(text?.match(/\b(\d{1,2}),/)?.[1] ?? 0) })
export const briefDate = (text) => { const { y, m } = parts(text); return y ? (m ? `${NAMES[m - 1].slice(0, 3)} ${y}` : `${y}`) : null }
export const yearOf = (text) => parts(text).y || null
const SUMS = new RegExp(SUM)
// ---- What every page says about one record. Compare, Explore and Company all read it from here.
// "Undisclosed" is a claim about the investment, so the source has to say it. A source that only leaves the amount out makes it unavailable to us.
const SAYS_SO = /\b(?:undisclosed|unspecified) (?:amount|sum|investment|stake)\b|\bamount (?:was |is )?(?:not disclosed|undisclosed)\b/i
const gapOf = (words, figures) => (SAYS_SO.test(words) ? { label: 'Undisclosed', why: 'The source says the amount was not made public.' }
  : { label: 'Amount unavailable', why: figures ? 'The source names the round, not this investor’s part.' : SUMS.test(words) ? 'The source has a figure, but not clearly this investor’s part.' : 'The source mentions the investment without an amount.' })
const STAGE = { announced: 'Announced', closed: 'Closed' }
/** Money that was promised or proposed when the source was written, not yet invested. */
const STANDING = { commitment: 'Commitment', 'term sheet': 'Term sheet', proposed: 'Proposed round' }
export const NO_RECORD = 'No record found'
// A round's own figures, in the words of the company that raised it.
const roundSays = (s, closed) => (closed ? `At closing, the round was ${s.amount} in ${s.kind}, valuing the company at ${s.valuation} ${s.basis}. Committed money is a promise, not proof of payment.` : `When announced, the round was ${s.amount} of ${s.kind}, valuing the company at ${s.valuation} ${s.basis}.`)
// What happened to the money after the record was written. Said apart from the original terms, which stay true of their day.
const latestSays = (l, name) => `Latest known status, as of ${day(l.date)}: ${name} had invested all ${l.amount}, with ${new Intl.ListFormat('en').format(l.instalments.map((p) => `${p.amount} ${p.when}`))}. These are instalments of this one investment, not new rounds.`
// rounds: atlas.fundingRounds, what a company said about a round at each stage.
export function readRecord(e, names, rounds = {}) {
  const figures = figuresOf(e, names), when = whenOf(e), text = when.event ?? when.published, { y, m, d } = parts(text)
  const words = e.quote ?? e.note ?? ''
  // "Closed" and "Announced" need a source that says so: the company's own page about that stage, or the words of the record.
  const own = e.stage ? rounds[e.roundId]?.[e.stage] : null
  const closed = !e.stage && !e.reported && !!figures && (e.quote ? /\b(?:completed|closed) (?:a|an|its|the)\b[^;]*?(?:round|raise|funding)/i.test(words) : /\bclosed\b/i.test(words))
  const stage = own ? STAGE[e.stage] : closed ? 'Closed' : (e.type === 'investment' && e.quote && /\bannounced\b[^;]{0,60}?(?:rais|round|fund|invest)/i.test(words)) ? 'Announced' : null, standing = STANDING[e.standing] ?? null
  const round = figures?.round && !/closed/i.test(figures.round) ? figures.round : null
  // One investor's part, the terms it came with, and the round it was part of are three different things.
  const [, stated = null, condition = null] = figures?.share?.match(/^(.*?)(?: \((.*)\))?$/) ?? [], amount = e.contribution?.amount ?? stated
  const contribution = amount && { amount, terms: [e.contribution?.status, e.contribution?.condition ?? condition].filter(Boolean).join(', ') || null, since: e.latest ? `since ${e.latest.status}` : null }
  const bases = [...new Set([...words.matchAll(/\b(pre|post)-money\b/g)].map((m) => m[0]))]
  const total = own ? { value: own.amount, terms: e.stage === 'closed' ? own.kind : 'announced' } : figures?.total ? { value: figures.total, terms: null } : null
  const valuation = own ? { value: own.valuation, terms: own.basis } : figures?.valuation ? { value: figures.valuation, terms: bases.length === 1 ? bases[0] : null } : null
  return { e, key: recordKey(e), figures, when, date: text, dated: !!when.event, brief: briefDate(text), year: y || null, order: y * 10000 + m * 100 + d, stage, standing, status: stage ?? standing, round, contribution, gap: contribution || e.type !== 'investment' ? null : gapOf(words, figures),
    total, valuation, by: own ? own.source.publisher : null, says: [own && roundSays(own, e.stage === 'closed'), e.detail, e.latest && latestSays(e.latest, names[0])].filter(Boolean),
    what: e.type !== 'investment' ? null : [round, stage ?? standing].filter(Boolean).join(', ').replace(/(?<=, )[ACTP]/, (c) => c.toLowerCase()) || (figures ? 'Funding round' : 'Investment mentioned') }
}
export function readLink(atlas, evidence, link) {
  const c = atlas.byId.get(link.from)
  return recordsOf(evidence, link).map((e) => readRecord(e, [c.name, ...c.names], atlas.fundingRounds)).sort((a, b) => b.order - a.order)
}
/** The terms of the money when the record was written, then what has become of it: "committed; since completed". */
export const termsAndSince = (c) => [c.terms, c.since].filter(Boolean).join('; ')
/** One investor's part in a line: "$30B (committed)", or why there is no figure. */
export const partOf = (r) => { const c = r.contribution, terms = c && termsAndSince(c); return c ? `${c.amount}${terms ? ` (${terms})` : ''}` : r.gap.label }
// What opens first: the latest round that is confirmed, then the latest confirmed record, then money that was only promised, then press reports.
export function firstOf(list) {
  if (list[0]?.e.type !== 'investment') return null
  const rank = (r) => (r.e.reported ? 0 : 8) + (r.standing ? 0 : 4) + (r.figures ? 2 : 0) + (r.dated ? 1 : 0)
  return list.toSorted((a, b) => rank(b) - rank(a) || b.order - a.order)[0]
}
/** The record that opens first on every page, unless the address names another. Ties that are not investments open on their plainest quotation. */
export function openingRecord(atlas, evidence, link) { const list = readLink(atlas, evidence, link); return firstOf(list) ?? list.find((r) => r.e === recordsOf(evidence, link)[0]) }
// Records of one contribution are counted once. Two that only look alike are flagged, never merged and never added up.
const sums = (r) => [r.figures?.share, r.figures?.total].filter(Boolean)
const alike = (a, b) => a.e.cited.some((c) => c.publisher !== 'Wikidata' && b.e.cited.some((d) => d.url === c.url)) || (a.year === b.year && sums(a).some((s) => sums(b).includes(s)))
export function sameAs(list, record) {
  const id = record.e.roundId, rest = list.filter((r) => r !== record)
  if (record.e.type !== 'investment') return { same: [], unsure: [] }
  return { same: rest.filter((r) => id && r.e.roundId === id), unsure: rest.filter((r) => !(id && r.e.roundId) && !(r.round && record.round && r.round !== record.round) && alike(r, record)) }
}
export { TIES, otherEnd }
