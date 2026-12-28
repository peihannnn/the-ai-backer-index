import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { SITE, titled } from '../src/lib/brand.ts'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const html = read('index.html')

test('the page that loads before any code already has the name, description and icon', () => {
  assert.match(html, new RegExp(`<title>${SITE}: `))
  for (const name of ['name="description"', 'property="og:title"', 'property="og:description"', 'property="og:site_name"']) assert.match(html, new RegExp(`<meta ${name} content="[^"]{10,}"`), name)
  assert.match(html, new RegExp(`og:site_name" content="${SITE}"`))
  assert.match(html, /rel="icon" type="image\/svg\+xml" href="\.\/favicon\.svg"/)
  assert.equal(titled('About'), `About | ${SITE}`)
})

test('the old name is gone from everything a visitor can read', () => {
  const pages = readdirSync(new URL('../src', import.meta.url), { recursive: true, encoding: 'utf8' }).filter((f) => /\.(svelte|js|ts|css)$/.test(f))
  assert.ok(pages.length > 20)
  for (const f of ['index.html', ...pages.map((p) => `src/${p}`)]) assert.doesNotMatch(read(f), /AI Atlas/, f)
})

test('the logo and the browser icon are the same drawing', () => {
  const arch = (svg: string) => svg.match(/ d="([^"]+)"/)![1]
  assert.equal(arch(read('public/favicon.svg')), arch(read('src/Logo.svelte')))
})

test('the iPhone home screen gets a square, solid picture, and the page points to it', () => {
  const png = readFileSync(new URL('../public/apple-touch-icon.png', import.meta.url))
  assert.equal(png.toString('latin1', 1, 4), 'PNG')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [180, 180])
  assert.equal(png[25], 2, 'no see-through parts: an iPhone would paint them black')
  assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /<link rel="apple-touch-icon" href="\.\/apple-touch-icon\.png"/)
})
test('the picture for shared links is there, at the size the page says', () => {
  const png = readFileSync(new URL('../public/preview.png', import.meta.url))
  assert.match(html, /property="og:image" content="https:\/\/[^"]+\/preview\.png"/)
  for (const [name, at] of [['width', 16], ['height', 20]] as const) assert.ok(html.includes(`og:image:${name}" content="${png.readUInt32BE(at)}"`), name)
})
test('the numbers in the README are those of the data', () => {
  const { stats: s } = JSON.parse(read('public/data/atlas.json')), readme = read('README.md'), n = (x: number) => x.toLocaleString('en-US')
  const day = new Date(s.collected).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  for (const said of [`As of ${day} it holds ${n(s.companies)} companies and investors, ${n(s.pairs)} connected pairs and ${n(s.evidence)} records`, `${n(s.reviewed)} matches in ${n(s.sentences)} sentences`, `${s.rejected} were rejected and ${s.relabelled} corrected. Another ${s.named} are investors those quotes name but the program had missed, and ${s.manual} come from`]) assert.ok(readme.includes(said), said)
})
