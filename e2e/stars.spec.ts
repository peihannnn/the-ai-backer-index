// The star pages: Home, Compare, Connect, Time machine and Play.
import type { Page, TestInfo } from '@playwright/test'
import { expect, tab, test } from './base.ts'

const isPhone = (info: TestInfo) => info.project.name === 'phone', PAIR = './#/compare/openai/anthropic'
const heading = (page: Page) => page.locator('main h1')
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const go = async (page: Page, info: TestInfo, name: string) => { if (isPhone(info)) await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click() }

test('Home: choosing an investor changes the chart and the address, and Back undoes it', async ({ page }) => {
  await page.goto('./')
  await expect(heading(page)).toHaveText('Every investor draws its own constellation.')
  await expect(page.locator('.h-panel h2')).toHaveText('Nvidia'); await expect(page.locator('.h-panel')).toContainText('Backs 22 companies')
  await page.getByRole('button', { name: /^Sequoia Capital, backs 16/ }).click()
  await expect(page).toHaveURL(/investor=sequoia-capital$/); await expect(page.locator('.h-panel h2')).toHaveText('Sequoia Capital')
  await page.getByRole('button', { name: 'Next investor' }).click()
  await expect(page.locator('.h-panel h2')).toHaveText('Lightspeed Venture Partners')
  await page.goBack(); await expect(page.locator('.h-panel h2')).toHaveText('Sequoia Capital')
  await page.goBack(); await expect(page.locator('.h-panel h2')).toHaveText('Nvidia')
})
test('Home: a star opens its investors and their evidence, and leads to the profile', async ({ page }) => {
  await page.goto('./#/?investor=nvidia')
  await page.locator('.h-star[data-id="mistral-ai"]').press('Enter')
  const panel = page.locator('.h-panel')
  await expect(panel.locator('h2')).toHaveText('Mistral AI'); await expect(panel.locator('.k-src a').first()).toHaveAttribute('href', /^https:/)
  await panel.getByRole('link', { name: 'Full profile' }).click()
  await expect(page).toHaveURL(/#\/company\/mistral-ai$/); await expect(heading(page)).toHaveText(/Mistral/)
})

test('Compare: the counts, the groups and the evidence are all in the address', async ({ page, context }) => {
  await page.goto(PAIR)
  await expect(heading(page)).toHaveAccessibleName('Who invested in both OpenAI and Anthropic?')
  await expect(page.locator('.d-tabs button')).toHaveText([/Shared \(19\)/, /OpenAI only \(9\)/, /Anthropic only \(35\)/])
  await page.locator('main [data-id="nvidia"]').first().press('Enter')
  await expect(page).toHaveURL(/investor=nvidia$/); await expect(page.locator('#evidence-title')).toHaveText('Nvidia'); await expect(page.locator('#evidence-title')).toBeFocused()
  await expect(page.locator('[data-side="a"]')).toContainText('$30B'); await expect(page.locator('[data-side="b"] .k-src a').first()).toBeVisible()
  const shared = await context.newPage(); await shared.goto(page.url()); await expect(shared.locator('#evidence-title')).toHaveText('Nvidia'); await shared.close()
  await page.keyboard.press('Escape')
  await expect(page).not.toHaveURL(/investor=/); await expect(page.locator('main [data-id="nvidia"]').first()).toBeFocused()
  await page.locator('.d-tabs button').nth(2).click()
  await expect(page).toHaveURL(/group=right$/); await expect(page.locator('.d-list button')).toHaveCount(35)
  await page.goBack(); await expect(page.locator('.d-tabs button').first()).toHaveAttribute('aria-pressed', 'true')
})
test('Compare: another company, and a swap that keeps the investor and the record', async ({ page }) => {
  await page.goto(`${PAIR}?investor=nvidia&leftRecord=1ej6piwwimdhg`)
  await expect(page.locator('[data-side="a"]')).toContainText('$110B')
  await page.getByRole('button', { name: 'Swap the two companies' }).click()
  await expect(page).toHaveURL(/anthropic\/openai\?investor=nvidia&rightRecord=1ej6piwwimdhg$/); await expect(page.locator('[data-side="b"]')).toContainText('$110B')
  await page.getByRole('combobox', { name: 'Second company' }).click(); await page.keyboard.type('mistral'); await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/compare\/anthropic\/mistral-ai\?investor=nvidia$/)
})
test('Compare: gaps, twins and broken links explain themselves', async ({ page }) => {
  for (const [to, says] of [['deepseek/duolingo', 'No shared investors found in our sources'], ['openai/nvidia', 'We have no recorded investors in Nvidia.'], ['openai/openai', 'That is OpenAI twice'], ['openai/anthropic?investor=nobody-here', 'The investor in this link is not in our data'], ['openai/anthropic?investor=mihoyo', 'That is a gap in our sources, not proof'], ['openai/anthropic?investor=microsoft&leftRecord=gone', 'The OpenAI record in this link is no longer in our data.'], ['openai/not-a-company', 'not-a-company']] as const) {
    await page.goto(`./#/compare/${to}`); await expect(page.locator('main'), to).toContainText(says)
  }
})

