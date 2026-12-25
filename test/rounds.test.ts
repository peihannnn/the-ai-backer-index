// The round OpenAI announced in February 2026 and closed in March, for every investor it names, and the rules all pages share.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildAtlas } from '../src/lib/atlas.js'
import { openingRecord, partOf, readLink as readAny, recordKey } from '../src/lib/explore.js'
import { proofOf as companyProof } from '../src/lib/journey.js'
import { proofOf } from '../src/lib/proof.ts'
import { QUESTIONS } from '../src/lib/questions.ts'
import { summarize } from '../src/lib/summary.ts'
import type { Atlas, EvidenceRecord, FundingRounds, Link } from '../src/lib/types.ts'

const read = (name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'))
const atlas = buildAtlas(read('atlas')) as unknown as Atlas, evidence = read('evidence') as EvidenceRecord[]
interface Read { e: EvidenceRecord; key: string; date: string | null; brief: string | null; stage: string | null; standing: string | null; says: string[] }
const readLink = readAny as (a: Atlas, e: EvidenceRecord[], l: Link) => Read[]
const links = atlas.links.filter((l) => l.type === 'investment'), linkOf = (from: string, to: string) => links.find((l) => l.from === from && l.to === to)!
const proof = (l: Link, key?: string) => proofOf(atlas, evidence, l.from, l.to, l.evidence, key)!
const ROUND = 'openai/funding-round-closed-march-2026', ANNOUNCED = 'https://openai.com/index/scaling-ai-for-everyone/', CLOSED = 'https://openai.com/index/accelerating-the-next-phase-ai/'
// Everyone OpenAI's closing page names, written out so a lost record can't shrink the test.
const NAMED = ['altimeter-capital', 'amazon', 'andreessen-horowitz', 'appaloosa', 'ark-invest', 'blackrock', 'blackstone', 'coatue-management', 'd-e-shaw-co', 'd1-capital-partners', 'dragoneer-investment-group', 'fidelity-investments', 'goanna-capital', 'insight-partners', 'mgx', 'microsoft', 'nvidia', 'sands-capital', 'sequoia-capital', 'softbank', 'sound-ventures', 't-rowe-price', 'temasek', 'the-paragon-group', 'thrive-capital', 'tpg', 'uc-investments', 'winslow-capital']
const AMOUNTS: Record<string, [string, string]> = { amazon: ['$50B', 'committed, partly conditional'], nvidia: ['$30B', 'committed'], softbank: ['$30B', 'committed'] }
// From the site as it was before the accuracy fixes of December 2026.
const COUNTS = [[19, 63], [7, 71], [5, 21], [3, 8], [3, 7]]
const KEYS = 564
const SHARED = [
  ['nvidia', 'openai', '1vz5sgxknhk8q', 'Mar 2026'],
  ['nvidia', 'openai', '1ej6piwwimdhg', 'Feb 2026'],
  ['nvidia', 'openai', '3j09av8om2cze', 'Oct 2024'],
  ['amazon', 'openai', '1mgx871ptgjuy', 'Mar 2026'],
  ['amazon', 'openai', '1reniedidhtif', 'Feb 2026'],
  ['thrive-capital', 'openai', 'tgum5935hku6', 'Mar 2026'],
  ['thrive-capital', 'openai', 'syvfx898kkxr', 'Nov 2023'],
  ['amd', 'anthropic', '1pdzu48n2xkp2', 'Nov 2026'],
  ['amd', 'anthropic', '1970twsxq847a', 'Jul 2026'],
  ['gic', 'anthropic', '1asspd81zaamj', 'May 2026'],
  ['gic', 'anthropic', '3ciswegbwctj9', 'Feb 2026'],
  ['gic', 'anthropic', '3mu64u9s3y54z', 'Dec 2025'],
  ['google', 'anthropic', 'dshv6agcg145', 'Nov 2026'],
  ['google', 'anthropic', 'w3ywwm8l25ys', 'May 2026'],
  ['google', 'anthropic', '2golsiz0pvcrs', 'Oct 2023'],
  ['idg-capital', 'moonshot-ai-kimi', '2pf4855ykrznd', 'Jan 2026'],
  ['idg-capital', 'moonshot-ai-kimi', '3gh7op6ysimhd', 'Oct 2025'],
] as const

test('the round is stored once per stage, each with its own source and valuation basis', () => {
  const { announced, closed } = (atlas.fundingRounds as FundingRounds)[ROUND]!
  assert.deepEqual([announced!.date, announced!.amount, announced!.kind, announced!.valuation, announced!.basis, announced!.source.url], ['2026-02-27', '$110B', 'new investment', '$730B', 'pre-money', ANNOUNCED])
  assert.deepEqual([closed!.date, closed!.amount, closed!.kind, closed!.valuation, closed!.basis, closed!.source.url], ['2026-03-31', '$122B', 'committed capital', '$852B', 'post-money', CLOSED])
})
test('all 28 investors have the closing figures, from OpenAI’s closing page', () => {
  assert.equal(NAMED.length, 28)
  assert.deepEqual(evidence.filter((e) => e.roundId === ROUND && e.stage === 'closed').map((e) => e.from).sort(), [...NAMED].sort())
  for (const id of NAMED) {
    const p = proof(linkOf(id, 'openai'))
    assert.deepEqual([p.date, p.dateNote], ['March 31, 2026', 'Closed'], id)
    assert.deepEqual(p.round, { value: '$122B', terms: 'committed capital', by: 'openai.com', passage: 0, reported: false }, id)
    assert.deepEqual(p.valuation, { value: '$852B', terms: 'post-money', by: 'openai.com', passage: 0, reported: false }, id)
    assert.ok(p.passages[0]!.sources.some((s) => s.url === CLOSED), id)
    assert.match(p.passages[0]!.says[0]!, /\$122B in committed capital, valuing the company at \$852B post-money\..*a promise, not proof of payment/, id)
  }
})
test('the three February records keep the announcement figures, and their quotations keep their own sources', () => {
  assert.deepEqual(evidence.filter((e) => e.roundId === ROUND && e.stage === 'announced').map((e) => e.from).sort(), Object.keys(AMOUNTS))
  for (const id of Object.keys(AMOUNTS)) {
    const l = linkOf(id, 'openai'), r = readLink(atlas, evidence, l).find((r) => r.stage === 'Announced')!, p = proof(l, r.key)
    assert.deepEqual([p.round!.value, p.round!.terms, p.valuation!.value, p.valuation!.terms], ['$110B', 'announced', '$730B', 'pre-money'], id)
    const [first, second, ...added] = p.passages[0]!.sources
    assert.match(first!.name, /^Wikipedia/); assert.match(second!.url, /techcrunch/); assert.ok(!second!.extra)
    assert.ok(added.length && added.every((s) => s.extra) && added.some((s) => s.url === ANNOUNCED), id)
  }
})
test('one investor’s money is never the round’s, is called committed, and is missing for the other 25', () => {
  for (const id of NAMED) {
    const p = proof(linkOf(id, 'openai'))
    if (AMOUNTS[id]) assert.deepEqual([p.contribution!.value, p.contribution!.terms], AMOUNTS[id], id)
    else { assert.equal(p.contribution, null, id); assert.deepEqual(p.gap, { label: 'Amount unavailable', why: 'The source names the round, not this investor’s part.' }, id) }
  }
  assert.ok(proof(linkOf('amazon', 'openai')).passages.every((p) => p.says.some((s) => /\$15B first, then \$35B/.test(s)) && p.sources.some((s) => s.url.endsWith('/amazon-partnership/'))))
})
test('Amazon and SoftBank have since paid in full, which is said apart from the original terms', () => {
  const PAID: Record<string, [string, string, [string, string][], RegExp[]]> = {
    amazon: ['$50B', '2026-09-30', [['$15B', 'in Q1 2026'], ['$13.7B', 'in Q2 2026'], ['$21.3B', 'in Q3 2026']], [/sec\.gov\/.*amzn-20260930\.htm$/]],
    softbank: ['$30B', '2026-10-01', [['$10B', 'on April 1, 2026'], ['$10B', 'on July 1, 2026'], ['$10B', 'on October 1, 2026']], [/press\/20260401_0$/, /press\/20260701$/, /press\/20261001$/]],
  }
  const billions = (s: string) => +s.match(/[\d.]+/)![0]
  for (const [id, [amount, date, instalments, urls]] of Object.entries(PAID)) {
    const records = evidence.filter((e) => e.from === id && e.roundId === ROUND)
    assert.deepEqual(records.map((e) => e.stage).sort(), ['announced', 'closed'], id)
    for (const e of records) {
      const p = proof(linkOf(id, 'openai'), recordKey(e)), { says, sources } = p.passages[0]!
      assert.deepEqual(e.latest, { status: 'completed', amount, date, instalments: instalments.map(([amount, when]) => ({ amount, when })) }, id)
      assert.ok(Math.abs(instalments.reduce((s, [a]) => s + billions(a), 0) - billions(amount)) < 1e-9, id)
      // The terms of the day stay; what happened later is a field and a sentence of its own.
      assert.deepEqual([p.contribution!.terms, p.contribution!.since], [AMOUNTS[id]![1], 'since completed'], id)
      assert.match(says.at(-1)!, /^Latest known status, as of .*not new rounds\.$/); assert.ok(!says[0]!.includes('Latest'))
      for (const u of urls) assert.ok(sources.some((s) => s.extra && u.test(s.url)), `${id} ${u}`)
      assert.ok(e.cited.every((c) => !urls.some((u) => u.test(c.url))), 'a later source is never shown as one the record cites')
    }
  }
})
test('instalments are not records or rounds, so nothing is counted twice', () => {
  assert.equal(evidence.length, 866)
  assert.deepEqual([linkOf('amazon', 'openai').evidence.length, linkOf('softbank', 'openai').evidence.length], [2, 5])
  assert.deepEqual(Object.keys(atlas.fundingRounds), [ROUND]); assert.deepEqual(Object.keys(atlas.fundingRounds[ROUND]!).sort(), ['announced', 'closed'])
})
test('nobody else is called completed: Nvidia’s own filing names no such payment', () => {
  assert.deepEqual([...new Set(evidence.filter((e) => e.latest).map((e) => `${e.from} > ${e.to}`))].sort(), ['amazon > openai', 'softbank > openai'])
  const p = proof(linkOf('nvidia', 'openai'))
  assert.deepEqual([p.contribution!.terms, p.contribution!.since], ['committed', null]); assert.ok(!p.passages.some((x) => x.says.some((s) => /Latest|completed/.test(s))))
})
test('no figure is borrowed from a record of another stage', () => {
  for (const l of links) for (const { key } of proof(l).records) {
    const p = proof(l, key), stage = (k: string) => evidence.find((e) => recordKey(e) === k)!.stage
    for (const f of [p.round, p.valuation]) if (f) assert.equal(stage(p.passages[f.passage]!.key), stage(p.now), `${l.from} > ${l.to}`)
  }
})
test('Compare, Explore and Company open the same record and say the same about it', () => {
  for (const l of links) {
    const at = `${l.from} > ${l.to}`, r = openingRecord(atlas, evidence, l)!, p = proof(l), c = companyProof(evidence, l, r.e)
    assert.equal(p.now, r.key, at)
    assert.equal(c.quote?.replace(/…$/, '') ?? null, r.e.quote ?? null, at)
    assert.deepEqual([p.dateNote ?? null, p.contribution?.value ?? p.gap!.label], [r.status ?? (r.date && !r.dated ? 'date of the report' : null), r.contribution?.amount ?? r.gap!.label], at)
    assert.deepEqual([p.round?.value, p.valuation?.value], [r.total?.value, r.valuation?.value], at)
    assert.deepEqual(new Set(c.sources.map((s) => (s as { url: string }).url)), new Set(p.passages[0]!.sources.map((s) => s.url)), at)
  }
})
test('money that was only promised or proposed says so, and never opens before money that was invested', () => {
  const said = links.flatMap((l) => readLink(atlas, evidence, l).filter((r) => r.standing).map((r) => `${l.from} > ${l.to}: ${r.standing}, ${partOf(r)}`)).sort()
  assert.deepEqual(said, ['amazon > anthropic: Commitment, up to $4B (committed)', 'amd > anthropic: Commitment, up to $5B (committed)', 'coatue-management > anthropic: Term sheet, Amount unavailable', 'gic > anthropic: Term sheet, Amount unavailable', 'idg-capital > moonshot-ai-kimi: Proposed round, Amount unavailable'])
  for (const l of links) { const list = readLink(atlas, evidence, l); if (openingRecord(atlas, evidence, l)!.standing) assert.ok(list.every((r) => r.standing || r.e.reported)) }
  const google = readLink(atlas, evidence, linkOf('google', 'anthropic')).find((r) => r.date === 'October 2023')!
  assert.equal(partOf(google), '$500M'); assert.match(google.says[0]!, /\$1\.5B more/)
})
test('no investor is counted on a promise alone', () => { for (const l of links) assert.ok(l.evidence.some((i) => !evidence[i]!.standing), `${l.from} > ${l.to}`) })
test('the guided comparisons keep the counts they had before the records were reviewed', () => {
  assert.deepEqual(QUESTIONS.map((q) => { const s = summarize(atlas, q); return [s.shared.length, s.total] }), COUNTS)
})
test('links to a record that people have already shared still open it', () => {
  for (const [from, to, key, date] of SHARED) assert.equal(readLink(atlas, evidence, linkOf(from, to)).find((r) => r.key === key)?.brief, date, `${from} > ${to}`)
  assert.equal(new Set(links.flatMap((l) => l.evidence.map((i) => recordKey(evidence[i]!)))).size, KEYS)
})
