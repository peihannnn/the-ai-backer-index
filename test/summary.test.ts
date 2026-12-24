import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { buildAtlas } from '../src/lib/atlas.js'
import { compareInvestors } from '../src/lib/compare.ts'
import { layoutSpread } from '../src/lib/spread.ts'
import { FIRST, allAddress, compareAddress, homeAddress, pairFrom, summarize } from '../src/lib/summary.ts'
import type { Atlas } from '../src/lib/types.ts'

const atlas = buildAtlas(JSON.parse(readFileSync(new URL('../public/data/atlas.json', import.meta.url), 'utf8'))) as unknown as Atlas

test('the homepage counts are the counts of the Compare page', () => {
  for (const [left, right] of [['openai', 'anthropic'], ['deepseek', 'openai'], ['nvidia', 'openai'], ['nuro', 'wayve']] as const) {
    const s = summarize(atlas, { left, right }), c = compareInvestors(left, right, atlas.links)
    for (const group of ['shared', 'leftOnly', 'rightOnly'] as const) assert.deepEqual(s[group].map((x) => x.id).sort(), c[group].map((x) => x.id).sort(), `${left}/${right} ${group}`)
    assert.equal(s.total, c.shared.length + c.leftOnly.length + c.rightOnly.length)
  }
})
test('investors with the most companies are named first, and records are counted per company', () => {
  const s = summarize(atlas, FIRST), backed = s.shared.map((x) => atlas.links.filter((l) => l.type === 'investment' && l.from === x.id).length)
  assert.deepEqual(backed, backed.toSorted((a, b) => b - a))
  assert.ok(s.shared.every((x) => x.records[0] > 0 && x.records[1] > 0) && s.leftOnly.every((x) => x.records[0] > 0 && !x.records[1]))
})
test('a company without records is reported as missing, not as an empty answer', () => {
  assert.deepEqual(summarize(atlas, { left: 'nvidia', right: 'openai' }).missing, ['Nvidia'])
  assert.deepEqual(summarize(atlas, { left: 'deepseek', right: 'openai' }).missing, [])
})
test('the main button leads to a page that can list the investors', () => {
  const to = (left: string, right: string) => allAddress(summarize(atlas, { left, right })), anthropic = '#/sea/anthropic?filter=funded&view=list'
  assert.equal(to('nvidia', 'anthropic'), anthropic)
  assert.equal(to('anthropic', 'nvidia'), anthropic)
  assert.equal(to('deepseek', 'openai'), '#/compare/deepseek/openai')
  assert.equal(to('openai', 'anthropic'), '#/compare/openai/anthropic')
})
test('the opening pair is still the one that shares the most', () => {
  const funded = atlas.companies.filter((c) => atlas.links.some((l) => l.type === 'investment' && l.to === c.id)).map((c) => c.id), most = summarize(atlas, FIRST).shared.length
  const lists = funded.map((id) => new Set(atlas.links.filter((l) => l.type === 'investment' && l.to === id).map((l) => l.from)))
  lists.forEach((a, i) => lists.slice(i + 1).forEach((b, j) => { if ([funded[i], funded[i + 1 + j]].sort().join() !== 'anthropic,openai') assert.ok([...a].filter((x) => b.has(x)).length < most) }))
})
test('the address names the pair, and a broken one opens the first pair', () => {
  const pair = { left: 'nuro', right: 'wayve' }
  assert.equal(homeAddress(FIRST), '#/')
  assert.equal(homeAddress(pair), '#/?left=nuro&right=wayve')
  assert.deepEqual(pairFrom(atlas, pair), pair)
  for (const query of [{}, { left: 'nuro' }, { left: 'nuro', right: 'nuro' }, { left: 'nuro', right: 'not-here' }]) assert.deepEqual(pairFrom(atlas, query), FIRST)
  assert.equal(compareAddress(pair, 'nvidia'), '#/compare/nuro/wayve?investor=nvidia')
})
test('beside a short company name the middle moves over, but only as far as it may', () => {
  const at = (slack: number) => layoutSpread({ width: 520, words: [94, 308], slack, counts: [4, 1], names: [50, 40], row: 28, top: 94, least: 264, stacked: false, rise: 0 })
  assert.equal(at(0).mid, 153)
  assert.ok(at(40).mid - at(40).xl >= 112)
  assert.equal(at(5).mid, 158)
})
test('every line of the drawing stays inside it, at any width and for any count', () => {
  for (const width of [280, 350, 639, 640, 800, 1376]) for (const counts of [[0, 0], [0, 1], [9, 35], [60, 1]] as [number, number][]) for (const shown of [0, 1, 8]) {
    const stacked = width < 640, plan = layoutSpread({ width, words: [width * 0.3, width * 0.35], slack: 20, counts, names: Array(shown).fill(150), row: 36, top: 116, least: 286, stacked, rise: stacked ? 50 : 0 }), why = JSON.stringify({ width, counts, shown })
    for (const x of [plan.xl, plan.xr, plan.mid, ...plan.sides.flatMap((s) => s.ticks.map((t) => t.x))]) assert.ok(x >= 0 && x <= width, `${why}: ${x}`)
    assert.ok(plan.xl < plan.xr && plan.shared.every((s) => s.y < plan.foot), why)
    plan.sides.forEach((s, k) => { assert.equal(s.ticks.length, counts[k]); assert.equal(new Set(s.ticks.map((t) => t.x)).size, counts[k], why) })
  }
})
