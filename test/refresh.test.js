// The monthly look for new records: what it lists, and what it leaves out.
import fs from 'node:fs'
import { recordKey } from '../src/lib/explore.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { changes, report } from '../pipeline/changes.mjs'
const held = JSON.parse(readFileSync(new URL('../public/data/evidence.json', import.meta.url), 'utf8'))
const raw = (e, more) => ({ key: 'k', type: e.type, from: e.from, to: e.to, year: e.year, quote: e.quote, article: e.page, ...more })

test('the data the site already has gives nothing to review', () => {
  const same = held.filter((e) => e.quote).map((e) => raw(e, { from: e.to, to: e.from }))
  assert.deepEqual(changes(same, held, {}), { added: [], reworded: [], gone: [] })
})
test('new, reworded, gone and rejected sentences are told apart', () => {
  const old = [{ type: 'investment', from: 'a', to: 'b', quote: 'In 2024 A invested 10 million dollars in B.', page: 'B' }, { type: 'investment', from: 'c', to: 'b', quote: 'C led the seed round of B.', page: 'B' }]
  const now = [{ key: '1', type: 'investment', from: 'a', to: 'b', quote: 'In 2024 A invested 12 million dollars in B.', article: 'B' }, { key: '2', type: 'partnership', from: 'b', to: 'd', quote: 'B works with D.', article: 'B' }, { key: '3', type: 'rival', from: 'b', to: 'e', quote: 'B is not E.', article: 'B' }]
  const it = changes(now, old, { 3: 'no tie' })
  assert.deepEqual([it.added.map((e) => e.key), it.reworded.map((e) => [e.key, e.was]), it.gone.map((e) => e.from)], [['2'], [['1', old[0].quote]], ['c']])
  assert.match(report(it, '2027-01-01'), /## New: 1[\s\S]*B works with D[\s\S]*## Reworded: 1[\s\S]*was: “In 2024 A invested 10[\s\S]*## Gone: 1/)
})
test('what a refresh brought in is on the site, and a record with newer words keeps the address it had', () => {
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')), held = read('public/data/evidence.json'), { rejected, repaired, kept } = read('pipeline/corrections.json')
  for (const e of read('pipeline/later.json').records) {
    const on = held.filter((h) => h.quote === e.quote && [h.from, h.to].sort().join() === [e.from, e.to].sort().join())
    assert.equal(on.length, rejected[e.key] ? 0 : 1, `${e.from} ${e.to}`)
    if (e.was) assert.equal(recordKey(on[0]), recordKey({ ...on[0], key: undefined, quote: repaired[e.quote] }))
  }
  for (const quote of Object.keys(kept)) assert.ok(held.some((h) => h.quote === quote), quote)
})
