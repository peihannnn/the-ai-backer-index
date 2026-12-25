// What a visitor sees while the data is on its way, when it does not come, and when they ask for it again.
import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { expect, test } from './base.ts'

const phone = (page: Page) => (page.viewportSize()?.width ?? 0) < 600
const heading = (page: Page) => page.locator('main h1')
const again = (page: Page) => page.getByRole('main').getByRole('button', { name: 'Try again' })
const MISSING = 'The sources didn’t load.', EVIDENCE = '**/evidence.json', COMPANIES = '**/atlas.json'
// Breaks a file until told otherwise.
async function broken(page: Page, file: string, how: 'offline' | 'error' | 'cut short' = 'offline') {
  const state = { down: true, asked: 0 }
  await page.route(file, async (r) => {
    state.asked++
    if (!state.down) return r.continue()
    return how === 'offline' ? r.abort() : how === 'error' ? r.fulfill({ status: 503, body: 'busy' }) : r.fulfill({ contentType: 'application/json', body: '{"companies": [' })
  })
  return state
}

test('Explore and Company open before the evidence, and fill in when it comes', async ({ page }) => {
  let send = () => {}
  await page.route(EVIDENCE, async (r) => { await new Promise<void>((go) => (send = go)); await r.continue() })
  await page.goto('./#/sea/openai?filter=funded')
  await expect(heading(page)).toContainText(phone(page) ? 'OpenAI’s investors' : 'Who invested in OpenAI?')
  await page.locator('.field [data-id="nvidia"]').click()
  await expect(page.locator('#claim')).toHaveText('Nvidia invested in OpenAI')
  await expect(page.getByRole('main').getByText('Opening the sources…')).toBeVisible()
  await expect(page.getByRole('main')).not.toContainText(MISSING)
  send()
  await expect(page.locator('dl > div').first()).toHaveText(/\$30B\s*committed$/)

  await page.reload()
  await page.goto('./#/company/openai/nvidia/funded')
  await expect(page.getByRole('heading', { level: 1, name: 'OpenAI' })).toBeVisible()
  await expect(page.getByRole('main').getByText('Opening the sources…')).toBeVisible()
  send()
  await expect(page.locator('.tie-proof').first()).toContainText('Contribution: $30B (committed).')
})

