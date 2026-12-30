// The evidence is all right or it is not used: no figure may ever appear under the wrong name.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { checkEvidence, fingerprint, readEvidence } from '../src/lib/evidence.ts'
import type { EvidenceRecord, Link } from '../src/lib/types.ts'

const raw = (f: string) => fs.readFileSync(new URL(`../public/data/${f}`, import.meta.url), 'utf8')
const atlas = JSON.parse(raw('atlas.json')) as { links: Link[]; evidenceVersion: string }, sent = raw('evidence.json')
const copy = () => JSON.parse(sent) as EvidenceRecord[]
const swapped = (a: number, b: number) => { const list = copy(); [list[a], list[b]] = [list[b]!, list[a]!]; return list }
const refuses = (list: unknown, why: RegExp) => {
  assert.throws(() => checkEvidence(atlas.links, list), why)
  assert.throws(() => readEvidence(atlas, JSON.stringify(list)))
}

// Two records of one round, side by side: the ones it would be worst to mix up.
const AMAZON = copy().findIndex((e) => e.from === 'amazon' && e.to === 'openai' && /^Anchor investor/.test(e.note ?? '')), NVIDIA = AMAZON + 1
test('the two files in public/data belong together', () => {
  assert.equal(fingerprint(sent), atlas.evidenceVersion)
  assert.equal(readEvidence(atlas, sent).length, 1015)
})
test('an empty list is refused', () => refuses([], /missing/))
test('anything that is not a list is refused', () => { for (const x of [null, {}, 'evidence', 3, { records: copy() }]) refuses(x, /not a list/) })
test('a malformed record is refused, whichever part of it is broken', () => {
  const break_ = (change: (e: Record<string, unknown>) => void, at = AMAZON) => { const list = copy(); change(list[at] as unknown as Record<string, unknown>); return list }
  const quoted = copy().findIndex((e) => e.quote), paid = copy().findIndex((e) => e.latest)
  for (const list of [
    [null, ...copy().slice(1)], [[], ...copy().slice(1)], [{}, ...copy().slice(1)],
    break_((e) => delete e.from), break_((e) => (e.to = 7)), break_((e) => (e.type = 'gift')), break_((e) => (e.type = 'constructor')),
    break_((e) => delete e.cited), break_((e) => (e.cited = [{}])), break_((e) => (e.cited = [{ url: 'javascript:alert(1)', title: '', publisher: '', date: '' }])),
    break_((e) => (e.reported = 'no')), break_((e) => (e.year = '2026')), break_((e) => (e.support = {})), break_((e) => (e.contribution = '$50B')),
    break_((e) => delete e.quote, quoted), break_((e) => (e.note = 'both'), quoted), break_((e) => delete e.pageUrl, quoted), break_((e) => (e.latest = { status: 'completed' }), paid),
  ]) refuses(list, /is not complete/)
})
test('missing and extra records are refused', () => {
  refuses(copy().slice(0, -1), /record 1014 is missing/)
  refuses(copy().toSpliced(AMAZON, 1), /is about|missing/)
  refuses([...copy(), copy()[0]], /belong to no link/)
})
test('records that changed places are refused: Amazon must never show Nvidia’s $30B', () => {
  const list = swapped(AMAZON, NVIDIA)
  assert.deepEqual([list[AMAZON]!.from, list[NVIDIA]!.from].sort(), ['amazon', 'nvidia'])
  refuses(list, /is about nvidia > openai .*not amazon > openai|is about amazon > openai .*not nvidia > openai/)
  refuses(copy().reverse(), /is about/)
})
test('each of type, from and to has to match on its own', () => {
  for (const [key, value] of [['type', 'legal'], ['from', 'nvidia'], ['to', 'anthropic']] as const) { const list = copy(); Object.assign(list[AMAZON]!, { [key]: value }); refuses(list, /is about/) }
})
test('changes that fit every link are still refused, because the file is another one', () => {
  const [a, b] = atlas.links.find((l) => l.from === 'amazon' && l.to === 'openai' && l.type === 'investment')!.evidence as [number, number]
  const amount = copy(); amount[AMAZON]!.year = 2025
  for (const list of [swapped(a, b), amount]) {
    assert.doesNotThrow(() => checkEvidence(atlas.links, list))
    assert.throws(() => readEvidence(atlas, JSON.stringify(list)), /different builds/)
  }
  assert.throws(() => readEvidence({ links: atlas.links }, sent), /different builds/, 'companies from before there was a version')
})
test('a file that was cut short is refused', () => assert.throws(() => readEvidence(atlas, sent.slice(0, 9000))))
