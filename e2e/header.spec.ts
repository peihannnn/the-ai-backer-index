// The header, the menu and the name of the site, which every page shares.
import type { Page } from '@playwright/test'
import { expect, tab, test } from './base.ts'

const NAME = 'Starbacked', FIND = 'Find a company or investor'
const LINKS = ['Star chart', 'Explore', 'Compare', 'Connect', 'Time machine', 'Play', 'About']
const PAGES = [['#/', 'Star chart', /^Starbacked: who is behind/], ['#/compare', 'Compare', /^Who invested in both OpenAI and Anthropic\? \| Starbacked$/], ['#/sea', 'Explore', /\| Starbacked$/], ['#/about', 'About', /^About \| Starbacked$/], ['#/company/nvidia', null, /^Nvidia \| Starbacked$/], ['#/sea/nobody-here', null, /^Not found \| Starbacked$/]] as const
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
    await expect(main(page).getByRole('link')).toHaveText(LINKS)
    await expect(main(page).locator('[aria-current]')).toHaveText(current ? [current] : [])
  })

test('the header fits at every width, and never covers its own parts', async ({ page }) => {
  await ready(page, './#/about')
  for (const width of [320, 360, 390, 640, 720, 768, 899, 900, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(isNarrow(page) ? menu(page) : field(page)).toBeVisible()
    const parts = await header(page).locator('.brand, nav a, .find, .icon').evaluateAll((all) => all.filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right] }).sort((a, b) => a[0]! - b[0]!))
    expect(parts.length, `${width}: parts`).toBe(width < 900 ? 3 : 9)
    parts.forEach(([left, right], i) => { expect(left!, `${width}: part ${i}`).toBeGreaterThanOrEqual(i ? parts[i - 1]![1]! : 0); expect(right!, `${width}: part ${i}`).toBeLessThanOrEqual(width) })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(width)).toBeLessThanOrEqual(0)
  }
})

test('Command-K goes to the search, and Escape comes back to where you were', async ({ page }, info) => {
  await ready(page, './#/about')
  const link = page.getByRole('link', { name: 'Data and code on GitHub' })
  await expect(link).toHaveAttribute('href', /\/starbacked\.github\.io$/)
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

test('choosing a name opens its profile, or stays on the map', async ({ page }) => {
  for (const [from, to] of [['#/about', /#\/company\/sequoia-capital$/], ['#/sea/openai', /#\/sea\/sequoia-capital$/]] as const) {
    await ready(page, `./${from}`)
    await page.keyboard.press('ControlOrMeta+k')
    await page.keyboard.type('sequoia')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(to)
    await expect(page.locator('dialog[open]')).toHaveCount(0)
  }
})

test('the menu opens by keyboard, closes with Escape or a tap outside, and gives focus back', async ({ page }, info) => {
  test.skip(!isPhone(info), 'wide windows show the links themselves')
  await ready(page, './#/about')
  await expect(main(page)).toBeHidden()
  await menu(page).focus()
  await page.keyboard.press('Enter')
  await expect(menu(page)).toHaveAttribute('aria-expanded', 'true')
  await tab(page)
  await expect(main(page).getByRole('link', { name: 'Star chart' })).toBeFocused()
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

test('About accounts for every match that was checked', async ({ page }) => {
  await page.goto('./#/about')
  const text = await page.getByText('matches were then checked').innerText()
  const [checked, rejected, , repeats, kept] = [...text.matchAll(/\d+/g)].map(Number) as [number, number, number, number, number]
  expect(text).toMatch(/1 more was a duplicate of a record we already had, so it was removed too\. That left \d+ quotes/)
  expect(checked - rejected - repeats).toBe(kept)
})
test('on a phone nothing slides over the top bar while a page scrolls', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone layout')
  for (const at of ['', 'sea/openai/nvidia', 'compare/openai/anthropic', 'connect/tesla/mistral-ai', 'time/2026', 'play', 'company/openai']) {
    await page.goto(`/#/${at}`); await expect(page.locator('main h1').first()).toBeVisible()
    const over = await page.evaluate(() => {
      const bar = document.querySelector('header')!, end = Math.min(700, document.documentElement.scrollHeight - innerHeight), found = new Set<string>()
      for (let y = 0; y <= end; y += 15) { scrollTo(0, y); for (const x of [30, 120, 200, 280]) for (const v of [10, 28, 46]) { const e = document.elementFromPoint(x, v); if (e && !bar.contains(e) && !e.contains(bar)) found.add(e.outerHTML.slice(0, 80)) } }
      return [...found]
    })
    expect(over, at).toEqual([])
  }
})
