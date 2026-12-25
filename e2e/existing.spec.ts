// What works today and must still work after the redesign. Written before any redesign change.
import type { Page } from '@playwright/test'
import { expect, openTie, test } from './base.ts'

const claim = (page: Page) => page.locator('#claim')
const dated = (page: Page, date: string) => page.locator('.pick button', { hasText: date })
const OCTOBER = '#/sea/openai/nvidia?filter=funded'

test('the investor view says how many it shows, and of how many', async ({ page }, info) => {
  await page.goto('./#/sea/openai?filter=funded')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(info.project.name === 'phone' ? 'OpenAI’s investors' : 'Who invested in OpenAI?')
  await expect(page.locator('.total')).toHaveText('28 recorded investors')
  await expect(page.locator('.amount')).toHaveText(info.project.name === 'phone' ? '5 of 28 shown' : '10 of 28 shown')
})

test('a company opens its evidence, and closing returns to it', async ({ page }) => {
  await page.goto('./#/sea/openai?filter=funded')
  await openTie(page, 'nvidia')
  await expect(claim(page)).toHaveText('Nvidia invested in OpenAI')
  await expect(claim(page)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(claim(page)).toHaveCount(0)
  await expect(page.locator('[data-id="nvidia"]')).toBeFocused()
  // Closing leaves the line lit. A second step lets go of it.
  await expect(page.locator('[data-id="nvidia"]')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-id="nvidia"]')).toHaveAttribute('aria-pressed', 'false')
  await expect(page).toHaveURL(/#\/sea\/openai\?filter=funded$/)
})

test('a contribution, the round and the valuation stay apart', async ({ page }) => {
  await page.goto(`./${OCTOBER}`)
  await dated(page, 'Oct 2024').click()
  await expect(page.locator('dl > div')).toHaveText([/contribution\s*Amount unavailable/, /Round size\s*\$6\.6B/, /valuation\s*\$157B/])
})

test('a copied address opens the same record', async ({ page, context }) => {
  await page.goto(`./${OCTOBER}`)
  await dated(page, 'Oct 2024').click()
  await expect(page).toHaveURL(/record=/)
  await expect(page.locator('.when')).toContainText('October 2024')
  const fresh = await context.newPage()
  await fresh.goto(page.url())
  await expect(fresh.locator('.when')).toContainText('October 2024')
})

test('a related tie is a preview, and Back returns to the same date', async ({ page }) => {
  await page.goto(`./${OCTOBER}`)
  await dated(page, 'Oct 2024').click()
  await expect(page.locator('.when')).toContainText('October 2024')
  await page.locator('.also button').click()
  await expect(claim(page)).toHaveText('Nvidia partnered with OpenAI')
  await page.goBack()
  await expect(claim(page)).toHaveText('Nvidia invested in OpenAI')
  await expect(page.locator('.when')).toContainText('October 2024')
})

test('the list holds everyone the map leaves out, and can be searched', async ({ page }) => {
  await page.goto('./#/sea/openai?filter=funded&view=list')
  const rows = page.locator('.table [role="row"]:not(.th)'), said = Number((await page.locator('.total b').innerText()).split(' ')[0])
  await expect(rows).toHaveCount(said)
  await page.getByRole('searchbox', { name: 'Find in this list' }).fill('thrive')
  await expect(rows).toHaveCount(1)
})

test('investors that also work with the company', async ({ page }) => {
  await page.goto('./#/sea/openai?filter=funded&view=list')
  await page.locator('.question button').click()
  await expect(page.locator('[data-id="nvidia"]')).toBeVisible()
  await expect(page.locator('[data-id="thrive-capital"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Show all investors' }).click()
  await expect(page.locator('[data-id="thrive-capital"]')).toBeVisible()
})

test('search finds a company by another name', async ({ page }) => {
  await page.goto('./#/sea')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type('Kimi')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/sea\/moonshot-ai-kimi$/)
})

// Links people may already have shared.
for (const [address, heading] of [['#/', /Who invested in both OpenAI and Anthropic/], ['#/who/openai', /OpenAI/], ['#/who/openai/nvidia', /OpenAI/], ['#/backs/nvidia', /Nvidia/], ['#/sea', /OpenAI/], ['#/sea/most', /invest|’s investments/], ['#/sea/who-model-labs', /Anthropic/], ['#/company/nvidia', /Nvidia/], ['#/company/openai/nvidia/business', /OpenAI/], ['#/network/openai/nvidia', /OpenAI/], ['#/sea/nobody-here', /don't have that one/]] as const)
  test(`${address} still opens, with no sideways scroll`, async ({ page }) => {
    await page.goto(`./${address}`)
    await expect(page.getByRole('heading', { level: 1 }).first()).toHaveAccessibleName(heading)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })

test('every page sets its titles, and a source’s own words, in the site’s serif', async ({ page }) => {
  for (const [address, parts] of [['company/openai/nvidia/business', ['h1', 'h2', '.tie-proof h3', '.tie-proof blockquote']], ['about', ['h1', 'h2']], ['company/nobody-here', ['h1']]] as const) {
    await page.goto(`./#/${address}`)
    for (const part of parts) await expect(page.locator(`main ${part}`).first(), `${address} ${part}`).toHaveCSS('font-family', /^"?Newsreader/)
  }
})

test('a button that is clicked has the focus, in Safari too', async ({ page }) => {
  await page.goto('./#/compare/openai/anthropic')
  const swap = page.getByRole('button', { name: /Swap/ })
  await swap.click()
  await expect(swap).toBeFocused()
})

test('an old homepage address opens the same company with the same investor, and the address bar follows', async ({ page }) => {
  await page.goto('./#/about')
  await page.goto('./#/who/openai/nvidia')
  await expect(page).toHaveURL(/#\/company\/openai\/nvidia\/funded$/)
  await expect(page).toHaveTitle(/^OpenAI/)
  await expect(page.locator('.tie-proof h3').first()).toHaveText('Nvidia invested in OpenAI')
  // One step back, not a loop.
  await page.goBack()
  await expect(page).toHaveURL(/#\/about$/)
})

test('a shared link to a record whose quotation is gone opens our note, on Explore and on Compare', async ({ page }) => {
  await page.goto('./#/sea/emergent-labs/softbank?type=investment&from=softbank&record=2981786lw2xu5&filter=funded')
  await expect(claim(page)).toHaveText(/SoftBank invested in Emergent Labs/)
  const sheet = page.locator('.inspector')
  await expect(sheet.locator('.proof .note')).toContainText('co-led Emergent’s $70 million Series B')
  await expect(sheet.locator('blockquote')).toHaveCount(0)
  await expect(sheet.locator('dl')).toContainText('Amount unavailable')
  await expect(sheet.locator('.sources')).toContainText('techcrunch.com')
  await page.goto('./#/compare/emergent-labs/sarvam-ai?investor=khosla-ventures&leftRecord=2yfdo8qitpw5m')
  await expect(page.locator('.evidence-panel')).toContainText('Khosla Ventures co-led Emergent’s $70 million Series B')
})

test('a cited page that is gone has its archived copy beside it, on every page that shows it', async ({ page }) => {
  const copy = page.getByRole('link', { name: /archived copy/i }).filter({ visible: true })
  for (const address of ['company/snowflake/sequoia-capital/funded', 'sea/snowflake/sequoia-capital?type=investment&from=sequoia-capital&filter=funded', 'compare/snowflake/openai?investor=sequoia-capital&group=both']) {
    await page.goto(`./#/${address}`)
    if (address.startsWith('compare')) { const more = page.getByText(/Snowflake.*evidence/).first(); if (await more.isVisible().catch(() => false)) await more.click().catch(() => {}) }
    await expect(copy.first(), address).toHaveAttribute('href', /^https:\/\/web\.archive\.org\/web\/\d{14}\/https:\/\/www\.zdnet\.com/)
  }
})

test('a figure that was left out is explained under the chart', async ({ page }) => {
  await page.goto('./#/company/zhipu-z-ai')
  await expect(page.locator('.numbers')).toContainText('$37.5M, is left out')
})

test('Sinovation and WeRide: a shared link to the unconfirmed 2017 record still opens it, beside the confirmed 2021 one', async ({ page }) => {
  const claim = page.locator('#claim')
  await page.goto('#/sea/weride/sinovation-ventures?type=investment&from=sinovation-ventures&record=1ou9x10izhf6r&filter=funded')
  await expect(claim).toHaveText('Unconfirmed investment by Sinovation Ventures in WeRide')
  await expect(page).toHaveURL(/type=unconfirmed&from=sinovation-ventures&record=1ou9x10izhf6r&filter=other/)
  await expect(page.locator('.proof')).toContainText('this record isn’t counted as an investment')
  // From one to the other, and the figures of the confirmed one.
  await page.getByRole('button', { name: 'Preview investment' }).click()
  await expect(claim).toHaveText('Sinovation Ventures invested in WeRide')
  await expect(page.locator('.inspector dl')).toContainText('Amount unavailable')
  await expect(page.locator('.inspector dl')).toContainText('$310M')
  await expect(page.locator('.inspector .when')).toContainText('January 14, 2021')
  await page.goto('#/sea/weride?filter=funded')
  await expect(page.locator('main')).toContainText('3 recorded investors')
})

test('Sinovation and WeRide: the profile shows both records apart, and Compare only the confirmed one', async ({ page }) => {
  await page.goto('#/company/weride/sinovation-ventures/funded')
  await expect(page.locator('.facts')).toContainText(/Investors on record\s*3|3\s*Investors on record/)
  const proof = page.locator('.tie-proof')
  await expect(proof).toContainText('$310 million is the whole Series B'); await expect(proof.locator('dl')).toContainText(/contribution\s*Amount unavailable/)
  await proof.getByRole('button', { name: 'Also: Unconfirmed investment by Sinovation Ventures in WeRide' }).click()
  await expect(proof.getByRole('heading')).toHaveText('Unconfirmed investment by Sinovation Ventures in WeRide'); await expect(proof).toContainText('couldn’t confirm')
  await expect(proof.locator('dl')).not.toContainText('contribution'); await expect(page).toHaveURL(/sinovation-ventures\/other\?type=unconfirmed&from=sinovation-ventures&record=1ou9x10izhf6r$/)
  await page.goto('#/compare/openai/weride?investor=sinovation-ventures')
  const panel = page.locator('.picked')
  await expect(panel).toContainText('$310M'); await expect(panel).toContainText('Amount unavailable')
  await expect(panel).not.toContainText('2017'); await expect(panel).not.toContainText('$52M')
})
