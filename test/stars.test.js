// The star pages' own reading of the data: chains, years and questions.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { buildAtlas } from '../src/lib/atlas.js'
import { quiz, routes, starData, stepsFrom, web, years } from '../src/stars/data.js'

const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url), 'utf8'))
const atlas = buildAtlas(read('atlas.json')), evidence = read('evidence.json'), data = starData(atlas, evidence)
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647

test('every investment is on the chart once', () => {
  assert.equal(data.ties.length, atlas.links.filter((l) => l.type === 'investment').length)
  assert.equal(data.companies.reduce((n, c) => n + c.by.size, 0), data.ties.length)
})
test('a year holds the ties first recorded in it, and none is lost', () => {
  const y = years(data)
  assert.equal(y.list.reduce((n, g) => n + g.ties.length, 0) + y.none, data.ties.length)
  for (const g of y.list) for (const t of g.ties) { assert.equal(Math.floor(t.first.t), g.y); assert.ok(t.dates.every((d) => d.t >= t.first.t)); assert.ok(t.opening) }
})
test('every route is real, as short as can be, and never uses a rival, a lawsuit or an unconfirmed tie', () => {
  for (const money of [false, true]) { const near = web(atlas, money), ids = [...near.keys()], rnd = seeded(7)
    for (const ls of [...near.values()].flatMap((m) => [...m.values()].flat())) assert.ok(money ? ls.type === 'investment' : !['rival', 'legal', 'unconfirmed'].includes(ls.type))
    for (let i = 0; i < 300; i++) { const [a, b] = [ids[Math.floor(rnd() * ids.length)], ids[Math.floor(rnd() * ids.length)]], all = routes(near, a, b), far = stepsFrom(near, a).get(b)
      if (a === b || far === undefined) { assert.equal(all.length, 0); continue }
      assert.ok(all.length); assert.equal(new Set(all.map(String)).size, all.length)
      for (const p of all) { assert.equal(p.length, far + 1); assert.deepEqual([p[0], p.at(-1)], [a, b]); p.slice(1).forEach((id, k) => assert.ok(near.get(p[k]).get(id).length)) } } }
})
test('a question has four different answers and only one of them is right', () => {
  for (let s = 1; s <= 400; s++) for (const q of quiz(data, seeded(s * 7919))) {
    assert.equal(new Set(q.options).size, 4); assert.ok(q.options.includes(q.right)); const wrong = q.options.filter((o) => o !== q.right)
    if (q.kind === 'who') for (const o of wrong) assert.ok([...q.about.backs.keys()].some((c) => !o.backs.has(c)), `${o.name} fits too`)
    if (q.kind === 'missing') { assert.ok(q.about.backs.has(q.right)); for (const o of wrong) assert.ok(!q.about.backs.has(o)) }
    if (q.kind === 'first') for (const o of wrong) assert.ok(Math.floor(q.about.by.get(o).first.t) > Math.floor(q.about.by.get(q.right).first.t))
  }
})

test('no quotation has lost an amount or a name on its way here', () => {
  for (const e of evidence) if (e.quote) assert.doesNotMatch(e.quote, /\(\s*\)|\bvalued at\W*$|\braised from\b|,? and\W*$|\bsecured \d/, e.quote)
})
test('Australian dollars are not shown as US dollars', () => {
  const tie = data.ties.find((t) => t.a.id === 'sequoia-capital' && t.b.id === 'canva'), [r] = tie.read()
  assert.deepEqual([r.total.value, r.valuation.value], ['A$40M', 'A$1B'])
})
test('an investor who joined a later round is not dated by the first', () => {
  const first = (a, b) => data.ties.find((t) => t.a.id === a && t.b.id === b).first?.say
  assert.deepEqual([first('zhenfund', 'manus'), first('hongshan', 'manus'), first('founders-fund', 'figma')], ['2023', '2024', '2020'])
})
test('every pair Connect suggests is joined by a chain', () => {
  const near = web(atlas), pairs = JSON.parse(/IDEAS = (\[\[.*?\]\])/.exec(readFileSync(new URL('../src/stars/Connect.svelte', import.meta.url), 'utf8'))[1].replaceAll("'", '"'))
  assert.equal(pairs.length, 6)
  for (const [a, b] of pairs) assert.ok(routes(near, a, b).length, `${a} > ${b}`)
})
test('an investment dated from another source shows that source', () => {
  const first = (a, b) => { const t = data.ties.find((t) => t.a.id === a && t.b.id === b); return [t.first?.say, evidence.some((e) => e.from === a && e.to === b && e.support?.some((c) => c.gives))] }
  for (const [a, b, year] of [['8vc', 'anduril-industries', '2021'], ['paradigm', 'harmonic', '2025'], ['silicon-valley-bank', 'shield-ai', '2019'], ['institutional-venture-partners', 'perplexity', '2024']]) assert.deepEqual(first(a, b), [year, true], `${a} > ${b}`)
  assert.equal(first('accel', 'perplexity')[0], undefined)
})
