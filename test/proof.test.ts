import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildAtlas } from '../src/lib/atlas.js'
import { announcement, briefer, opening, proofOf } from '../src/lib/proof.ts'
import type { Atlas, EvidenceRecord } from '../src/lib/types.ts'

const read = (name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'))
const atlas = buildAtlas(read('atlas')) as unknown as Atlas, evidence = read('evidence') as EvidenceRecord[]
const links = atlas.links.filter((l) => l.type === 'investment')
const proof = (from: string, to: string, chosen?: string) => proofOf(atlas, evidence, from, to, links.find((l) => l.from === from && l.to === to)?.evidence ?? [], chosen)

test('no records gives no proof, so nothing can be shown as an amount', () => assert.equal(proof('softbank', 'anthropic'), null))
test('a stated contribution names who stated it and its condition', () => {
  assert.deepEqual(proof('amazon', 'openai')!.contribution, { value: '$50B', terms: 'committed, partly conditional', since: 'since completed', by: 'techcrunch.com', passage: 0, reported: false })
})
test('a quotation is credited to Wikipedia, then to the source it cites', () => {
  const p = proof('nvidia', 'openai')!, october = proof('nvidia', 'openai', p.records.find((r) => r.date === 'Oct 2024')!.key)!
  assert.deepEqual(october.round, { value: '$6.6B', by: 'Wikipedia, citing Reuters', passage: 0, reported: false, terms: null })
  assert.match(october.passages[0]!.sources[0]!.name, /^Wikipedia/)
})
test('a chosen record is the one read, and an unknown key falls back to the first choice', () => {
  const p = proof('amazon', 'anthropic')!, last = p.records.at(-1)!.key
  assert.equal(proof('amazon', 'anthropic', last)!.now, last)
  assert.equal(proof('amazon', 'anthropic', 'gone')!.now, p.now)
})
test('every investment has either a contribution or a reason, a source, and labels that differ', () => {
  for (const l of links) for (const r of proofOf(atlas, evidence, l.from, l.to, l.evidence)!.records) {
    const p = proofOf(atlas, evidence, l.from, l.to, l.evidence, r.key)!, at = `${l.from} > ${l.to}`
    assert.ok(!!p.contribution !== !!p.gap, at)
    assert.ok(p.passages.length && p.passages.every((x) => x.sources.length && x.sources.every((s) => /^https?:/.test(s.url))), at)
    assert.equal(new Set(p.records.map((x) => x.date)).size, p.records.length, at)
  }
})
test('"Undisclosed" only when the source says so; otherwise the amount is unavailable, with the reason', () => {
  assert.equal(proof('snap', 'niantic-spatial')!.gap!.label, 'Undisclosed')
  assert.equal(proof('microsoft', 'openai')!.gap!.label, 'Amount unavailable')
  for (const l of links) for (const r of proof(l.from, l.to)!.records) {
    const p = proof(l.from, l.to, r.key)!, words = evidence.filter((e) => e.from === l.from && e.to === l.to).map((e) => e.quote ?? e.note).join(' ')
    if (p.gap?.label === 'Undisclosed') assert.match(words, /undisclosed|unspecified|not disclosed/i)
  }
})
test('a shortened quotation is the exact opening and never ends inside a sum', () => {
  assert.equal(opening('Short enough.'), null)
  for (const e of evidence) if (e.quote) {
    const start = opening(e.quote)
    if (!start) continue
    assert.ok(e.quote.startsWith(start.slice(0, -1)), start)
    assert.doesNotMatch(start, /[$€£¥]?\d[\d,.]*…$/)
    assert.ok(start.length > 40, start)
  }
})
test('records of one round are explained, and only the evidence decides what is a closing or an announcement', () => {
  const march = proof('amazon', 'openai')!
  assert.equal(march.relation, 'One funding round, counted once: the Feb 2026 quotation announces it and our Mar 2026 note records its closing.')
  assert.equal(march.dateNote, 'Closed')
  const february = proof('amazon', 'openai', march.records.find((r) => r.sameRound)!.key)!
  // The quotation says "raised". The label rests on OpenAI's own announcement, which the passage names as a source.
  assert.equal(february.dateNote, 'Announced')
  assert.ok(february.passages[0]!.sources.some((s) => s.extra && s.url === 'https://openai.com/index/scaling-ai-for-everyone/'))
  assert.match(february.passages[0]!.date, /Feb 2026/)
  assert.equal(proof('amazon', 'anthropic')!.relation, null)
  for (const l of links) for (const r of proof(l.from, l.to)!.records) {
    const p = proof(l.from, l.to, r.key)!, words = p.passages[0]!.text
    if (p.dateNote === 'Announced') assert.ok(/announc/i.test(words) || p.passages[0]!.says.some((s) => s.startsWith('When announced')), words)
    if (p.dateNote === 'Closed') assert.match(words, /closed|completed/i)
    assert.equal(!!p.relation, p.passages.length > 1)
  }
})
test('dates shorten only their month', () => {
  assert.deepEqual(['March 31, 2026', 'May 28, 2026', 'September 2023', '2023'].map(briefer), ['Mar 31, 2026', 'May 28, 2026', 'Sep 2023', '2023'])
})
test('an announced amount always carries its condition and says when only the press reports it', () => {
  const say = (from: string, to: string, name: string, pick?: RegExp) => { const p = proof(from, to)!, r = pick && p.records.find((r) => pick.test(r.date)); return announcement(name, r ? proof(from, to, r.key)! : p) }
  assert.equal(say('amazon', 'openai', 'OpenAI', /Mar 2026/), 'OpenAI, Mar 2026 note. Contribution: $50B, committed, partly conditional; since completed.')
  assert.equal(say('tencent', 'deepseek', 'DeepSeek', /Jun 2026/), 'DeepSeek, Jun 2026 note. Contribution: CNY 10B, press report.')
  assert.equal(say('amazon', 'anthropic', 'Anthropic', /May 2026/), 'Anthropic, May 2026 note. Contribution: $5B, committed.')
  assert.match(say('microsoft', 'openai', 'OpenAI'), /Contribution: Amount unavailable\.$/)
  const p = proof('amazon', 'openai')!
  assert.match(announcement('OpenAI', { ...p, contribution: { ...p.contribution!, reported: true } }), /\$50B, committed, partly conditional; since completed, press report\.$/)
})