test('Connect: a chain, its evidence, another route and investments only', async ({ page }) => {
  await page.goto('./#/connect/tesla/mistral-ai')
  await expect(page.locator('.c-say')).toContainText('4 steps apart')
  const names = page.locator('.c-star, .c-name'); await expect(names).toHaveCount(5)
  const link = page.locator('.c-hop, .c-tie').nth(3); await link.focus(); await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/step=4$/); await expect(page.locator('.c-panel')).toContainText('Andreessen Horowitz invested in Mistral AI'); await expect(page.locator('.c-panel .k-src a').first()).toHaveAttribute('href', /^https:/)
  await page.getByRole('button', { name: /Another route/ }).click(); await expect(page).toHaveURL(/route=2$/); await expect(names).toHaveCount(5)
  await page.getByRole('button', { name: 'Investments only' }).click(); await expect(page).toHaveURL(/only=money$/)
  await expect(page.locator('.c-say')).toContainText(/not joined by any chain of investments|steps apart|directly tied/)
  const was = page.url(); await page.getByRole('button', { name: 'Surprise me' }).click(); await expect(page).not.toHaveURL(was); await expect(page.locator('.c-say')).toContainText(/[4-7] steps apart/)
})
test('Connect: names can be searched and swapped', async ({ page }) => {
  await page.goto('./#/connect/uber/openai')
  await page.getByRole('combobox', { name: 'First name' }).click(); await page.keyboard.type('sequoia'); await expect(page.getByRole('option').first()).toContainText('Sequoia Capital'); await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/connect\/sequoia-capital\/openai$/); await expect(page.locator('.c-say')).toHaveText('They are directly tied.')
  await page.getByRole('button', { name: 'Swap the two names' }).click(); await expect(page).toHaveURL(/connect\/openai\/sequoia-capital$/)
})

test('Time machine: it plays by itself, stops on a year, and the counts are those of the records', async ({ page }) => {
  await page.goto('./#/time')
  await expect(page.locator('.t-year')).toHaveText('2014', { timeout: 8000 })
  await page.getByRole('button', { name: /^2026, 157 investments/ }).click()
  await expect(page).toHaveURL(/time\/2026$/); await expect(page.locator('.t-so')).toHaveText('544 so far'); await expect(page.locator('.t-left li').first()).toHaveText(/Anthropic\s*45/); await expect(page.locator('.t-star')).toHaveCount(544)
  await expect(page.locator('.t-note')).toContainText('8 more investments have no date')
  await page.keyboard.press('ArrowLeft'); await expect(page.locator('.t-year')).toHaveText('2025')
})
test('Time machine: a star opens its evidence', async ({ page }) => {
  await page.goto('./#/time/2019')
  await page.locator('.t-star.t-new').first().locator('circle').nth(1).click({ force: true })
  await expect(page.locator('.t-left')).toContainText('First on record: '); await expect(page.locator('.t-left .k-src a').first()).toHaveAttribute('href', /^https:/)
})

test('Play: eight questions, each with its proof, then a score and a new game', async ({ page }) => {
  await page.goto('./#/play')
  for (let i = 1; i <= 8; i++) {
    await expect(page.locator('.g-count span')).toHaveText(`Question ${i} of 8`); await expect(page.locator('.g-options button')).toHaveCount(4)
    await page.locator('.g-options button').nth(i % 4).click()
    await expect(page.locator('.g-yes')).toHaveCount(1); await expect(page.locator('.g-proof .k-src a').first()).toHaveAttribute('href', /^https:/)
    await page.locator('.g-next').click()
  }
  await expect(heading(page)).toHaveText(/^You found \d of 8\.$/)
  await page.getByRole('button', { name: 'Play again' }).click(); await expect(page.locator('.g-count span')).toHaveText('Question 1 of 8')
})

