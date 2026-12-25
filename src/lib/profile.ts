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
/** A company's rounds. Two events of one month stay two events, and nothing is added up. */
export function historyOf(atlas: Atlas, evidence: EvidenceRecord[], id: string): { rounds: Round[]; mentions: number } {
  interface One { r: Reading; id: string; link: Link }
  const all: One[][] = [], mentions: One[] = [], unsure: One[] = []
  for (const link of atlas.linksOf.get(id) ?? []) {
    if (link.to !== id || (link.type !== 'investment' && link.type !== 'unconfirmed')) continue
    for (const r of readLink(atlas, evidence, link)) {
      const one = { r, id: link.from, link }
      if (link.type === 'unconfirmed') { unsure.push(one); continue }
      if (!r.total) { mentions.push(one); continue }
      const same = all.find((x) => x.some((y) => sameRound(y.r, r)))
      if (same) same.push(one); else all.push([one])
    }
  }
  const named = (x: One): Named => ({ id: x.id, name: nameOf(atlas, x.id), link: x.link, record: x.r.key, part: x.r.contribution ? partOf(x.r) : null })
  const once = (list: One[]) => [...Map.groupBy(list, (x) => x.id).values()].map((l) => named(l[0]!))
  const rounds = all.map((records): Round => {
    // The latest stage speaks for the round. An earlier one is told beside it, never in place of it.
    const list = records.toSorted((a, b) => b.r.order - a.r.order), latest = list[0]!.r, priced = list.find((x) => x.r.valuation && x.r.stage === latest.stage)?.r, now = priced ?? latest
    return { key: now.e.roundId ?? now.key, records: list.map((x) => x.r.key), order: now.order, when: now.date, brief: now.brief, name: list.find((x) => x.r.round)?.r.round ?? null, status: now.status, total: now.total, valuation: now.valuation,
      before: list.map((x) => x.r).find((r) => r.stage && r.stage !== now.stage && r.total!.value !== now.total!.value) ?? null, reported: list.every((x) => x.r.e.reported), source: null, near: [],
      who: once(list).sort((a, b) => +!!b.part - +!!a.part || degree(atlas, b.id) - degree(atlas, a.id)),
      doubts: once(unsure.filter((d) => list.some((x) => x.r.e.quote && x.r.e.quote === d.r.e.quote))) }
  })
  // Dated figures about the company itself. They are left out only when their round id says that a round above already tells them.
  const { series, rounds: single } = atlas as unknown as Figures, told = new Set(rounds.map((r) => r.key))
  const say = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d).toLocaleDateString('en-US', { ...o, timeZone: 'UTC' })
  const figure = (roundId: string | undefined, date: string, total: string | null, valuation: string | null, source: string, name: string | null, status: string | null): Round => {
    const order = +date.slice(0, 4) * 10000 + +date.slice(5, 7) * 100 + +date.slice(8, 10)
    return { key: `figure-${date}`, records: [], order, when: say(date, { month: 'long', day: 'numeric', year: 'numeric' }), brief: say(date, { month: 'short', year: 'numeric' }), name, status, total: total ? { value: total } : null, valuation: valuation ? { value: valuation } : null,
      before: null, reported: false, who: null, doubts: [], near: once(mentions.filter((x) => roundId && x.r.e.roundId === roundId)), source }
  }
  const one = single[id], fresh = (p: { roundId?: string }) => !p.roundId || !told.has(p.roundId)
  const kind = (name = '') => (/tender/i.test(name) ? 'Tender offer' : /\bIPO$/.test(name) ? 'IPO' : null)
  const figures = [...(series[id]?.valuation ?? []).filter(fresh).map((p) => figure(p.roundId, p.date, p.raised ? money(p.raised) : null, money(p.value), p.source, null, kind(p.name))),
    ...(one && fresh(one) ? [figure(one.roundId, one.date, one.total || null, one.valuation || null, one.source, one.round, null)] : [])]
  return { mentions: mentions.length, rounds: [...rounds, ...figures].sort((a, b) => b.order - a.order) }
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
