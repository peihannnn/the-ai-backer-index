// A profile's rounds and addresses, checked for every company.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { buildAtlas, tieOf } from '../src/lib/atlas.js'
import { readEvidence } from '../src/lib/evidence.ts'
import { openingRecord, parseHash, readLink } from '../src/lib/explore.js'
import { companyHash, doubtsIn, historyOf, inRound, linkAt, roundAt, sectionsOf } from '../src/lib/profile.ts'

const load = (f: string) => readFileSync(new URL(`../public/data/${f}.json`, import.meta.url), 'utf8')
const atlas = buildAtlas(JSON.parse(load('atlas'))), evidence = readEvidence(atlas, load('evidence'))
const past = (id: string) => historyOf(atlas, evidence, id).rounds, investors = (id: string) => sectionsOf(atlas, evidence, id).find((s) => s.id === 'funded')?.list ?? []

test('every round comes from records, says no more than they do, and is listed once', () => {
  let seen = 0
  for (const c of atlas.companies) {
    const rounds = past(c.id), mine = new Set(investors(c.id).map((n) => n.id)), used = new Set<string>()
    assert.deepEqual(rounds.map((r) => r.order), rounds.map((r) => r.order).toSorted((a, b) => b - a), c.id)
    assert.equal(new Set(rounds.map((r) => r.key)).size, rounds.length, c.id)
    for (const r of rounds) {
      seen++
      assert.ok(r.total || r.valuation, `${c.id} ${r.key}`)
      assert.equal(!!r.source, !r.who, 'figures of the company carry their own source')
      if (r.who) assert.equal(new Set(r.who.map((w) => w.id)).size, r.who.length, 'an investor stands in a round once')
      for (const key of r.records) { assert.ok(!used.has(key), `${c.id} ${key} in two rounds`); used.add(key) }
      for (const w of r.who ?? []) {
        assert.ok(mine.has(w.id) && w.link.type === 'investment', `${c.id} ${w.id}`)
        const record = readLink(atlas, evidence, w.link).find((x: { key: string }) => x.key === w.record)!
        assert.ok(record?.total, 'the record behind a name is one of this round')
        // Size, valuation and one investor's part are never taken for one another.
        assert.equal(!!w.part, !!record.contribution)
        if (record.stage === r.status || !record.stage) assert.equal(record.total.value, r.total!.value, `${c.id} ${w.id}`)
      }
      for (const d of r.doubts) assert.ok(d.link.type === 'unconfirmed' && !(r.who ?? []).some((w) => w.link === d.link))
    }
  }
  assert.ok(seen > 90)
})
test('no round, one round and several rounds', () => {
  assert.deepEqual(past('duolingo').map((r) => [r.brief, r.name, r.total?.value, r.valuation]), [['Dec 2019', 'Series F', '$30M', null], ['Jun 2015', 'Series D', '$45M', null], ['Sep 2012', 'Series B', '$15M', null]])
  assert.deepEqual(past('safe-superintelligence').map((r) => [r.total?.value, r.who?.length]), [['$1B', 4]])
  assert.ok(atlas.companies.some((c: { id: string; group: string }) => c.group !== 'Investors' && !past(c.id).length && !investors(c.id).length))
})
test('OpenAI’s closing speaks for the round, the announcement is told beside it, and nothing is added up', () => {
  const rounds = past('openai'), r = roundAt(rounds, 'openai/funding-round-closed-march-2026')!
  assert.deepEqual([r.total, r.valuation, r.status, r.before!.total!.value, r.who!.length], [{ value: '$122B', terms: 'committed capital' }, { value: '$852B', terms: 'post-money' }, 'Closed', '$110B', 28])
  assert.match(r.who!.find((w) => w.id === 'nvidia')!.part!, /^\$30B \(committed\)$/)
  // An address that names any record of the round finds it.
  for (const key of r.records) assert.equal(roundAt(rounds, key), r)
  assert.equal(roundAt(rounds, 'nothing'), null)
})
type Figure = { date: string; raised?: number; roundId?: string }
const figuresOf = (id: string): Figure[] => [...(atlas.series[id]?.valuation ?? []), ...(atlas.rounds[id] ? [atlas.rounds[id]] : [])]
const mentionsOf = (id: string) => (atlas.linksOf.get(id) ?? []).filter((l: { to: string; type: string }) => l.to === id && l.type === 'investment').flatMap((l: { from: string }) => readLink(atlas, evidence, l).map((r: object) => ({ ...r, id: l.from })))
test('Anthropic’s private placement and its IPO, a day apart, are two events', () => {
  const november = past('anthropic').filter((r) => r.brief === 'Nov 2026')
  assert.deepEqual(november.map((r) => [r.when, r.status, r.total!.value, r.valuation?.value, r.who?.length, r.near.length]), [['November 19, 2026', 'IPO', '$91.6B', '$1.5T', undefined, 0], ['November 18, 2026', null, '$26B', undefined, 6, 0]])
  assert.equal(november[0]!.source, 'https://www.anthropic.com/news/ipo-close')
  // The Series E is in a record and in the figures. It is one event.
  assert.deepEqual(past('anthropic').filter((r) => r.total?.value === '$3.5B').map((r) => [r.key, r.who?.length]), [['anthropic/series-e', 1]])
})
test('OpenAI’s announcement of February and closing of March are one round, and none of its figures is listed again', () => {
  const rounds = past('openai'), spring = rounds.filter((r) => /^(Feb|Mar) 2026$/.test(r.brief!))
  assert.deepEqual(spring.map((r) => [r.key, r.total!.value, r.before!.total!.value]), [['openai/funding-round-closed-march-2026', '$122B', '$110B']])
  // $12B is the part of the $122B that was added in March; $840B is February's valuation with the new money in it.
  for (const r of rounds) assert.ok(r.total?.value !== '$12B' && r.valuation?.value !== '$840B', r.key)
  assert.equal(rounds.filter((r) => r.total?.value === '$6.6B').length, 1)
})
test('a figure is left out only when its round id names a round in the ledger, and every matching month was looked at', () => {
  for (const c of atlas.companies) {
    const rounds = past(c.id), sized = rounds.filter((r) => r.who), months = new Set(sized.flatMap((r) => [r.order, r.before?.order ?? 0]).map((o) => Math.floor(o / 100)))
    for (const f of figuresOf(c.id)) {
      const shown = rounds.some((r) => r.records.includes(`figure-${f.date}`) || r.key === `figure-${f.date}`), told = !!f.roundId && sized.some((r) => r.key === f.roundId)
      assert.equal(shown, !told, `${c.id} ${f.date}`)
      // New data that puts a figure in the month of a round fails here, until someone has read both sources: pipeline/manual/figure_rounds.csv.
      if (months.has(+f.date.slice(0, 4) * 100 + +f.date.slice(5, 7))) assert.ok(f.roundId, `${c.id} ${f.date}: the same event, or another?`)
    }
  }
})
test('OpenAI’s $40B round is one row, and its reported stages are parts of it', () => {
  const rounds = past('openai'), [r, ...others] = rounds.filter((r) => r.valuation?.value === '$300B')
  assert.equal(others.length, 0)
  assert.deepEqual([r!.when, r!.total, r!.valuation, r!.source, r!.near.length], ['March 31, 2025', { value: '$40B', terms: 'announced' }, { value: '$300B', terms: 'post-money' }, 'https://openai.com/index/march-funding-updates/', 4])
  assert.deepEqual(r!.parts, [{ sum: '$10B', when: 'March 2025' }, { sum: '$8.3B', when: 'August 2025' }])
  // Addresses that name either stage find the round.
  for (const key of ['figure-2025-03-31', 'figure-2025-08-01']) assert.equal(roundAt(rounds, key), r)
})
test('a known valuation is shown with the source it comes from, also when the records of the round leave it out', () => {
  const at = (id: string, brief: string) => past(id).find((r) => r.brief === brief)!
  // In the words of the record itself.
  for (const [id, brief, value] of [['harvey', 'Dec 2025', 'roughly $8B'], ['livekit', 'Jan 2026', '$1B'], ['parallel-web-systems', 'Apr 2026', '$2B']] as const) assert.deepEqual([at(id, brief).valuation?.value, at(id, brief).valuedBy], [value, null], id)
  // From another source about the same round.
  for (const [id, brief, size, value] of [['mistral-ai', 'Jun 2023', '€105M', '$260M'], ['deepseek', 'Oct 2026', 'roughly ¥100B', '$90B']] as const) { const r = at(id, brief); assert.deepEqual([r.total!.value, r.valuation!.value], [size, value]); assert.match(r.valuedBy!, /^https:/) }
  for (const c of atlas.companies) for (const r of past(c.id)) if (r.valuedBy) assert.ok(r.who && r.valuation, r.key)
})
test('rounds carry the names they are known by', () => {
  assert.deepEqual(past('anthropic').filter((r) => r.name).map((r) => r.name), ['Series H', 'Series G', 'Series F', 'Series E', 'Series D', 'Series C', 'Series B', 'Series A'])
  assert.deepEqual(past('mistral-ai').map((r) => [r.brief, r.name]).slice(0, 2), [['Sep 2026', 'Series D'], ['Sep 2025', 'Series C']])
})
test('records counted as "more" are not named in the rows above', () => {
  const more = (id: string) => historyOf(atlas, evidence, id).untold
  assert.deepEqual([more('anthropic'), more('mistral-ai')], [7, 0])
  for (const c of atlas.companies) {
    const rounds = past(c.id), named = new Set(rounds.flatMap((r) => r.near.map((n) => n.record))), silent = mentionsOf(c.id).filter((m: { total: unknown; key: string }) => !m.total && !named.has(m.key))
    assert.equal(more(c.id), silent.length, c.id)
  }
})
test('a round id is shared by a record and a figure, so a misspelt one can’t list a round twice', () => {
  for (const c of atlas.companies) for (const f of figuresOf(c.id)) if (f.roundId && f.roundId !== 'anthropic/ipo') assert.ok(evidence.some((e) => e.to === c.id && e.roundId === f.roundId), f.roundId)
})
test('an investor is named beside a figure only when their own record is about that round', () => {
  let named = 0
  for (const c of atlas.companies) for (const r of past(c.id).filter((r) => r.near.length)) {
    const f = figuresOf(c.id).find((f) => r.key === `figure-${f.date}`)!
    for (const n of r.near) { named++; assert.equal(mentionsOf(c.id).find((m: { id: string; key: string }) => m.id === n.id && m.key === n.record).e.roundId, f.roundId, `${c.id} ${r.key} ${n.id}`) }
  }
  assert.ok(named > 100)
  const names = (id: string, brief: string) => past(id).find((r) => r.brief === brief)!.near.map((n) => n.id).toSorted()
  // A stake reported later in October is not part of the tender, nor is Alibaba's stake part of the March round.
  assert.deepEqual([names('openai', 'Oct 2025'), names('moonshot-ai-kimi', 'Mar 2026')], [[], []])
  // Reported in January, about the round of December 31.
  assert.deepEqual(names('moonshot-ai-kimi', 'Dec 2025'), ['alibaba', 'idg-capital', 'tencent'])
})
test('records of one month and one size are two rounds, unless the words, the report or a round id say they are one', () => {
  const make = (from: string, day: number, url: string, more = {}) => ({ type: 'investment', from, to: 'duolingo', year: 2030, reported: false, quote: `On May ${day}, 2030, ${atlas.byId.get(from)!.name} led a $5 million round for Duolingo.`, page: 'x', pageUrl: 'https://x.org', cited: [{ url, title: '', publisher: '', date: '' }], ...more })
  const count = (...records: object[]) => {
    const links = records.map((e, i) => ({ type: 'investment', from: (e as { from: string }).from, to: 'duolingo', evidence: [i] }))
    return historyOf({ ...atlas, linksOf: new Map([['duolingo', links]]) } as never, records as never, 'duolingo').rounds.length
  }
  assert.equal(count(make('accel', 4, 'https://x.org/1'), make('nvidia', 20, 'https://x.org/2')), 2)
  assert.equal(count(make('accel', 4, 'https://x.org/1'), make('nvidia', 20, 'https://x.org/1')), 1)
  assert.equal(count(make('accel', 4, 'https://x.org/1', { roundId: 'duolingo/a' }), make('nvidia', 20, 'https://x.org/2', { roundId: 'duolingo/a' })), 1)
  assert.equal(count(make('accel', 4, 'https://x.org/1', { roundId: 'duolingo/a' }), make('nvidia', 20, 'https://x.org/1', { roundId: 'duolingo/b' })), 2)
})
test('WeRide: Sinovation is confirmed in 2021 and not in 2017, and the 2017 sentence says so beside it', () => {
  const [b, a] = past('weride')
  assert.deepEqual([b!.who!.map((w) => w.id), b!.doubts], [['sinovation-ventures'], []])
  assert.deepEqual([a!.who!.map((w) => w.id).toSorted(), a!.doubts.map((d) => d.id)], [['nvidia', 'qiming-venture-partners'], ['sinovation-ventures']])
  for (const w of a!.who!) assert.deepEqual(doubtsIn(atlas, evidence, readLink(atlas, evidence, w.link)[0]!.e), ['Sinovation Ventures'])
  assert.deepEqual(doubtsIn(atlas, evidence, readLink(atlas, evidence, b!.who![0]!.link)[0]!.e), [])
})
test('a highlighted round puts its investors first, and loses nobody', () => {
  const list = investors('openai'), r = past('openai').find((r) => r.brief === 'Oct 2024')!, rows = inRound(list, r)
  assert.deepEqual(rows.slice(0, 4).map((n) => !!n.hit), [true, true, true, false])
  assert.deepEqual(rows.map((n) => n.id).toSorted(), list.map((n) => n.id).toSorted())
  assert.deepEqual(inRound(list, null).map((n) => n.id), list.map((n) => n.id))
})
test('for every record there is, its address opens that relationship and that record', () => {
  for (const c of atlas.companies) for (const s of sectionsOf(atlas, evidence, c.id)) for (const n of s.list) for (const link of n.links) for (const r of readLink(atlas, evidence, link)) {
    const { parts, query } = parseHash(companyHash({ id: c.id, pair: n.id, group: tieOf(link, c.id), type: link.type, from: link.from, record: r.key, under: 'a/b', round: 'c&d' })) as { parts: string[]; query: Record<string, string> }
    assert.deepEqual([parts, query.record, query.under, query.round], [['company', c.id, n.id, tieOf(link, c.id)], r.key, 'a/b', 'c&d'])
    assert.equal(linkAt(n, c.id, parts[3], query, evidence), link)
    // Even if the rest of the address is about another tie, the record decides.
    assert.equal(linkAt(n, c.id, 'other', { record: r.key }, evidence), link)
  }
})
test('an old address, without a query, opens the tie of its group and that tie’s opening record', () => {
  const n = investors('openai').find((n) => n.id === 'nvidia')!
  assert.equal(linkAt(n, 'openai', 'funded', {}, evidence).type, 'investment'); assert.equal(linkAt(n, 'openai', 'business', {}, evidence).type, 'partnership')
  assert.equal(linkAt(n, 'openai', null, {}, null).type, 'investment')
  assert.equal(openingRecord(atlas, evidence, n.link)!.stage, 'Closed')
  assert.equal(companyHash({ id: 'openai' }), '#/company/openai'); assert.equal(companyHash({ id: 'openai', pair: 'nvidia', group: 'funded' }), '#/company/openai/nvidia/funded')
})
