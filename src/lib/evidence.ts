// atlas.json points into evidence.json by position, so a file from another build could put one investor's money under
// another's name. The evidence is only used when the whole file is the one the companies were built with.
import type { Citation, EvidenceRecord, Link, LinkType } from './types.ts'

/** A short name for a text's exact content (cyrb53). It tells two builds apart; it is not a security measure. */
export function fingerprint(text: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}

const TYPES: Record<LinkType, true> = { investment: true, supply: true, partnership: true, acquisition: true, ownership: true, people: true, rival: true, legal: true, unconfirmed: true }
type Loose = Record<string, unknown>
const object = (x: unknown): x is Loose => typeof x === 'object' && x !== null && !Array.isArray(x)
const text = (x: unknown): x is string => typeof x === 'string' && x !== ''
const maybe = (x: unknown, ok: (x: unknown) => boolean) => x === undefined || ok(x)
const listOf = (x: unknown, ok: (x: unknown) => boolean) => Array.isArray(x) && x.every(ok)
const web = (x: unknown) => typeof x === 'string' && /^https?:\/\//.test(x)
const citation = (x: unknown): x is Citation => object(x) && web(x.url) && ['title', 'publisher', 'date'].every((k) => typeof x[k] === 'string') && maybe(x.gives, text) && maybe(x.archive, web)
const contribution = (x: unknown) => object(x) && [x.amount, x.status, x.condition].every((v) => maybe(v, text))
const latest = (x: unknown) => object(x) && text(x.status) && text(x.amount) && text(x.date) && listOf(x.instalments, (p) => object(p) && text(p.amount) && text(p.when))

function isRecord(x: unknown): x is EvidenceRecord {
  if (!object(x) || !text(x.type) || !Object.hasOwn(TYPES, x.type) || !text(x.from) || !text(x.to)) return false
  // Either the exact words of a page, or our own note with a source. Never both, never neither.
  const said = x.quote !== undefined ? text(x.quote) && text(x.page) && web(x.pageUrl) && x.note === undefined : text(x.note) && Array.isArray(x.cited) && x.cited.length > 0
  return said && (x.year === null || Number.isInteger(x.year)) && typeof x.reported === 'boolean' && listOf(x.cited, citation) && maybe(x.support, (s) => listOf(s, citation))
    && [x.key, x.date, x.detail, x.roundId, x.standing].every((v) => maybe(v, text)) && maybe(x.stage, (s) => s === 'announced' || s === 'closed') && maybe(x.contribution, contribution) && maybe(x.latest, latest)
    && maybe(x.round, (r) => object(r) && text(r.name) && text(r.total) && x.quote === undefined)
}

/** Throws unless every record is whole and every link finds its own records. One wrong record means the file can't be trusted. */
export function checkEvidence(links: Link[], list: unknown): EvidenceRecord[] {
  if (!Array.isArray(list)) throw new Error('The evidence is not a list.')
  const bad = list.findIndex((x) => !isRecord(x))
  if (bad >= 0) throw new Error(`Evidence record ${bad} is not complete.`)
  const used = new Set<number>()
  for (const l of links) {
    const name = `${l.from} > ${l.to} (${l.type})`
    if (!l.evidence?.length) throw new Error(`${name} has no evidence.`)
    for (const at of l.evidence) {
      const e = (list as EvidenceRecord[])[at]
      if (!e) throw new Error(`Evidence record ${at} is missing, for ${name}.`)
      if (e.type !== l.type || e.from !== l.from || e.to !== l.to) throw new Error(`Evidence record ${at} is about ${e.from} > ${e.to} (${e.type}), not ${name}.`)
      used.add(at)
    }
  }
  if (used.size !== list.length) throw new Error(`${list.length - used.size} evidence records belong to no link.`)
  return list
}

/** Reads evidence.json as it was sent. atlas.json carries the fingerprint of the file it was built with. */
export function readEvidence({ links, evidenceVersion }: { links: Link[]; evidenceVersion?: string }, sent: string): EvidenceRecord[] {
  const list = checkEvidence(links, JSON.parse(sent))
  // Records that trade places within one link, or a changed amount, still look right one by one.
  if (fingerprint(sent) !== evidenceVersion) throw new Error('The evidence and the companies are from different builds.')
  return list
}
