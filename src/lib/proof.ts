// What we can say about one investment, from the records behind it. Reading a record is explore.js's job; this decides what goes beside what.
import { openingRecord, readLink, termsAndSince, sameAs, sourcesOf } from './explore.js'
import type { Atlas, EvidenceRecord } from './types.ts'

export interface Source { name: string; date: string | null; url: string; gives: string | null; /** Added by us; a quotation does not cite it. */ extra?: boolean; /** The same page in the Internet Archive. */ archive?: string | null }
export interface Passage { key: string; date: string; kind: 'quotation' | 'note'; text: string; /** What we add to a record in our own words: the round's figures at that stage, or the terms of the money. */ says: string[]; reported: boolean; sources: Source[] }
export interface RecordTab { key: string; date: string; kind: Passage['kind']; sameRound: boolean }
/** A sum of money, who states it, and which passage says so (its place in `passages`). We report figures; we have not checked them ourselves. */
export interface Figure { value: string; by: string; passage: number; reported: boolean; /** What kind of figure it is: committed, announced, post-money... */ terms: string | null; /** What has become of the money since the record was written. */ since?: string | null }
export interface Proof {
  records: RecordTab[]
  /** The key of the record being read. */
  now: string
  date: string | null
  /** What the date is, when it is more or less than the date of the investment. */
  dateNote: string | null
  contribution: Figure | null
  /** Why there is no contribution figure. It never means zero. */
  gap: { label: string; why: string } | null
  round: Figure | null
  valuation: Figure | null
  /** The record being read comes first, then any others about the same round. */
  passages: Passage[]
  /** How those records belong together, when there is more than one. */
  relation: string | null
  /** Dates of other records that look like this investment but may not be it. */
  unsure: string[]
}

interface Sum { value: string; terms: string | null }
interface Read { e: EvidenceRecord; key: string; date: string | null; dated: boolean; brief: string | null; order: number; stage: string | null; status: string | null; contribution: { amount: string; terms: string | null; since: string | null } | null; gap: { label: string; why: string } | null; total: Sum | null; valuation: Sum | null; by: string | null; says: string[] }
/** The opening of a long quotation, or null if it is short enough to show whole. It never stops inside a sum: "$110…" would misstate "$110 billion". */
export function opening(text: string, most = 120): string | null {
  if (text.length <= most * 1.35) return null
  const words = text.slice(0, most + 1).split(' ').slice(0, -1)
  while (words.length > 1 && /\d/.test(words.at(-1)!)) words.pop()
  return `${words.join(' ').replace(/[,;:(]+$/, '')}…`
}
/** "March 31, 2026" as "Mar 31, 2026", for narrow columns. */
export const briefer = (date: string) => date.replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]+/g, '$1')
/** What limits a figure: its terms, and that only the press reports it. Empty when nothing does. */
export const termsOf = (c: Figure) => [termsAndSince(c), c.reported && 'press report'].filter(Boolean).join(', ')
/** One sentence for a screen reader after a record changes. An amount is never read out without its terms. */
export function announcement(company: string, p: Proof): string {
  const now = p.records.find((r) => r.key === p.now)!, amount = p.contribution ? [p.contribution.value, termsOf(p.contribution)].filter(Boolean).join(', ') : p.gap!.label
  return `${company}, ${now.date} ${now.kind === 'note' ? 'note' : 'quotation'}. Contribution: ${amount}.`
}
const kindOf = (r: Read): Passage['kind'] => (r.e.quote ? 'quotation' : 'note')
// Every quotation here is Wikipedia's own sentence, so Wikipedia comes first and the source it cites second.
const sources = (r: Read) => { const all = sourcesOf(r.e) as Source[]; const [own, extra] = [all.filter((s) => !s.extra), all.filter((s) => s.extra)]; return r.e.quote ? [own.at(-1)!, ...own.slice(0, -1), ...extra] : [...own, ...extra] }
const by = (r: Read) => { const [first, cited] = sources(r); return !r.e.quote ? first!.name : cited && !cited.extra ? `Wikipedia, citing ${cited.name}` : 'Wikipedia' }
// Two records of one month would carry the same label, so those are numbered.
const labels = (list: Read[]) => list.map((r, i) => { const text = r.brief ?? 'No date', same = list.filter((s) => s.brief === r.brief); return same.length > 1 ? `${text} (${same.indexOf(list[i]!) + 1})` : text })

const TELLS: Record<string, string> = { Closed: 'records its closing', Announced: 'announces it' }
function relationOf(records: { r: Read; label: string }[]): string | null {
  if (records.length < 2) return null
  const what = records.some(({ r }) => /\b(?:round|series [a-z])\b/i.test(r.e.quote ?? r.e.note ?? '')) ? 'funding round' : 'investment'
  const told = records.toSorted((a, b) => a.r.order - b.r.order).map(({ r, label }) => `${r.e.quote ? `the ${label} quotation` : `our ${label} note`} ${TELLS[r.stage ?? ''] ?? 'reports it'}`)
  return `One ${what}, counted once: ${new Intl.ListFormat('en').format(told)}.`
}

export function proofOf(atlas: Atlas, evidence: EvidenceRecord[], investorId: string, companyId: string, positions: number[], chosen?: string): Proof | null {
  if (!positions.length) return null
  const link = { type: 'investment', from: investorId, to: companyId, evidence: positions }, list = readLink(atlas, evidence, link) as Read[]
  const now = list.find((r) => r.key === chosen) ?? list.find((r) => r.key === (openingRecord(atlas, evidence, link) as Read).key)!
  const twins = sameAs(list, now) as { same: Read[]; unsure: Read[] }
  // Reports of the same round are read together.
  const together = [now, ...twins.same]
  // An announcement and a closing of one round can give different sums, so a figure only comes from a record of the same stage.
  const figure = (key: 'total' | 'valuation'): Figure | null => { const at = together.findIndex((r) => r[key] && r.e.stage === now.e.stage), r = together[at]; return r ? { ...r[key]!, by: r.by ?? by(r), passage: at, reported: r.e.reported } : null }
  const named = labels(list), label = (r: Read) => named[list.indexOf(r)]!
  return {
    records: list.map((r, i) => ({ key: r.key, date: named[i]!, kind: kindOf(r), sameRound: twins.same.includes(r) })),
    now: now.key,
    date: now.date,
    dateNote: now.status ?? (now.date && !now.dated ? 'date of the report' : null),
    contribution: now.contribution && { value: now.contribution.amount, terms: now.contribution.terms, since: now.contribution.since, by: by(now), passage: 0, reported: now.e.reported },
    gap: now.gap,
    round: figure('total'), valuation: figure('valuation'),
    relation: relationOf(together.map((r) => ({ r, label: label(r) }))),
    passages: together.map((r) => ({ key: r.key, date: label(r), kind: kindOf(r), text: r.e.quote ?? r.e.note!.replace(/, (First|Funding|Earlier)/, (m) => m.toLowerCase()), says: r.says, reported: r.e.reported, sources: sources(r) })),
    unsure: [...new Set(twins.unsure.map((r) => r.brief ?? 'undated'))],
  }
}
