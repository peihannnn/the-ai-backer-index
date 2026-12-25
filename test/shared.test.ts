// What a page makes of the record a shared link names.
import assert from 'node:assert/strict'
import test from 'node:test'
import { checkRecord, goneNotice } from '../src/lib/shared.ts'

const records = [{ key: 'a' }, { key: 'b' }]
test('a link that names no record is not a link to a missing one', () => {
  for (const nothing of [undefined, null, '']) assert.equal(checkRecord(records, nothing), 'not asked')
})
test('a named record is found, or gone, also when there are no records at all', () => {
  assert.equal(checkRecord(records, 'b'), 'found')
  assert.equal(checkRecord(records, 'c'), 'gone')
  assert.equal(checkRecord([], 'a'), 'gone')
})
test('the notice names the side, and only speaks of another record when one is shown', () => {
  assert.equal(goneNotice(null, true), 'The record in this link is no longer in our data. This is another one we have for the same relationship.')
  assert.equal(goneNotice('OpenAI', false), 'The OpenAI record in this link is no longer in our data.')
})
