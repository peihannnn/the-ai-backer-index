import test from 'node:test'
import { R, orbit } from '../src/stars/orbit.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildAtlas, neighbours, tieOf } from '../src/lib/atlas.js'
import { recordsOf } from '../src/lib/journey.js'
import { FILTERS, ONE_WAY, VERB, briefDate, firstOf, readLink, readRecord, sameAs, claimOf, countsOf, exploreHash, partOf, figuresOf, pairsOf, parseHash, recordKey, sourcesOf, whenOf } from '../src/lib/explore.js'

const load = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url)))
const atlas = buildAtlas(load('atlas.json')), evidence = load('evidence.json')
const linkOf = (from, to, type) => atlas.links.find((l) => l.from === from && l.to === to && l.type === type)
const names = (id) => { const c = atlas.byId.get(id); return [c.name, ...c.names] }

test('an address survives the trip there and back', () => {
  const s = { focus: 'openai', pair: 'nvidia', type: 'investment', from: 'nvidia', record: 'abc12', filter: 'funded', view: 'list' }
  const { parts, query } = parseHash(exploreHash(s))
  assert.deepEqual(parts, ['sea', 'openai', 'nvidia'])
  assert.deepEqual({ focus: parts[1], pair: parts[2], ...query }, s)
  assert.equal(exploreHash({ focus: 'openai', filter: 'all' }), '#/sea/openai')
  // Chosen with the evidence closed is said only when something is chosen. Without it, a link opens the evidence, as it always has.
  assert.equal(parseHash(exploreHash({ ...s, look: '1' })).query.look, '1')
  assert.equal(exploreHash({ focus: 'openai', look: '1' }), '#/sea/openai')
  assert.equal(parseHash(exploreHash(s)).query.look, undefined)
})
test('old addresses are read as before', () => {
  assert.deepEqual(parseHash('#/sea').parts, ['sea'])
  assert.deepEqual(parseHash('#/company/openai/nvidia/business').parts, ['company', 'openai', 'nvidia', 'business'])
  assert.deepEqual(parseHash('#/sea/openai/%').parts, ['sea', 'openai', '%'])
  assert.deepEqual(parseHash('').parts, [''])
})
test('every record has its own key, whatever the order', () => {
  assert.equal(new Set(evidence.map(recordKey)).size, evidence.length)
  const first = evidence[0]
  assert.equal(recordKey({ ...first }), recordKey(first))
})

test('groups match the links, and a pair appears once in Overview', () => {
  for (const c of atlas.companies.filter((c) => c.degree)) {
    const all = pairsOf(atlas, c.id), near = neighbours(atlas, c.id), counts = countsOf(atlas, c.id)
    assert.equal(all.length, near.length); assert.equal(new Set(all.map((p) => p.id)).size, all.length)
    for (const f of FILTERS.slice(1)) {
      const list = pairsOf(atlas, c.id, f.id)
      assert.equal(list.length, near.filter((n) => n.links.some((l) => tieOf(l, c.id) === f.id)).length); assert.equal(counts[f.id], list.length)
      for (const p of list) assert.equal(tieOf(p.link, c.id), f.id)
    }
  }
})
test('OpenAI and Nvidia: once in Overview, and under both filters', () => {
  const pair = pairsOf(atlas, 'openai').filter((p) => p.id === 'nvidia')
  assert.equal(pair.length, 1); assert.equal(pair[0].link.type, 'investment'); assert.deepEqual(pair[0].groups, ['funded', 'business'])
  assert.equal(pairsOf(atlas, 'openai', 'business').find((p) => p.id === 'nvidia').link.type, 'partnership')
})
test('arrows go from who acted to who received', () => {
  for (const t of ['partnership', 'rival', 'legal']) assert.ok(!ONE_WAY.has(t))
  assert.equal(claimOf(atlas, linkOf('nvidia', 'openai', 'investment')), 'Nvidia invested in OpenAI')
  assert.equal(claimOf(atlas, linkOf('openai', 'harvey', 'investment')), 'OpenAI invested in Harvey')
  for (const l of atlas.links) { assert.ok(VERB[l.type]); assert.ok(claimOf(atlas, l)) }
})

