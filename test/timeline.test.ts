import assert from 'node:assert/strict'
import test from 'node:test'
import { markOf, span } from '../src/lib/timeline.ts'

test('a month is a point, a bare year is the whole year, and no date has no place', () => {
  const march = markOf('Mar 2026')!
  assert.ok(march.exact && march.from > 2026.2 && march.from < 2026.25)
  assert.deepEqual(markOf('2019'), { from: 2019, to: 2020, exact: false, label: '2019' })
  assert.equal(markOf('Mar 2026 (2)')!.from, march.from)
  assert.equal(markOf('No date'), null)
})
test('the axis holds every mark and is never shorter than three years', () => {
  assert.deepEqual(span([markOf('Dec 2026')!]), { from: 2024, to: 2027 })
  assert.deepEqual(span([markOf('2015')!, markOf('Jan 2026')!]), { from: 2015, to: 2027 })
})
