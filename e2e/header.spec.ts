// The header, the menu and the name of the site, which every page shares.
import { expect, test as base, type Page } from '@playwright/test'

const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.context().route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort())
    await use(page)
    expect(errors).toEqual([])
  },
})
const NAME = 'The AI Backer Index', FIND = 'Find a company or investor'
const PAGES = [['#/', null, /^The AI Backer Index: who is behind/], ['#/compare', 'Compare', /^Who invested in both OpenAI and Anthropic\? \| The AI Backer Index$/], ['#/sea', 'Explore', /\| The AI Backer Index$/], ['#/about', 'About', /^About \| The AI Backer Index$/], ['#/company/nvidia', null, /^Nvidia \| The AI Backer Index$/], ['#/sea/nobody-here', null, /^Not found \| The AI Backer Index$/]] as const
const isPhone = (info: { project: { name: string } }) => info.project.name === 'phone'
const header = (page: Page) => page.locator('#app > header')
const main = (page: Page) => page.getByRole('navigation', { name: 'Main' })
const menu = (page: Page) => page.getByRole('button', { name: 'Menu' })
const lens = (page: Page) => header(page).getByRole('button', { name: FIND })
const field = (page: Page) => page.getByRole('combobox', { name: FIND })
/** The search only works once the companies are here. */
const ready = async (page: Page, address = './') => { await page.goto(address); await expect(isNarrow(page) ? lens(page) : field(page)).toBeEnabled() }
const isNarrow = (page: Page) => page.viewportSize()!.width < 900

for (const [address, current, title] of PAGES)
  test(`${address} has the shared header, its own title and the right current page`, async ({ page }, info) => {
    await ready(page, `./${address}`)
    await expect(page).toHaveTitle(title)
    const brand = header(page).getByRole('link', { name: NAME })
    await expect(brand).toBeVisible()
    await expect(brand).toHaveAttribute('href', '#/')
    await expect(brand.locator('svg.logo')).toBeVisible()
    if (isPhone(info)) await menu(page).click()
    await expect(main(page).getByRole('link')).toHaveText(['Compare', 'Explore', 'About'])
    await expect(main(page).locator('[aria-current]')).toHaveText(current ? [current] : [])
  })

test('the header fits at every width, and never covers its own parts', async ({ page }) => {
  await ready(page, './#/about')
  for (const width of [320, 360, 390, 640, 720, 768, 899, 900, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(isNarrow(page) ? menu(page) : field(page)).toBeVisible()
    const parts = await header(page).locator('.brand, nav a, .find, .icon').evaluateAll((all) => all.filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right] }).sort((a, b) => a[0]! - b[0]!))
    expect(parts.length, `${width}: parts`).toBe(width < 900 ? 3 : 5)
    parts.forEach(([left, right], i) => { expect(left!, `${width}: part ${i}`).toBeGreaterThanOrEqual(i ? parts[i - 1]![1]! : 0); expect(right!, `${width}: part ${i}`).toBeLessThanOrEqual(width) })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(width)).toBeLessThanOrEqual(0)
  }
})

test('Command-K goes to the search, and Escape comes back to where you were', async ({ page }, info) => {
  await ready(page, './#/about')
  const link = page.getByRole('link', { name: 'Data and code on GitHub' })
  await expect(link).toHaveAttribute('href', /\/the-ai-backer-index$/)
  await link.focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(field(page)).toBeFocused()
  await page.keyboard.type('sequoia')
  await expect(page.getByRole('option').first()).toContainText('Sequoia Capital')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('option')).toHaveCount(0)
  if (!isPhone(info)) { await expect(field(page)).toBeFocused(); await page.keyboard.press('Escape') }
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect(link).toBeFocused()
  await expect(page).toHaveURL(/#\/about$/)
})

test('choosing a name opens the map, or a profile when you are on one', async ({ page }) => {
  for (const [from, to] of [['#/about', /#\/sea\/sequoia-capital$/], ['#/company/nvidia', /#\/company\/sequoia-capital$/]] as const) {
    await ready(page, `./${from}`)
    await page.keyboard.press('ControlOrMeta+k')
    await page.keyboard.type('sequoia')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(to)
    await expect(page.locator('dialog[open]')).toHaveCount(0)
  }
})

test('Command-K leaves another open dialog alone', async ({ page }) => {
  await ready(page, './#/compare')
  await page.getByRole('button', { name: /OpenAI/ }).first().click()
  const choosing = page.locator('dialog.choose[open] input')
  await expect(choosing).toBeFocused()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.locator('dialog[open]')).toHaveCount(1)
  await expect(choosing).toBeFocused()
})

test('the menu opens by keyboard, closes with Escape or a tap outside, and gives focus back', async ({ page }, info) => {
  test.skip(!isPhone(info), 'wide windows show the links themselves')
  await ready(page, './#/about')
  await expect(main(page)).toBeHidden()
  await menu(page).focus()
  await page.keyboard.press('Enter')
  await expect(menu(page)).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Tab')
  await expect(main(page).getByRole('link', { name: 'Compare' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(main(page)).toBeHidden()
  await expect(menu(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(menu(page)).toBeFocused()
  await menu(page).tap()
  await expect(main(page)).toBeVisible()
  await page.touchscreen.tap(180, 560)
  await expect(main(page)).toBeHidden()
  await menu(page).tap()
  await main(page).getByRole('link', { name: 'About' }).tap()
  await expect(main(page)).toBeHidden()
  await menu(page).tap()
  await main(page).getByRole('link', { name: 'Compare' }).tap()
  await expect(page).toHaveURL(/#\/compare$/)
  await expect(main(page)).toBeHidden()
})

test('closing the phone search gives focus back to its button', async ({ page }, info) => {
  test.skip(!isPhone(info), 'wide windows have the search box in the header')
  await ready(page, './#/about')
  await lens(page).tap()
  await expect(field(page)).toBeFocused()
  await page.getByRole('button', { name: 'Cancel' }).tap()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect(lens(page)).toBeFocused()
})

test('widening the window closes the search sheet', async ({ page }, info) => {
  test.skip(!isPhone(info), 'only narrow windows have the sheet')
  await ready(page, './#/about')
  await lens(page).tap()
  await expect(page.locator('dialog[open]')).toHaveCount(1)
  await page.setViewportSize({ width: 1000, height: 700 })
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect(field(page)).toBeVisible()
})

test('the creature pages are out of the navigation, but their old addresses still open', async ({ page }, info) => {
  await ready(page, './#/about')
  if (isPhone(info)) await menu(page).click()
  await expect(page.locator('a[href*="who-"], a[href$="/most"]')).toHaveCount(0)
  await page.goto('./#/sea/most')
  await expect(page.getByRole('heading', { level: 1 }).first()).toHaveAccessibleName(/Who backs the most/)
})

test('About accounts for every match that was checked', async ({ page }) => {
  await page.goto('./#/about')
  const text = await page.getByText('matches were then checked').innerText()
  const [checked, rejected, , repeats, kept] = [...text.matchAll(/\d+/g)].map(Number) as [number, number, number, number, number]
  expect(text).toMatch(/1 more was a duplicate of a record we already had, so it was removed too\. That left \d+ quotes/)
  expect(checked - rejected - repeats).toBe(kept)
})