test('October 2024: the round, the valuation and the investor’s own part are kept apart', () => {
  const e = recordsOf(evidence, linkOf('nvidia', 'openai', 'investment')).find((e) => e.quote?.startsWith('In October 2024'))
  assert.deepEqual(figuresOf(e, names('nvidia')), { round: null, total: '$6.6B', valuation: '$157B', share: null })
  assert.deepEqual(whenOf(e), { event: 'October 2024', published: 'October 2, 2024' })
  assert.equal(sourcesOf(e)[0].name, 'Reuters')
})
test('the day a company was founded is not the day of its round', () => {
  const when = (quote) => whenOf({ quote, cited: [{ url: 'https://x.org', date: '2025-07-15' }] })
  assert.deepEqual(when('The company was founded in February 2025, and by July had completed a round led by Acme.'), { event: null, published: 'July 15, 2025' })
  assert.equal(when('Founded in 2020, Beta raised $5 million in March 2023.').event, 'March 2023')
})
test('a valuation is found after "bringing" and with words before the sum, and totals are still left out', () => {
  const read = (quote) => { const f = figuresOf({ type: 'investment', quote, cited: [] }, ['Acme']); return f && [f.total, f.valuation] }
  assert.deepEqual(read('Beta raised $100 million led by Acme, bringing its total amount raised to $183 million and valuing the company at $1 billion.'), ['$100M', '$1B'])
  assert.deepEqual(read('Beta raised $160 million led by Acme, valuing the legal AI company at roughly $8 billion.'), ['$160M', 'roughly $8B'])
  assert.deepEqual(read('Beta raised $20 million led by Acme, bringing its total funding to $83.3 million.'), ['$20M', null])
})
test('figures are left out unless the sentence is plain', () => {
  const read = (quote, who = ['Acme Capital']) => figuresOf({ type: 'investment', quote, cited: [] }, who)
  assert.equal(read('Acme Capital invested in Beta.'), null)
  assert.equal(read('Acme Capital has committed to investing up to $4 billion in Beta.'), null)
  assert.equal(read('Beta raised $5 million in 2019 and raised $20 million in 2021 from Acme Capital.'), null)
  assert.equal(read('By 2023, the company had raised $230 million from Acme Capital.'), null)
  assert.deepEqual(read('Beta raised over $10 million in a Series A round led by Acme Capital, valuing the company at $90 million.'), { round: 'Series A', total: 'over $10M', valuation: '$90M', share: null })
  assert.deepEqual(read('In 2024, Acme Capital invested $3 million in Beta.'), { round: null, total: null, valuation: null, share: '$3M' })
})
test('a figure shown always comes from its own sentence', () => {
  for (const e of evidence.filter((e) => e.type === 'investment')) {
    const f = figuresOf(e, names(e.from)); if (!f) continue
    for (const v of [f.total, f.valuation, f.share]) if (v) assert.ok((e.quote ?? e.note).includes(v.match(/[\d.,]+/)[0]), `${e.from} ${e.to} ${v}`)
  }
})
test('every record has a source that opens', () => { for (const e of evidence) { const s = sourcesOf(e); assert.ok(s.length); for (const x of s) assert.match(x.url, /^https?:/) } })