for (const address of ['', 'compare/openai/anthropic', 'connect', 'time/2024', 'play']) {
  test(`#/${address}: the first Tab stop skips to the heading, and nothing is wider than the window`, async ({ page }) => {
    await page.goto(`./#/${address}`); await expect(heading(page)).toBeVisible(); await expect(page.getByText('Lighting the stars')).toHaveCount(0)
    const skip = page.getByRole('link', { name: 'Skip to main content' }); await tab(page); await expect(skip).toBeFocused(); await expect(skip).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Enter'); await expect(heading(page)).toBeFocused()
    await tab(page); expect(await page.evaluate(() => !!document.activeElement!.closest('main'))).toBe(true)
    expect(await sideways(page)).toBeLessThanOrEqual(0)
  })
  test(`#/${address}: with reduced motion nothing moves`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto(`./#/${address}`); await expect(heading(page)).toBeVisible(); await expect(page.getByText('Lighting the stars')).toHaveCount(0)
    expect(await page.evaluate(() => [...document.querySelectorAll('main, main *')].filter((e) => { const s = getComputedStyle(e); return s.animationName !== 'none' || parseFloat(s.transitionDuration) > 0 }).length)).toBe(0)
  })
}
test('a new page starts at its heading, also with Back', async ({ page }, info) => {
  await page.goto('./')
  for (const [name, title] of [['About', /^About/], ['Compare', /^Who invested in both/], ['Connect', /^How are they/], ['Time machine', /^Watch the money/], ['Play', /\?$/]] as const) {
    await go(page, info, name); await expect(heading(page)).toHaveAccessibleName(title); await expect(heading(page)).toBeFocused(); expect(await page.evaluate(() => scrollY)).toBe(0)
  }
  await page.goBack(); await expect(heading(page)).toHaveAccessibleName(/^Watch the money/); await expect(heading(page)).toBeFocused()
})
test('opening the site does not take the focus', async ({ page }) => {
  await page.goto('./'); await expect(page.locator('.h-panel')).toBeVisible()
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
})
test('a resting mouse previews nothing, however the page changes under it', async ({ page }, info) => {
  test.skip(isPhone(info), 'there is no mouse to rest')
  await page.goto('./#/compare/openai/weride?investor=sinovation-ventures')
  const star = (await page.locator('.d-star[data-id="sequoia-capital"]').boundingBox())!, x = star.x + star.width / 2, y = star.y + star.height / 2
  await page.goto('./#/about'); await expect(heading(page)).toHaveText(/^About/); await page.mouse.move(x, y)
  await page.goto('./#/compare/openai/weride?investor=sinovation-ventures')
  await expect(page.locator('#evidence-title')).toHaveText('Sinovation Ventures'); await page.waitForTimeout(700); await expect(page.locator('#evidence-title')).toHaveText('Sinovation Ventures')
  await page.mouse.move(x + 200, y + 260); await page.mouse.move(x, y); await expect(page.locator('#evidence-title')).toHaveText('Sequoia Capital')
})
test('Home: the search in the header lights an investor or a star on the chart, and typing there leaves the tour alone', async ({ page }, info) => {
  test.skip(isPhone(info), 'a narrow window opens the profile instead')
  await page.goto('./#/?investor=nvidia')
  const field = page.getByRole('combobox', { name: 'Find a company or investor' }), title = page.locator('.h-panel h2')
  await expect(title).toHaveText('Nvidia'); await expect(field).toBeEnabled()
  await page.keyboard.press('/'); await expect(field).toBeFocused()
  await page.keyboard.type('sequoia'); await page.keyboard.press('ArrowLeft'); await expect(title).toHaveText('Nvidia')
  await page.keyboard.press('Enter'); await expect(page).toHaveURL(/investor=sequoia-capital$/); await expect(title).toHaveText('Sequoia Capital')
  await expect(field).toHaveValue('')
  await field.click(); await page.keyboard.type('mistral'); await page.keyboard.press('Enter'); await expect(title).toHaveText('Mistral AI')
})
test('Connect: the sources are in sight as soon as the evidence opens', async ({ page }, info) => {
  test.skip(isPhone(info), 'on a phone the evidence is part of the page')
  for (const at of ['canva/openai?step=1', 'canva/openai?step=2', 'perplexity/shield-ai?step=2']) {
    await page.goto(`./#/connect/${at}`)
    const links = page.locator('.c-box section').first().locator('article').first().getByRole('link'); await expect(links.first()).toBeVisible()
    const foot = (await page.locator('.c-box').boundingBox())!, clear = foot.y + foot.height - 28
    for (const link of await links.all()) { const r = (await link.boundingBox())!; expect(r.y + r.height, at).toBeLessThanOrEqual(clear) }
  }
})
test('nothing on a star page is under the header, and a window too small for the picture gets a page that scrolls', async ({ page }, info) => {
  test.skip(isPhone(info), 'sizes of its own')
  for (const [width, height, picture] of [[1920, 1080, true], [1280, 720, true], [1200, 800, true], [1024, 768, false], [1280, 600, false]] as const) for (const to of ['', 'compare', 'connect', 'time', 'play']) {
    await page.setViewportSize({ width, height }); await page.goto(`./#/${to}`); await expect(heading(page)).toBeVisible()
    await expect(page.locator('main.k')).toHaveClass(picture ? /k-stage/ : /k-flow/)
    const bar = (await page.locator('#app > header').boundingBox())!, covered = await page.locator('main :is(h1, button, a, input)').evaluateAll((all, y) => all.filter((e) => { const r = e.getBoundingClientRect(); return r.height && r.top < y }).map((e) => e.outerHTML.slice(0, 80)), bar.height)
    expect(covered, `${width} ${to}`).toEqual([])
  }
})
