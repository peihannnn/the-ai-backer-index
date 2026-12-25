import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildAtlas, neighbours } from '../src/lib/atlas.js'
import { FILTERS, countsOf, pairsOf } from '../src/lib/explore.js'
import { across, headPath, lineOf, oneWay, overlapOf, reachOf, roleOf, shownOf, startOf, stepOf, track, type Pair } from '../src/lib/ties.ts'
import type { Atlas, Link } from '../src/lib/types.ts'

const atlas: Atlas = buildAtlas(JSON.parse(readFileSync(new URL('../public/data/atlas.json', import.meta.url), 'utf8')))
const tied = atlas.companies.filter((c) => c.degree)
const link = (type: Link['type'], from = 'a', to = 'b'): Link => ({ type, from, to, evidence: [] })

test('for every company, the groups add up to the total plus the ones that count more than once', () => {
  for (const c of tied) {
    const o = overlapOf(atlas, c.id), counts = countsOf(atlas, c.id) as Record<string, number>, pairs = pairsOf(atlas, c.id) as Pair[]
    assert.equal(o.companies, neighbours(atlas, c.id).length, c.id)
    assert.equal(o.entries, FILTERS.slice(1).reduce((s: number, f: { id: string }) => s + counts[f.id]!, 0), c.id)
    assert.equal(o.entries - o.companies, pairs.reduce((s, p) => s + p.groups.length - 1, 0), c.id)
    assert.equal(o.sets.reduce((s, [, list]) => s + list.length, 0), o.twice, c.id)
  }
})
test('OpenAI: 57 companies, 7 in two groups, 64 entries', () => {
  const o = overlapOf(atlas, 'openai')
  assert.deepEqual([o.companies, o.twice, o.entries], [57, 7, 64])
  assert.deepEqual(o.sets.map(([name, list]) => [name, list.length]), [['Funded by and Business', 5], ['Invested in and Business', 2]])
})
test('what is drawn, what is not, and the rest add up to everything on record', () => {
  for (const c of tied.slice(0, 40)) {
    const drawn = new Set((pairsOf(atlas, c.id) as Pair[]).slice(0, 12).map((p) => p.id))
    for (const id of drawn) {
      const r = reachOf(atlas, id, c.id, drawn)
      assert.equal(r.here.length + r.hidden.length + r.beyond, r.all, `${c.id} ${id}`)
      assert.equal(r.all, neighbours(atlas, id).length - 1); assert.ok(r.here.every((n) => drawn.has(n.company.id)) && r.hidden.every((n) => !drawn.has(n.company.id)))
      assert.ok(![...r.here, ...r.hidden].some((n) => n.company.id === c.id), 'the one in the middle is not an "other" connection')
    }
  }
})
test('an unconfirmed investment has a line of its own, and says so in words', () => {
  assert.equal(lineOf(link('unconfirmed')), 'unconfirmed'); assert.equal(lineOf(link('investment')), 'investment')
  assert.equal(roleOf(link('unconfirmed'), 'b', 'B'), 'unconfirmed investor')
  assert.equal(roleOf(link('unconfirmed'), 'b', 'B', ['other', 'funded']), 'unconfirmed investor in one round, confirmed in another')
  // WeRide: Sinovation Ventures is one company, with one investment that counts and one that does not.
  const o = overlapOf(atlas, 'weride')
  assert.deepEqual([o.companies, o.twice, o.entries], [4, 1, 5])
  assert.deepEqual(o.sets[0]![1].map((p) => p.links.map((l) => l.type).sort()), [['investment', 'unconfirmed']])
})
test('partners and rivals have no arrow, money does', () => {
  assert.deepEqual((['investment', 'supply', 'partnership', 'rival', 'legal'] as const).map((t) => oneWay(link(t))), [true, true, false, false, false])
  assert.equal(across(link('investment'), 'a'), 'b'); assert.equal(across(link('investment'), 'b'), 'a')
  assert.equal(roleOf(link('supply'), 'b', 'B'), 'supplier'); assert.equal(roleOf(link('supply'), 'a', 'A'), 'customer')
  assert.equal(roleOf(link('partnership'), 'a', 'A', ['funded', 'business']), 'partner, also an investor')
})
test('a list starts short and opens in steps, and never drops the chosen company', () => {
  assert.deepEqual([stepOf(false), stepOf(true), startOf('funded', false, false), startOf('business', false, false), startOf('business', false, true), startOf('funded', true, true)], [10, 5, 10, 5, 10, 5])
  const all = pairsOf(atlas, 'openai', 'funded') as Pair[], far = all.at(-1)!.id, some = shownOf(all, 10, [far, null])
  assert.equal(some.length, 11); assert.equal(some.at(-1)!.id, far)
  assert.equal(shownOf(all, 10, [all[0]!.id, 'not-an-investor']).length, 10)
  assert.equal(shownOf(all, 99, [far]).length, all.length)
})
test('drawn paths hold numbers only, also when two points fall together', () => {
  for (const d of [track([[0, 0], [0, 0], [10, 0], [10, 40]]), track([[0, 0], [30, 0]]), headPath([5, 5], Math.PI)]) assert.doesNotMatch(d, /NaN|undefined|Infinity/)
  assert.equal(track([[0, 0], [30, 0]]), 'M0.0 0.0L30.0 0.0')
})
