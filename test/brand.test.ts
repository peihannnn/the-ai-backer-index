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
