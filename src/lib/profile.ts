// What a company's profile shows: its funding rounds, put together from the records behind its investors, and everyone it is tied to. No browser code.
import { money, tieOf } from './atlas.js'
import { exploreHash, firstOf, pairsOf, partOf, readLink, recordKey } from './explore.js'
import { roleOf, type Group, type Pair } from './ties.ts'
import type { Atlas, Citation, Company, EvidenceRecord, Link } from './types.ts'
import { shortName } from './world.js'

type Reading = ReturnType<typeof readLink>[number]
interface Sum { value: string; terms?: string | null }
/** Someone named in a round, with the record that names them. part: their own money, if the source gives it. */
export interface Named { id: string; name: string; link: Link; record: string; part: string | null }
export interface Round {
  key: string
  /** Every record of the round, so that an address naming any of them finds it. */
  records: string[]
  order: number; when: string | null; brief: string | null; name: string | null; status: string | null
  total: Sum | null; valuation: Sum | null
  /** The same round at an earlier stage. */
  before: Reading | null
  reported: boolean
  /** Its investors on record. None for figures about the company that no investor's record belongs to. */
  who: Named[] | null
  /** Named in the same sentence, but not confirmed. Never counted. */
  doubts: Named[]
  /** Investors in records of the round these figures are about, when those records give no size. A matching month is never enough. */
  near: Named[]
  source: string | null
  /** Where the valuation comes from, when the records of the round don't give one. */
  valuedBy: string | null
  /** Sums reported for stages of one round. Parts of its size, never added to it. */
  parts: { sum: string; when: string }[]
}
export interface Row { id: string; name: string; link: Link; links: Link[]; last: Reading | null; part: string | null; role: string | null }
export interface Section { id: Group; name: string; note: string; cash: boolean; list: Row[] }
interface Point { date: string; value: number; raised?: number; source: string; name?: string; /** The round it is about, checked by hand: pipeline/manual/figure_rounds.csv. */ roundId?: string }
interface Figures { series: Record<string, { valuation?: Point[] }>; rounds: Record<string, { round: string; date: string; total?: string; valuation?: string; source: string; roundId?: string }> }

const nameOf = (atlas: Atlas, id: string): string => shortName(atlas.byId.get(id))
const degree = (atlas: Atlas, id: string) => (atlas.byId.get(id) as Company).degree

/** Two records without a round id are one round only if they give the same size in the same words, or from the same report. Never because of their dates. */
const sameRound = (a: Reading, b: Reading) => a.e.roundId || b.e.roundId ? a.e.roundId === b.e.roundId
  : a.total!.value === b.total!.value && (!a.round || !b.round || a.round === b.round) && ((!!a.e.quote && a.e.quote === b.e.quote) || a.e.cited.some((c: Citation) => b.e.cited.some((d: Citation) => d.url === c.url)))
interface One { r: Reading; id: string; link: Link }
const orderOf = (date: string) => +date.slice(0, 4) * 10000 + +date.slice(5, 7) * 100 + +date.slice(8, 10)
const say = (date: string, o: Intl.DateTimeFormatOptions) => new Date(date).toLocaleDateString('en-US', { ...o, timeZone: 'UTC' })
const longDate = (date: string) => say(date, { month: 'long', day: 'numeric', year: 'numeric' }), shortDate = (date: string) => say(date, { month: 'short', year: 'numeric' })
const seriesOf = (name = '') => name.match(/\bSeries [A-Z]\+?/)?.[0] ?? null
const kindOf = (name = '') => (/tender/i.test(name) ? 'Tender offer' : /\bIPO$/.test(name) ? 'IPO' : null)

