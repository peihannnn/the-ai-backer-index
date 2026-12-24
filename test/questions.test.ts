// The guided questions are written by hand, so each claim they make is checked against the data.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { buildAtlas } from '../src/lib/atlas.js'
import { collectedOn, coverage, repeatsIn } from '../src/lib/coverage.ts'
import { QUESTIONS } from '../src/lib/questions.ts'
import { summarize } from '../src/lib/summary.ts'
import type { Atlas, EvidenceRecord } from '../src/lib/types.ts'

const read = (file: string) => JSON.parse(readFileSync(new URL(`../public/data/${file}`, import.meta.url), 'utf8'))
const atlas = buildAtlas(read('atlas.json')) as unknown as Atlas, evidence = read('evidence.json') as EvidenceRecord[]
const investments = atlas.links.filter((l) => l.type === 'investment'), group = (id: string) => atlas.byId.get(id)!.group
const backed = (from: string, to: string) => investments.some((l) => l.from === from && l.to === to)

// Every pair with a shared investor, the most shared first.
const lists = new Map<string, Set<string>>()
for (const l of investments) lists.set(l.to, (lists.get(l.to) ?? new Set()).add(l.from))
const funded = [...lists.keys()]
const pairs = funded.flatMap((a, i) => funded.slice(i + 1).map((b) => ({ ids: [a, b], both: [...lists.get(a)!].filter((x) => lists.get(b)!.has(x)).length }))).filter((p) => p.both).sort((a, b) => b.both - a.both)
/** The one pair with the most, or nothing if two pairs tie. */
const clearly = (list: typeof pairs) => (list[0]!.both > (list[1]?.both ?? 0) ? [...list[0]!.ids].sort() : [])
const asked = (ask: string) => { const q = QUESTIONS.find((x) => x.ask === ask); assert.ok(q, ask); return q }
const ids = (q: { left: string; right: string }) => [q.left, q.right].sort()

test('there are five questions, and every pair has a real answer', () => {
  assert.equal(QUESTIONS.length, 5)
  for (const q of QUESTIONS) { const s = summarize(atlas, q); assert.ok(s.shared.length > 0 && !s.missing.length, q.ask); assert.equal(s.shared.length, pairs.find((p) => ids(q).every((id) => p.ids.includes(id)))!.both) }
})
test('Which two companies share the most investors?', () => assert.deepEqual(clearly(pairs), ids(asked('Which two companies share the most investors?'))))
test('After OpenAI, who shares the most with Anthropic?', () =>
  assert.deepEqual(clearly(pairs.filter((p) => p.ids.includes('anthropic') && !p.ids.includes('openai'))), ids(asked('After OpenAI, who shares the most with Anthropic?'))))
test('Do direct competitors share backers?', () => {
  const q = asked('Do direct competitors share backers?')
  assert.ok(atlas.links.some((l) => l.type === 'rival' && ids(q).join() === [l.from, l.to].sort().join()))
  assert.ok(summarize(atlas, q).shared.length > 1)
})
test('Do the same chip makers back different labs?', () => {
  const q = asked('Do the same chip makers back different labs?')
  assert.ok(ids(q).every((id) => group(id) === 'Model labs'))
  // "Chip makers" is plural, so two of them have to have backed both.
  assert.ok(summarize(atlas, q).shared.filter((x) => group(x.id) === 'Chips & hardware' && ids(q).every((id) => backed(x.id, id))).length >= 2)
})
test('Which robotics and vehicle companies overlap most?', () =>
  assert.deepEqual(clearly(pairs.filter((p) => p.ids.every((id) => group(id) === 'Robotics & vehicles'))), ids(asked('Which robotics and vehicle companies overlap most?'))))

test('the coverage figures are counts of the data', () => {
  const c = coverage(atlas)
  assert.equal(c.companies, lists.size)
  assert.equal(c.investors, new Set(investments.map((l) => l.from)).size)
  assert.equal(c.records, evidence.filter((e) => e.type === 'investment').length)
  assert.equal(c.depth.reduce((n, g) => n + g.companies, 0), c.companies)
})
test('the page says each investment record has its source, so each one must', () => {
  for (const e of evidence.filter((x) => x.type === 'investment')) assert.ok(('pageUrl' in e && e.pageUrl) || e.cited.some((c) => /^https?:/.test(c.url)), `${e.from} ${e.to}`)
})
test('the method adds up: every match is rejected, a duplicate or kept, and every record has an origin', () => {
  const s = atlas.stats
  assert.ok(repeatsIn(s) >= 0 && s.relabelled <= s.kept)
  assert.equal(s.kept + s.named + s.manual, s.evidence)
  assert.match(collectedOn(s), /^\d{1,2} [A-Z][a-z]+ \d{4}$/)
})