// ---- One contribution, however many reports
const nvidia = readLink(atlas, evidence, linkOf('nvidia', 'openai', 'investment'))
test('February and March 2026 are one investment by Nvidia, and October 2024 is another', () => {
  assert.deepEqual(nvidia.map((r) => [r.brief, r.stage, partOf(r)]), [['Mar 2026', 'Closed', '$30B (committed)'], ['Feb 2026', 'Announced', '$30B (committed)'], ['Oct 2024', 'Closed', 'Amount unavailable']])
  assert.deepEqual(sameAs(nvidia, nvidia[0]).same, [nvidia[1]]); assert.deepEqual(sameAs(nvidia, nvidia[2]), { same: [], unsure: [] })
})
test('the March record keeps the source of the amount and names the source of the closing', () => {
  assert.deepEqual(sourcesOf(nvidia[0].e).map((s) => [s.name, s.date, s.gives]), [['techcrunch.com', 'February 27, 2026', 'the amount'], ['openai.com', 'March 31, 2026', 'the closing'], ['openai.com', 'February 27, 2026', 'the amount']])
  // No record may say "closed" on the word of a page published before the closing.
  for (const e of evidence.filter((e) => e.date)) assert.ok([...e.cited, ...(e.support ?? []).filter((c) => /^the date/.test(c.gives))].some((c) => c.date === e.date), e.note)
})
test('records that only look alike are flagged, not merged', () => {
  const make = (quote, url, more) => readRecord({ type: 'investment', from: 'a', to: 'b', quote, cited: [{ url, publisher: 'x', date: 'May 1, 2024' }], page: 'B', pageUrl: 'https://x.org', ...more }, ['Acme'])
  const a = make('In May 2024, Acme invested $5 million in Beta.', 'https://x.org/1'), b = make('In June 2024, Acme invested $5 million in Beta.', 'https://x.org/2'), c = make('In May 2020, Acme invested $5 million in Beta.', 'https://x.org/3')
  assert.deepEqual(sameAs([a, b, c], a), { same: [], unsure: [b] })
  const d = make('In May 2024, Acme invested $5 million in Beta.', 'https://x.org/1', { roundId: 'b/1' }), e = make('In June 2024, Acme invested $5 million in Beta.', 'https://x.org/1', { roundId: 'b/2' })
  assert.deepEqual(sameAs([d, e], d), { same: [], unsure: [] })
})
test('a missing amount is only "Undisclosed" if the source says so, and each kind of gap has its own reason', () => {
  const read = (quote) => readRecord({ type: 'investment', quote, cited: [], page: 'B', pageUrl: 'https://x.org' }, ['Acme']), gap = (quote) => { const r = read(quote); assert.equal(r.contribution, null); return r.gap }
  assert.deepEqual(gap('Acme invested an undisclosed amount in Beta.'), { label: 'Undisclosed', why: 'The source says the amount was not made public.' })
  const silent = ['In 2024, Beta raised $5 million in a Series A round led by Acme.', 'Acme is an investor in Beta.', 'Acme has committed up to $4 billion to Beta.'].map(gap)
  assert.ok(silent.every((g) => g.label === 'Amount unavailable')); assert.equal(new Set(silent.map((g) => g.why)).size, 3)
})
test('a record opens on the latest confirmed round, and a press report only if there is nothing else', () => {
  for (const l of atlas.links.filter((l) => l.type === 'investment')) {
    const list = readLink(atlas, evidence, l), first = firstOf(list); assert.ok(first)
    if (first.e.reported) assert.ok(list.every((r) => r.e.reported), `${l.from} ${l.to}`)
    for (const r of list) { assert.ok(r.what && partOf(r)); if (r.stage === 'Closed') assert.match(r.e.quote ?? r.e.note, /closed|completed/i) }
  }
  assert.equal(briefDate('October 2, 2024'), 'Oct 2024'); assert.equal(briefDate('2018'), '2018'); assert.equal(briefDate(null), null)
})
test('an address keeps a question only where it belongs', () => {
  assert.equal(exploreHash({ focus: 'openai', filter: 'funded', also: 'works' }), '#/sea/openai?filter=funded&also=works')
  assert.equal(exploreHash({ focus: 'openai', filter: 'backs', also: 'works' }), '#/sea/openai?filter=backs')
})
test('Explore gives every tie one star, inside the circle and in its own place, whatever the company', () => {
  for (const c of atlas.companies.filter((c) => c.degree)) for (const f of FILTERS) {
    const n = pairsOf(atlas, c.id, f.id).length, { stars, arcs } = orbit(atlas, c.id, f.id)
    assert.equal(stars.length, f.id === 'all' ? arcs.reduce((s, k) => s + pairsOf(atlas, c.id, k.id).length, 0) : n, `${c.id} ${f.id}`)
    assert.equal(new Set(stars.map((s) => s.key)).size, stars.length)
    for (const s of stars) assert.ok(s.r > 60 && s.r < R - 8, `${c.id} ${s.key} at ${s.r}`)
    for (const [i, s] of stars.entries()) if (i) assert.ok(s.a - stars[i - 1].a > 0.07, `${c.id} ${s.key}`)
  }
})