/** A company's rounds. Two events of one month stay two events, and nothing is added up. untold: records under Investors that no round here names. */
export function historyOf(atlas: Atlas, evidence: EvidenceRecord[], id: string): { rounds: Round[]; untold: number } {
  // 1. Sort the records: those that give a round's size, those that only mention an investment, and those we could not confirm.
  const groups: One[][] = [], mentions: One[] = [], unsure: One[] = []
  for (const link of atlas.linksOf.get(id) ?? []) {
    if (link.to !== id || (link.type !== 'investment' && link.type !== 'unconfirmed')) continue
    for (const r of readLink(atlas, evidence, link)) {
      const one = { r, id: link.from, link }
      if (link.type === 'unconfirmed') { unsure.push(one); continue }
      if (!r.total) { mentions.push(one); continue }
      const same = groups.find((group) => group.some((x) => sameRound(x.r, r)))
      if (same) same.push(one); else groups.push([one])
    }
  }
  const named = (x: One): Named => ({ id: x.id, name: nameOf(atlas, x.id), link: x.link, record: x.r.key, part: x.r.contribution ? partOf(x.r) : null })
  const once = (list: One[]) => [...Map.groupBy(list, (x) => x.id).values()].map((l) => named(l[0]!))

  // 2. The dated figures about the company itself, and those of them that belong to each round.
  const { series, rounds: single } = atlas as unknown as Figures, one = single[id]
  const points = series[id]?.valuation ?? [], about = (roundId: string | undefined) => points.filter((p) => roundId && p.roundId === roundId)

  // 3. One round for each group of records.
  function roundOf(group: One[]): Round {
    const list = group.toSorted((a, b) => b.r.order - a.r.order), readings = list.map((x) => x.r)
    // The latest stage speaks for the round, through the record that also gives a valuation if there is one.
    const latest = readings[0]!, now = readings.find((r) => r.valuation && r.stage === latest.stage) ?? latest
    // An earlier stage is told beside it, never in place of it.
    const before = readings.find((r) => r.stage && r.stage !== now.stage && r.total!.value !== now.total!.value) ?? null
    const figure = now.valuation ? undefined : about(now.e.roundId)[0]
    const who = once(list).sort((a, b) => +!!b.part - +!!a.part || degree(atlas, b.id) - degree(atlas, a.id))
    const doubts = once(unsure.filter((d) => readings.some((r) => r.e.quote && r.e.quote === d.r.e.quote)))
    return {
      key: now.e.roundId ?? now.key, records: readings.map((r) => r.key), order: now.order, when: now.date, brief: now.brief,
      name: readings.find((r) => r.round)?.round ?? null, status: now.status, total: now.total,
      valuation: now.valuation ?? (figure ? { value: money(figure.value) } : null), valuedBy: figure?.source ?? null,
      before, reported: readings.every((r) => r.e.reported), who, doubts, near: [], parts: [], source: null,
    }
  }
  const rounds = groups.map(roundOf), told = new Set(rounds.map((r) => r.key))

  // 4. One round for each figure that no round above tells already. Its investors are those whose own records are about that round.
  const figure = (date: string, roundId: string | undefined, rest: Pick<Round, 'total' | 'valuation' | 'source' | 'name' | 'status'> & Partial<Round>): Round => ({
    key: `figure-${date}`, records: [], order: orderOf(date), when: longDate(date), brief: shortDate(date),
    before: null, reported: false, who: null, doubts: [], near: once(mentions.filter((x) => roundId && x.r.e.roundId === roundId)), valuedBy: null, parts: [], ...rest,
  })
  const figures: Round[] = []
  for (const p of points) {
    if (p.roundId && told.has(p.roundId)) continue
    const whole = p.roundId ? atlas.fundingRounds[p.roundId]?.announced : undefined
    // Figures for stages of one round make one row, with the size the company gave for the whole.
    if (whole) { told.add(p.roundId!); const parts = about(p.roundId)
      figures.push(figure(p.date, p.roundId, { records: parts.map((q) => `figure-${q.date}`), total: { value: whole.amount, terms: 'announced' }, valuation: { value: whole.valuation, terms: whole.basis }, source: whole.source.url, name: null, status: null,
        parts: parts.filter((q) => q.raised).map((q) => ({ sum: money(q.raised!), when: say(q.date, { month: 'long', year: 'numeric' }) })) }))
    } else figures.push(figure(p.date, p.roundId, { total: p.raised ? { value: money(p.raised) } : null, valuation: { value: money(p.value) }, source: p.source, name: seriesOf(p.name), status: kindOf(p.name) }))
  }
  if (one && !(one.roundId && told.has(one.roundId))) figures.push(figure(one.date, one.roundId, { total: one.total ? { value: one.total } : null, valuation: one.valuation ? { value: one.valuation } : null, source: one.source, name: one.round, status: null }))

  // 5. A record is told if the row of its round names its investor.
  const tells = new Set([...points, ...(one ? [one] : [])].flatMap((p) => (p.roundId && !rounds.some((r) => r.key === p.roundId) ? [p.roundId] : [])))
  return { untold: mentions.filter((x) => !(x.r.e.roundId && tells.has(x.r.e.roundId))).length, rounds: [...rounds, ...figures].sort((a, b) => b.order - a.order) }
}
export const roundAt = (rounds: Round[], key: string | undefined): Round | null => (key && rounds.find((r) => r.key === key || r.records.includes(key))) || null

