// The sizes a page tells the browser have to be the sizes the files really have.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import DRAWINGS from '../src/lib/drawings.json' with { type: 'json' }
import { KINDS, picture } from '../src/lib/creatures.js'

const sea = new URL('../public/sea/', import.meta.url)
// Width and height from the file's own header, in each of the three kinds of WebP.
function sizeOf(file) {
  const b = fs.readFileSync(new URL(file, sea)), kind = b.toString('latin1', 12, 16)
  assert.equal(b.toString('latin1', 8, 12), 'WEBP', file)
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1] }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
}
const species = Object.values(KINDS).flatMap((k) => k.species)

test('every width a page declares is the real width of that file, and none is listed twice', () => {
  assert.deepEqual(Object.keys(DRAWINGS).sort(), [...species].sort())
  for (const name of species) {
    const listed = picture(name).srcset.split(', ').map((s) => s.match(/^\.\/sea\/(\S+) (\d+)w$/).slice(1)), widths = listed.map(([, w]) => +w)
    for (const [file, w] of listed) assert.equal(+w, sizeOf(file)[0], file)
    assert.deepEqual(widths, [...new Set(widths)].sort((a, b) => a - b), name)
    assert.equal(picture(name).src, `./sea/${name}.webp`)
  }
})
test('the list has every file, with its real height, and the drawing keeps its shape', () => {
  const small = fs.readdirSync(new URL('small/', sea)).map((f) => `small/${f}`), full = fs.readdirSync(sea).filter((f) => f.endsWith('.webp'))
  assert.deepEqual(Object.values(DRAWINGS).flat().map((d) => d.file).sort(), [...small, ...full].sort())
  for (const files of Object.values(DRAWINGS)) { const whole = files.at(-1); for (const d of files) { assert.deepEqual([d.width, d.height], sizeOf(d.file), d.file); assert.ok(Math.abs(d.height - (d.width * whole.height) / whole.width) <= 1.5, d.file) } }
})
test('sizes says how wide the drawing itself is, not the box around it', () => {
  assert.equal(picture('jellyfish').sizes(140, 112), '71px') // tall: held by the height
  assert.equal(picture('narwhal').sizes(140, 112), '140px') // wide: held by the width
})