test('Explore works without the evidence, and gets it in place on a second try', async ({ page }) => {
  const evidence = await broken(page, EVIDENCE)
  await page.goto('./#/sea/openai?filter=funded')
  await expect(page.locator('.field [data-id]').first()).toBeVisible()
  await page.locator('.field [data-id="nvidia"]').click()
  await expect(page.getByText(MISSING)).toBeVisible()
  // The rest of the panel still works: other ties, the next company, the profile.
  await expect(page.getByRole('link', { name: 'View in profile' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Explore Nvidia' })).toBeVisible()
  const address = page.url()

  await again(page).focus(); await page.keyboard.press('Enter')
  await expect(page.getByText('The sources still didn’t load.')).toBeVisible()
  await expect(again(page)).toBeFocused()
  evidence.down = false
  await page.keyboard.press('Enter')
  await expect(page.locator('dl > div').first()).toHaveText(/\$30B\s*committed$/)
  await expect(page.locator('#claim')).toBeFocused()
  expect(page.url()).toBe(address)
  expect(evidence.asked).toBe(3)
})

test('the investor list keeps every name without the evidence, and claims no missing amount', async ({ page }) => {
  const evidence = await broken(page, EVIDENCE, 'error')
  await page.goto('./#/sea/openai?filter=funded&view=list')
  await expect(page.getByText(MISSING)).toBeVisible()
  const rows = page.locator('.table .tr:not(.th)')
  await expect(rows).toHaveCount(28)
  await expect(rows.first()).toContainText('Amount not loaded')
  // "Unavailable" is what we say about the sources, never about our own server.
  await expect(page.locator('.table')).not.toContainText(/unavailable|undisclosed/i)
  await page.getByLabel('Sort by').selectOption('date')
  await page.getByLabel('Find in this list').fill('nvidia')
  await expect(rows).toHaveCount(1)
  evidence.down = false
  await again(page).click()
  await expect(rows).toContainText('$30B (committed)')
  await expect(page.getByLabel('Find in this list')).toHaveValue('nvidia')
})

test('Company works without the evidence, and gets it in place on a second try', async ({ page }) => {
  const evidence = await broken(page, EVIDENCE, 'cut short')
  await page.goto('./#/company/openai/nvidia/funded')
  await expect(page.getByRole('heading', { level: 1, name: 'OpenAI' })).toBeVisible()
  await expect(page.locator('#tie-funded li').first()).toBeVisible()
  await expect(page.getByText(MISSING)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open Nvidia' })).toBeVisible()
  evidence.down = false
  await again(page).focus(); await page.keyboard.press('Enter')
  await expect(page.locator('.tie-proof').first()).toContainText('Contribution: $30B (committed).')
  await expect(page.locator('.tie-proof h3').first()).toBeFocused()
})

test('Compare gets the evidence in place too, with the same investor open', async ({ page }) => {
  const evidence = await broken(page, EVIDENCE)
  await page.goto('./#/compare/openai/anthropic?investor=amazon')
  await expect(page.getByText(MISSING)).toBeVisible()
  evidence.down = false
  await again(page).focus(); await page.keyboard.press('Enter')
  await expect(page.locator('.evidence-panel')).toContainText('$50B')
  await expect(page.locator('#evidence-title')).toBeFocused()
  await expect(page).toHaveURL(/investor=amazon/)
})

for (const how of ['offline', 'error', 'cut short'] as const)
  test(`without the list of companies (${how}) the page says so, and Try again opens the page that was asked for`, async ({ page }) => {
    const companies = await broken(page, COMPANIES, how)
    await page.goto('./#/company/openai')
    await expect(page.getByRole('alert')).toContainText('The data didn’t load')
    await expect(page.locator('header .brand')).toBeVisible()
    await again(page).click()
    await expect(page.getByRole('alert')).toContainText('The data still didn’t load')
    companies.down = false
    await again(page).click()
    await expect(page.getByRole('heading', { level: 1, name: 'OpenAI' })).toBeFocused()
    await expect(page.getByRole('alert')).toHaveCount(0)
    // The search in the header was waiting for the same list.
    await page.keyboard.press('ControlOrMeta+k')
    await expect(page.getByRole('combobox')).toBeFocused()
  })

test('when both files fail, one Try again brings back both', async ({ page }) => {
  const companies = await broken(page, COMPANIES), evidence = await broken(page, EVIDENCE)
  await page.goto('./#/sea/openai/nvidia?filter=funded')
  await expect(page.getByRole('alert')).toBeVisible()
  companies.down = evidence.down = false
  await again(page).click()
  await expect(page.locator('dl > div').first()).toHaveText(/\$30B\s*committed$/)
})

test('pictures are sharp, no larger than needed, and as wide as the page says they are', async ({ page }) => {
  await page.goto('./#/sea/openai?filter=funded')
  await expect.poll(() => page.evaluate(() => document.images.length > 3 && [...document.images].every((i) => i.complete && i.naturalWidth > 0))).toBe(true)
  const pictures = await page.evaluate(() => Promise.all([...document.images].map(async (i) => {
    // The real pixels of the file that was chosen. naturalWidth would only repeat what srcset claims.
    const real = (await createImageBitmap(await (await fetch(i.currentSrc)).blob())), box = i.getBoundingClientRect()
    const listed = i.srcset.split(', ').map((s) => s.split(' ')).map(([url, w]) => [new URL(url!, document.baseURI).href, parseInt(w!)] as const)
    return { file: i.currentSrc.split('/').pop(), width: real.width, declared: listed.find(([url]) => url === i.currentSrc)?.[1], widest: Math.max(...listed.map(([, w]) => w)), drawn: Math.min(box.width, (box.height * real.width) / real.height) * devicePixelRatio }
  })))
  for (const p of pictures) {
    expect(p.declared, p.file).toBe(p.width)
    expect(p.width >= p.drawn * 0.9 || p.width === p.widest, `${p.file} drawn ${p.drawn}`).toBe(true)
    expect(p.width, p.file).toBeLessThan(Math.max(p.drawn * 2.6, 170))
  }
  if (phone(page)) { await page.goto('./#/company/openai'); await expect(page.locator('.portrait')).toBeHidden() }
})

test('on the map the pictures go before the evidence, unless someone asks for it', async ({ page }) => {
  let asked = false, send = () => {}
  const held = new Promise<void>((go) => (send = go))
  page.on('request', (r) => { if (r.url().endsWith('evidence.json')) asked = true })
  await page.route('**/*.webp', async (r) => { await held; await r.continue() })
  await page.goto('./#/sea/openai?filter=funded', { waitUntil: 'commit' })
  await expect(page.locator('.field [data-id="nvidia"]')).toBeVisible()
  expect(asked).toBe(false)
  await page.locator('.field [data-id="nvidia"]').click()
  await expect(page.locator('dl > div').first()).toHaveText(/\$30B\s*committed$/)
  send()
})

// ---- Evidence that arrives whole but does not belong to these companies
type Loose = Record<string, unknown>
const file = (name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), 'utf8'))
const WRONG: [string, () => unknown][] = [
  ['an empty list', () => []],
  ['malformed objects', () => file('evidence.json').map(() => ({}))],
  ['missing records', () => file('evidence.json').slice(0, 600)],
  ['records 643 and 644 swapped', () => { const l = file('evidence.json'); [l[643], l[644]] = [l[644], l[643]]; return l }],
  ['another build', () => file('evidence.json').map((e: Loose) => (e.from === 'amazon' && e.contribution ? { ...e, note: 'Anchor investor: $30B' } : e))],
]
for (const [what, make] of WRONG)
  test(`${what}: no page shows any of it, and Try again puts it right`, async ({ page }) => {
    let wrong = true
    const body = JSON.stringify(make())
    await page.route(EVIDENCE, (r) => (wrong ? r.fulfill({ contentType: 'application/json', body }) : r.continue()))
    const main = page.getByRole('main'), clean = async (where = 'main') => { await expect(main.getByText(MISSING)).toBeVisible(); await expect(page.locator(where).first()).not.toContainText(/\$\d/) }
    await page.goto('./#/compare/openai/anthropic?investor=amazon')
    await clean()
    // This page also has a chart of valuations and revenue, which comes with the companies and has its own sources.
    await page.goto('./#/company/openai/amazon/funded')
    await clean('.tie-proof')
    await page.goto('./#/sea/openai?filter=funded&view=list')
    await clean()
    await page.goto('./#/sea/openai/nvidia?filter=funded')
    await clean()
    // Moving on still works, and the choice is kept through the second try.
    await page.getByRole('button', { name: 'Close this relationship' }).click()
    await page.getByRole('button', { name: 'List', exact: true }).click()
    await page.locator('.table [data-id="amazon"]').click()
    await expect(page.locator('#claim')).toHaveText('Amazon invested in OpenAI')
    await clean()
    wrong = false
    await again(page).click()
    await expect(page.locator('dl > div').first()).toHaveText(/\$50B\s*committed, partly conditional; since completed$/)
    await expect(page.locator('#claim')).toHaveText('Amazon invested in OpenAI')
    await expect(page).toHaveURL(/sea\/openai\/amazon/)
  })

test('an old list of companies with new evidence: Try again fetches both, and keeps your place', async ({ page }) => {
  // What a browser can hold for a while after the site is updated.
  const old = file('atlas.json'), ahead = old.links.find((l: Loose) => l.from === 'amazon' && l.to === 'openai' && l.type === 'investment'), nvidia = old.links.find((l: Loose) => l.from === 'nvidia' && l.to === 'openai' && l.type === 'investment')
  ;[ahead.evidence, nvidia.evidence] = [nvidia.evidence, ahead.evidence]
  old.evidenceVersion = 'older'
  let stale = true, asked = 0
  await page.route(COMPANIES, (r) => { asked++; return stale ? r.fulfill({ json: old }) : r.continue() })
  await page.goto('./#/compare/openai/anthropic?investor=amazon')
  await expect(page.getByText(MISSING)).toBeVisible()
  await expect(page.locator('.evidence-panel')).not.toContainText('$30B')
  stale = false
  await again(page).focus(); await page.keyboard.press('Enter')
  await expect(page.locator('.evidence-panel')).toContainText('$50B')
  await expect(page.locator('main [data-id="amazon"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#evidence-title')).toBeFocused()
  expect(asked).toBe(2)
})

for (const width of [320, 360]) test(`nothing is wider than a ${width}px screen, even with the longest names`, async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone’s width')
  await page.setViewportSize({ width, height: 640 })
  for (const to of ['', 'compare/openai/anthropic?investor=amazon', 'sea', 'sea/openai/amazon?filter=funded', 'sea/anthropic/google', 'sea/andreessen-horowitz/digitalocean', 'sea/safe-superintelligence/sequoia-capital', 'sea/jpmorganchase/anthropic', 'sea/openai?filter=funded&view=list', 'company/openai/amazon/funded', 'about']) {
    await page.goto(`./#/${to}`)
    await expect(heading(page)).toBeAttached()
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), to).toBe(0)
    if (/^sea\/.*\//.test(to)) await expect(page.getByRole('button', { name: 'Close this relationship' })).toBeInViewport({ ratio: 1 })
  }
})

test('each data file is asked for once, in every browser', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (r) => { if (/\.json/.test(r.url())) asked.push(new URL(r.url()).pathname.split('/').pop()!) })
  await page.goto('./#/company/openai/nvidia/funded')
  await expect(page.locator('.tie-proof blockquote, .tie-proof .note').first()).toBeVisible()
  expect(asked.sort()).toEqual(['atlas.json', 'evidence.json'])
})
