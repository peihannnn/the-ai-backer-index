// Sources that have gone, what stands in for them, and the addresses that must keep working while that changes.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildAtlas } from '../src/lib/atlas.js'
import { figuresOf, readLink as readAny, recordKey, sourcesOf } from '../src/lib/explore.js'
import { forward } from '../src/lib/moved.ts'
import { proofOf } from '../src/lib/proof.ts'
import type { Atlas, EvidenceRecord, Link } from '../src/lib/types.ts'

const read = (path: string) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))
const atlas = buildAtlas(read('public/data/atlas.json')) as unknown as Atlas, evidence = read('public/data/evidence.json') as EvidenceRecord[]
const series = (atlas as unknown as { series: Record<string, { revenue: { date: string; source: string; gives?: string }[]; leftOut?: Record<string, string[]> }> }).series
const readLink = readAny as (a: Atlas, e: EvidenceRecord[], l: Link) => { key: string; contribution: unknown; total: { value: string } | null; gap: { label: string } }[]
const linkOf = (from: string, to: string) => atlas.links.find((l) => l.type === 'investment' && l.from === from && l.to === to)!

test('every record address that was ever shared still opens a record of the same tie', () => {
  // Written on December 25, 2026. Add to it, never take away.
  for (const [tie, keys] of Object.entries(read('test/fixtures/shared-links.json') as Record<string, string[]>)) {
    const [type, from, to] = tie.split(' '), link = atlas.links.find((l) => l.type === type && l.from === from && l.to === to)
    const now = new Set(link?.evidence.map((i) => recordKey(evidence[i]!)))
    for (const key of keys) assert.ok(now.has(key), `${tie} ${key}`)
  }
  assert.equal(new Set(evidence.map(recordKey)).size, evidence.length)
})

test('Emergent Labs keeps its three investors, now as our own notes from pages that can be read', () => {
  const expected = [['lightspeed-venture-partners', 'zcx3s6a6eeva', '$23M'], ['softbank', '2981786lw2xu5', '$70M'], ['khosla-ventures', '2yfdo8qitpw5m', '$70M']] as const
  for (const [from, key, total] of expected) {
    const l = linkOf(from, 'emergent-labs'), [r] = readLink(atlas, evidence, l), e = evidence[l.evidence[0]!]!
    assert.equal(r!.key, key)
    assert.ok(e.note && !e.quote && e.cited[0]!.url.startsWith('https://techcrunch.com/'))
    // The size of the round is never one investor's money.
    assert.equal(r!.contribution, null); assert.equal(r!.gap.label, 'Amount unavailable'); assert.equal(r!.total!.value, total)
    const p = proofOf(atlas, evidence, from, 'emergent-labs', l.evidence, key)!
    assert.equal(p.passages[0]!.kind, 'note'); assert.equal(p.round!.value, total); assert.equal(p.contribution, null)
  }
  assert.equal(evidence.filter((e) => 'page' in e && e.page === 'Emergent Labs').length, 0)
  assert.equal((atlas.byId.get('emergent-labs') as unknown as { wiki: string | null }).wiki, null)
})

test('a round written on a note is read as the round, whatever the words are', () => {
  const e = { type: 'investment', note: 'A led it, Series A: $5M', round: { name: 'Series A', total: '$5M' }, cited: [] }
  assert.deepEqual(figuresOf(e, ['A']), { round: 'Series A', total: '$5M', valuation: null, share: null })
})

test('an archived copy is of the very page that is cited, which stays as it was', () => {
  const all = evidence.flatMap((e) => [...e.cited, ...(e.support ?? [])]).filter((c) => c.archive)
  assert.equal(new Set(all.map((c) => c.url)).size, 11)
  for (const c of all) assert.match(c.archive!, /^https:\/\/web\.archive\.org\/web\/\d{14}\//)
  for (const c of all) assert.equal(c.archive!.replace(/^https:\/\/web\.archive\.org\/web\/\d{14}\//, ''), c.url)
  for (const e of evidence) for (const s of sourcesOf(e)) assert.equal((s as { archive?: string | null }).archive ?? null, [...e.cited, ...(e.support ?? [])].find((c) => c.url === s.url)?.archive ?? null)
})

test('a source we added is never passed off as one the quotation cites', () => {
  for (const [from, to, host] of [['capitalg', 'duolingo', 'duolingo-data'], ['lightspeed-venture-partners', 'sarvam-ai', 'sarvam.ai'], ['khosla-ventures', 'sarvam-ai', 'sarvam.ai'], ['sequoia-capital', 'picsart', 'picsart-10-million']] as const) {
    const e = linkOf(from, to).evidence.map((i) => evidence[i]!).find((x) => x.support?.some((c) => c.url.includes(host)))
    assert.ok(e?.quote, `${from} > ${to}`)
    assert.ok(!e.cited.some((c) => c.url.includes(host)))
  }
})

test('Zhipu’s revenue: no figure rests on the prospectus that is gone, and the half-year sum is left out, with the reason', () => {
  const { revenue, leftOut } = series['zhipu-z-ai']!
  assert.ok(revenue.every((p) => !p.source.includes('sehk25121901755')))
  assert.ok(!revenue.some((p) => p.date === '2024-10-01'))
  assert.match(leftOut!.revenue![0]!, /\$37\.5M, is left out/)
  assert.equal(revenue.filter((p) => p.gives).length, 4)
})

test('old addresses lead to the same company or investor, and only old ones are changed', () => {
  const to = (hash: string) => forward(hash, atlas)
  assert.equal(to('#/who/openai'), '#/company/openai')
  assert.equal(to('#/who/openai/nvidia'), '#/company/openai/nvidia/funded')
  assert.equal(to('#/who'), '#/')
  assert.equal(to('#/backs/nvidia'), '#/company/nvidia/backs')
  assert.equal(to('#/backs'), '#/sea')
  const backed = new Map<string, number>()
  for (const l of atlas.links) if (l.type === 'investment') backed.set(l.from, (backed.get(l.from) ?? 0) + 1)
  const [, top] = to('#/sea/most')!.match(/^#\/sea\/(.+)\?filter=backs$/)!
  assert.equal(backed.get(top!), Math.max(...backed.values()))
  assert.equal(atlas.byId.get(to('#/sea/who-model-labs')!.slice(6))!.group, 'Model labs')
  for (const hash of ['', '#/', '#/sea', '#/sea/openai/nvidia?type=investment&record=1vz5sgxknhk8q', '#/sea/nobody-here', '#/sea/who-nobody', '#/company/openai', '#/compare/openai/anthropic']) assert.equal(to(hash), null, hash)
  // Nothing leads on twice.
  for (const hash of ['#/who/openai', '#/backs/nvidia', '#/sea/most', '#/sea/who-investors', '#/who', '#/backs']) assert.equal(to(to(hash)!), null, hash)
})