const SECTIONS: { id: Group; name: string; note: (name: string) => string }[] = [
  { id: 'funded', name: 'Investors', note: () => 'Found in our sources. This is not a full list, and a stake is not control.' }, { id: 'backs', name: 'Invested in', note: (n) => `Companies here that ${n} put money into. A stake is not control.` },
  { id: 'business', name: 'Business ties', note: () => 'Partners, suppliers, customers, owners and acquisitions.' }, { id: 'other', name: 'Other ties', note: () => 'Shared people, rivals, disputes and unconfirmed investments.' },
]
/** Everyone the company is tied to, by group, in the order Explore uses. Without the evidence, only the dates and sums are missing. */
export function sectionsOf(atlas: Atlas, evidence: EvidenceRecord[] | null, id: string): Section[] {
  const name = nameOf(atlas, id)
  return SECTIONS.map((s) => { const cash = s.id === 'funded' || s.id === 'backs'; return { id: s.id, name: s.name, note: s.note(name), cash, list: (pairsOf(atlas, id, s.id) as Pair[]).map((p) => {
    const last = cash && evidence ? firstOf(readLink(atlas, evidence, p.link)) : null
    return { id: p.id, name: shortName(p.company), link: p.link, links: p.links, last, part: last && partOf(last), role: cash ? null : roleOf(p.link, id, name, p.groups) }
  }) } }).filter((s) => s.list.length)
}

/** With a round highlighted, its investors stand first, each with that round's own record. */
export function inRound(list: Row[], round: Round | null): (Row & { hit: Named | null })[] {
  const rows = list.map((n) => ({ ...n, hit: round?.who?.find((w) => w.id === n.id) ?? null }))
  return round ? [...rows.filter((n) => n.hit), ...rows.filter((n) => !n.hit)] : rows
}

/** Others that a quotation names as investors in the same company, though we could not confirm them. The words stay; this is said beside them. */
export function doubtsIn(atlas: Atlas, evidence: EvidenceRecord[], e: EvidenceRecord): string[] {
  if (!e.quote || e.type !== 'investment') return []
  return (atlas.linksOf.get(e.to) ?? []).filter((l) => l.type === 'unconfirmed' && l.to === e.to && l.from !== e.from && l.evidence.some((i) => evidence[i]!.quote === e.quote)).map((l) => nameOf(atlas, l.from))
}

// ---- Addresses: #/company/openai/nvidia/funded?type=investment&from=nvidia&record=1x9k2f0&under=<round>&round=<round>
export interface Place { id: string; pair?: string | null; group?: Group | null; type?: string | null; from?: string | null; record?: string | null; /** The round whose row the evidence is open in. Without it, it is open in the list. */ under?: string | null; /** The round whose investors are highlighted. */ round?: string | null }
export function companyHash({ id, pair, group, type, from, record, under, round }: Place): string {
  const q = new URLSearchParams()
  if (pair && type) { q.set('type', type); if (from) q.set('from', from); if (record) q.set('record', record); if (under) q.set('under', under) }
  if (round) q.set('round', round)
  return `#/company/${id}${pair ? `/${pair}${group ? `/${group}` : ''}` : ''}${q.size ? `?${q}` : ''}`
}
/** The tie an address means. The record decides, then the kind of tie, then the group: an address that names a record never opens another tie instead. */
export function linkAt(row: Row, id: string, group: string | null | undefined, query: Record<string, string | undefined>, evidence: EvidenceRecord[] | null): Link {
  const { type, from, record } = query
  return (record && evidence ? row.links.find((l) => l.evidence.some((i) => recordKey(evidence[i]) === record)) : null)
    ?? (type ? row.links.find((l) => l.type === type && (!from || l.from === from)) : null) ?? row.links.find((l) => tieOf(l, id) === group) ?? row.link
}
/** The same relationship and record on Explore. */
export const onExplore = (id: string, pair: string, link: Link, record: string | null): string => exploreHash({ focus: id, pair, type: link.type, from: link.from, record: record ?? undefined, filter: tieOf(link, id) })
