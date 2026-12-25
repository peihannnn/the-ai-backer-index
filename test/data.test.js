// Checks the published database itself. The site won't deploy if one fails.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { KINDS, whoId } from '../src/lib/kinds.ts'
import { CATEGORIES } from '../src/lib/world.js'
import { topBackers } from '../src/lib/journey.js'
import { GROUPS, LENSES, TIES, tieOf, buildAtlas, findPath, markNames, neighbours, search, sideOf, visibleLinks } from '../src/lib/atlas.js'
const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url)))
const data = read('atlas.json'), evidence = read('evidence.json'), atlas = buildAtlas(data)
const corrections = JSON.parse(readFileSync(new URL('../pipeline/corrections.json', import.meta.url)))

test('every link has evidence about the same two companies', () => {
  for (const l of data.links) {
    assert.ok(l.evidence.length > 0)
    for (const i of l.evidence) assert.deepEqual([evidence[i].type, evidence[i].from, evidence[i].to], [l.type, l.from, l.to])
  }
})
test('every piece of evidence has a source to open', () => {
  for (const e of evidence) {
    assert.ok(e.pageUrl || e.cited.length, `${e.from} / ${e.to}`)
    for (const c of e.cited) assert.match(c.url, /^https?:\/\//)
    if (e.quote) assert.match(e.pageUrl, /oldid=\d+$/)
  }
})
test('ids are unique, known and never linked to themselves', () => {
  assert.equal(atlas.byId.size, data.companies.length)
  for (const l of data.links) { assert.ok(atlas.byId.has(l.from) && atlas.byId.has(l.to)); assert.notEqual(l.from, l.to) }
})
test('headline numbers match the data', () => {
  assert.equal(data.stats.evidence, evidence.length)
  assert.equal(data.stats.pairs, new Set(data.links.map((l) => [l.from, l.to].sort().join())).size)
  assert.equal(data.stats.quotes, evidence.filter((e) => e.quote).length)
  // About explains every match: rejected, repeated or kept.
  assert.ok(data.stats.reviewed - data.stats.rejected - data.stats.kept >= 0)
  assert.equal(data.stats.linked, data.companies.filter((c) => c.degree).length)
})
test('known facts come out the right way round', () => {
  assert.ok(has('investment', 'amazon', 'anthropic'))
  assert.ok(has('acquisition', 'spacex', 'xai-spacexsi') && !has('acquisition', 'xai-spacexsi', 'spacex'))
  assert.ok(has('people', 'openai', 'anthropic'))
  assert.ok(!has('acquisition', 'adobe', 'figma'), 'called-off deal')
})
test('path finder returns a connected chain', () => {
  const p = findPath(atlas, 'mistral-ai', 'moonshot-ai-kimi')
  assert.equal(p[0].from, 'mistral-ai'); assert.equal(p.at(-1).to, 'moonshot-ai-kimi')
  p.forEach((s, i) => { assert.ok(s.links.length); if (i) assert.equal(s.from, p[i - 1].to) })
  assert.equal(findPath(atlas, 'openai', 'openai'), null)
})
test('search, filters and highlighting', () => {
  assert.equal(search(atlas, 'kimi')[0].id, 'moonshot-ai-kimi')
  assert.ok(visibleLinks(atlas, { lens: 'money' }).every((l) => l.type === 'investment'))
  assert.equal(neighbours(atlas, 'openai').length, atlas.byId.get('openai').degree)
  assert.deepEqual(markNames('Nvidia backs xAI.', [atlas.byId.get('nvidia'), atlas.byId.get('xai-spacexsi')]).filter((p) => p.name).map((p) => p.text), ['Nvidia', 'xAI'])
})
test('each link goes on one side of a company page', () => {
  const l = data.links.find((l) => l.type === 'investment' && l.from === 'amazon' && l.to === 'anthropic')
  assert.deepEqual([sideOf(l, 'anthropic'), sideOf(l, 'amazon')], ['investors', 'out'])
  assert.equal(sideOf(data.links.find((l) => l.type === 'partnership'), 'x'), 'beside')
})
test('every category has a colour', () => { for (const c of data.companies) assert.ok(GROUPS[c.group], c.group) })

const has = (type, from, to) => data.links.some((l) => l.type === type && l.from === from && l.to === to)
test('every link has a place on the company page and under one map filter', () => {
  for (const l of data.links) {
    for (const id of [l.from, l.to]) assert.ok(TIES.some((t) => t.id === tieOf(l, id)), l.type)
    assert.equal(LENSES.filter((x) => x.types?.includes(l.type)).length, 1, l.type)
  }
})

test('the biggest backers are counted once per company, and every one has its proof', () => {
  const atlas = buildAtlas(read('atlas.json')), best = topBackers(atlas, 8)
  assert.equal(best.length, 8)
  best.forEach((b, i) => {
    assert.equal(new Set(b.to).size, b.n)
    if (i) assert.ok(best[i - 1].n >= b.n)
    for (const c of b.to) assert.ok(atlas.links.some((l) => l.type === 'investment' && l.from === b.c.id && l.to === c.id && l.evidence.length))
  })
})

test('every category has a label, a name and an address of its own', () => {
  const groups = [...new Set(data.companies.map((c) => c.group))].sort()
  assert.deepEqual(Object.keys(KINDS).sort(), groups); assert.deepEqual(CATEGORIES.map((c) => c.group).sort(), groups)
  for (const g of groups) assert.ok(KINDS[g].label, g)
  assert.equal(new Set(groups.map(whoId)).size, groups.length)
})

test('a funding sentence credits the lead, every named investor, and the right fund', () => {
  for (const id of ['sequoia-capital', 'andreessen-horowitz', 'thrive-capital', 'institutional-venture-partners']) assert.ok(has('investment', id, 'github'), id)
  // CapitalG (once Google Capital) and GV are Alphabet's funds, not Google itself.
  assert.ok(has('investment', 'capitalg', 'duolingo') && has('investment', 'capitalg', 'databricks') && has('investment', 'gv', 'synthesia'))
  for (const id of ['duolingo', 'databricks', 'synthesia']) assert.ok(!has('investment', 'google', id), id)
  assert.ok(has('investment', 'google', 'waymo') && has('investment', 'google', 'hugging-face'))
})
test('no investor named in a funding quote is missing from the data', () => {
  const investors = data.companies.filter((c) => c.group === 'Investors' && c.name.length > 3)
  for (const e of evidence) if (e.type === 'investment' && e.quote) for (const c of investors) {
    if (!e.quote.includes(c.name) || [e.from, e.to].includes(c.id) || corrections.notInvestors[`${c.id}|${e.to}`]) continue
    assert.ok(has('investment', c.id, e.to) || has('unconfirmed', c.id, e.to), `${c.name} > ${e.to}: ${e.quote}`)
  }
})
