import assert from 'node:assert/strict'
import test from 'node:test'
import { layoutSky, placeCard } from '../src/lib/sky.ts'

const ask = { width: 1440, height: 824, phone: false, beyond: { x: 900, y: 500 }, top: 124, bottom: 84, words: [{ x0: 490, x1: 950, y0: 0, y1: 124 }], names: Array.from({ length: 19 }, (_, i) => 50 + ((i * 37) % 170)), row: 36, only: [9, 35] as [number, number], titles: [110, 140] as [number, number], others: Array.from({ length: 20 }, (_, i) => ({ investors: 21 - i, label: 90 })), singles: 300 }
test('every investor has one star, and every other company as many as it has investors', () => {
  const plan = layoutSky(ask)
  assert.deepEqual(plan.shared.map((s) => s.index).sort((a, b) => a - b), ask.names.map((_, i) => i))
  assert.deepEqual(plan.fans.map((f) => f.length), [9, 35])
  assert.equal(plan.clusters.length, ask.others.length)
  for (const c of plan.clusters) assert.equal(c.spokes.length, ask.others[c.index]!.investors)
})
test('the universe goes on past the window, and no company lies on the words, a name or another company', () => {
  const others = Array.from({ length: 100 }, (_, i) => ({ investors: 1 + (i % 12), label: 60 + ((i * 13) % 90) })), { clusters, shared } = layoutSky({ ...ask, others })
  assert.ok(clusters.length >= 98, `${clusters.length} of 100 found a place`)
  assert.ok(clusters.some((c) => c.x > ask.width) && clusters.some((c) => c.x < 0) && clusters.some((c) => c.y < 0) && clusters.some((c) => c.y > ask.height))
  const label = (c: (typeof clusters)[number]) => ({ x0: c.x - others[c.index]!.label / 2, x1: c.x + others[c.index]!.label / 2, y0: c.labelY - 10, y1: c.labelY + 10 }), meet = (a: ReturnType<typeof label>, b: ReturnType<typeof label>) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1
  const labels = clusters.map(label), fixed = [...ask.words, ...shared.map((s) => ({ x0: s.x, x1: s.to, y0: s.y - 10, y1: s.y + 10 }))]
  labels.forEach((l, i) => { for (const o of [...labels.slice(i + 1), ...fixed]) assert.ok(!meet(l, o)) })
})
test('the same window always shows the same sky', () => assert.deepEqual(layoutSky(ask), layoutSky(ask)))
test('the card stays inside the map and never covers the star it is about', () => {
  const card = { width: 312, height: 345 }, room = { x0: 448, y0: 12, x1: 1424, y1: 808 }
  for (let x = 460; x < 1400; x += 47) for (let y = 30; y < 790; y += 31) for (const side of ['left', 'right'] as const) {
    const star = { x0: x - 6, x1: x + 6, y0: y - 6, y1: y + 6 }, p = placeCard(star, card, room, side)
    assert.ok(p.x >= room.x0 && p.x + card.width <= room.x1 && p.y >= room.y0 && p.y + card.height <= room.y1, `${x} ${y} ${side} leaves the map`)
    assert.ok(p.x >= star.x1 || p.x + card.width <= star.x0 || p.y >= star.y1 || p.y + card.height <= star.y0, `${x} ${y} ${side} covers the star`)
  }
})
