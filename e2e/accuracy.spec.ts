// The same investment says the same thing on Compare, Explore and Company.
import type { Page } from '@playwright/test'
import { expect, test } from './base.ts'

const FEBRUARY = '1ej6piwwimdhg', PAIR = './#/compare/openai/anthropic'
const compact = (page: Page) => (page.viewportSize()?.width ?? 0) < 600

for (const [id, name, amount, terms] of [['nvidia', 'Nvidia', '$30B', 'committed'], ['thrive-capital', 'Thrive Capital', 'Amount unavailable', null]] as const)
  test(`${name} and OpenAI: one date, one round and one amount on every page`, async ({ page }) => {
    await page.goto(`${PAIR}?investor=${id}`)
    const panel = page.locator('.evidence-panel')
    for (const text of ['Closed', '$122B', 'committed capital', '$852B', 'post-money', amount, ...(terms ? [terms] : [])]) await expect(panel).toContainText(text)
    await expect(panel).toContainText(compact(page) ? 'Mar 31, 2026' : 'March 31, 2026')
    await expect(panel.locator('.main-figures, tbody').first()).not.toContainText('$110B')

    await page.goto(`./#/sea/openai/${id}?filter=funded`)
    await expect(page.locator('.when')).toHaveText(/March 31, 2026\s*Closed/)
    await expect(page.locator('dl > div')).toHaveText([new RegExp(`contribution\\s*${amount.replace('$', '\\$')}${terms ? `\\s*${terms}` : ''}$`), /Round size\s*\$122B\s*committed capital/, /\$852B\s*post-money/])

    await page.goto(`./#/company/openai/${id}/funded`)
    const proof = page.locator('.tie-proof', { hasText: `${name} invested in OpenAI` }), facts = proof.locator('dl > div')
    await expect(facts).toHaveCount(4); await expect(facts.nth(0)).toHaveText(/March 31, 2026\s*Closed/); await expect(facts.nth(1)).toHaveText(new RegExp(`contribution\\s*${amount.replace('$', '\\$')}${terms ? `\\s*${terms}$` : ''}`))
    await expect(facts.nth(2)).toHaveText(/Round size\s*\$122B\s*committed capital/); await expect(facts.nth(3)).toHaveText(/valuation\s*\$852B\s*post-money/)
    await expect(proof).toContainText('$122B in committed capital, valuing the company at $852B post-money')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })

test('a shared link to the February record opens the announcement, not the closing', async ({ page }) => {
  await page.goto(`${PAIR}?investor=nvidia&leftRecord=${FEBRUARY}`)
  const panel = page.locator('.evidence-panel')
  for (const text of ['Announced', '$110B', '$730B', 'pre-money']) await expect(panel).toContainText(text)
  await expect(panel.locator('.main-figures, tbody').first()).not.toContainText('$122B')
  await page.goto(`./#/sea/openai/nvidia?type=investment&from=nvidia&record=${FEBRUARY}&filter=funded`)
  await expect(page.locator('.when')).toHaveText(/February 2026\s*Announced/)
  await expect(page.locator('dl > div')).toHaveText([/\$30B\s*committed/, /\$110B\s*announced/, /\$730B\s*pre-money/])
  await expect(page.locator('.sources')).toContainText('openai.com')
})

test('a later payment is told on every page, apart from the terms, and Nvidia stays committed', async ({ page }) => {
  const STATUS = 'Latest known status, as of September 30, 2026: Amazon had invested all $50B, with $15B in Q1 2026, $13.7B in Q2 2026, and $21.3B in Q3 2026.'
  await page.goto(`${PAIR}?investor=amazon`)
  const panel = page.locator('.evidence-panel')
  if (compact(page)) await panel.locator('summary').first().click()
  await expect(panel.getByText(STATUS).first()).toBeVisible()
  await page.goto('./#/sea/openai/amazon?filter=funded')
  await expect(page.locator('dl > div').first()).toHaveText(/\$50B\s*committed, partly conditional; since completed$/)
  await expect(page.locator('.proof')).toContainText(STATUS)
  await page.goto('./#/company/openai/amazon/funded')
  await expect(page.locator('.tie-proof').first()).toContainText(STATUS)
  await page.goto('./#/sea/openai/softbank?filter=funded')
  await expect(page.locator('.proof')).toContainText('as of October 1, 2026: SoftBank had invested all $30B')
  await page.goto('./#/sea/openai/nvidia?filter=funded')
  await expect(page.locator('dl > div').first()).toHaveText(/\$30B\s*committed$/)
  await expect(page.locator('.proof')).not.toContainText('Latest known status')
})

test('Explore’s list never calls a silent source undisclosed', async ({ page }) => {
  await page.goto('./#/sea/openai?filter=funded&view=list')
  await expect(page.locator('.table .sum').first()).toBeAttached()
  await expect(page.locator('.table')).toContainText('Amount unavailable')
  await expect(page.locator('.table')).not.toContainText('Undisclosed')
})

test('a promise and a term sheet are named as such', async ({ page }) => {
  await page.goto('./#/sea/anthropic/amd?type=investment&from=amd&record=1970twsxq847a&filter=funded')
  await expect(page.locator('.when')).toHaveText(/July 22, 2026\s*Commitment/)
  await expect(page.locator('dl > div').first()).toHaveText(/up to \$5B\s*committed/)
  await page.goto('./#/sea/anthropic/gic?type=investment&from=gic&record=3mu64u9s3y54z&filter=funded')
  await expect(page.locator('.when')).toHaveText(/December 31, 2025\s*Term sheet/)
})

test('a company with no tie is “No record found” in all three places', async ({ page }) => {
  await page.goto(`${PAIR}?investor=softbank`)
  await expect(page.locator('.evidence-panel')).toContainText('No record found')
  for (const address of ['./#/sea/openai/duolingo', './#/company/openai/duolingo']) { await page.goto(address); await expect(page.getByText('No record found between OpenAI and Duolingo')).toBeVisible() }
})

test('About puts a space between its sentences', async ({ page }) => {
  await page.goto('./#/about')
  const text = await page.locator('main').innerText()
  expect(text).toContain('24 corrected. 1 more was a duplicate')
  expect(text.match(/[a-z]\.\d|[a-z]\.[A-Z][a-z]/g)).toBeNull()
})
