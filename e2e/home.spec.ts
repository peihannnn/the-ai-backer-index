// The homepage: a question you can edit, and the drawing of its answer. Then the skip link and the focus between pages.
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
const heading = (page: Page) => page.getByRole('heading', { level: 1 }).first()
const action = (page: Page) => opening(page).getByRole('link', { name: /^View / })
/** The visitor's own pair, above the guided questions. */
const opening = (page: Page) => page.locator('.opening')
const names = (page: Page) => opening(page).getByRole('list', { name: /^Investors on record for both/ }).getByRole('button')
const said = (page: Page) => opening(page).locator('.said')
const isPhone = (info: { project: { name: string } }) => info.project.name === 'phone'
const home = async (page: Page, query = '') => { await page.goto(`./#/${query}`); await expect(page.getByRole('main').getByRole('link').first()).toBeVisible() }

test('it opens with the question, real counts and one main button', async ({ page }) => {
  await home(page)
  await expect(heading(page)).toHaveAccessibleName('Who invested in both OpenAI and Anthropic?')
  await expect(opening(page).locator('.count b')).toHaveText('19')
  await expect(opening(page).locator('.count')).toContainText('of 63 on record backed both')
  await expect(names(page).first()).toHaveText('Nvidia')
  await action(page).click()
  await expect(page).toHaveURL(/#\/compare\/openai\/anthropic$/)
  await expect(page.getByText('of 63 recorded investors backed both')).toBeVisible()
})

test('the octopus is gone from the homepage, and its code is not downloaded', async ({ page }) => {
  const files: string[] = []
  page.on('request', (r) => files.push(r.url()))
  await home(page)
  await expect(page.locator('main canvas, main img')).toHaveCount(0)
  expect(files.filter((f) => /Start|octopus/i.test(f))).toEqual([])
  await page.goto('./#/who/openai')
  await expect(heading(page)).toHaveAccessibleName('Who is behind OpenAI?')
  await expect(page).toHaveTitle(/^Who is behind OpenAI\?/)
  expect(files.some((f) => /Start/.test(f))).toBe(true)
})

for (const [width, height] of [[1440, 900], [1280, 720], [390, 844], [320, 568], [1366, 650], [390, 664]] as const)
  test(`the main button is on the first screen at ${width} by ${height}, whatever the pair`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    for (const [query, count] of [['', /of 63/], ['?left=deepseek&right=openai', /None of the/], ['?left=nvidia&right=openai', /no investors on record for Nvidia/], ['?left=safe-superintelligence&right=thinking-machines-lab', /Named below/]] as const) {
      await home(page, query)
      await expect(opening(page).locator('.count')).toContainText(count)
      await expect(action(page)).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), query).toBeLessThanOrEqual(0)
      // No two names or labels touch, and nothing leaves the page.
      const clash = await page.evaluate(() => {
        const box = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect() }
        const all = [...document.querySelectorAll('main .word, main .and, main .count b, main .count span, main .name, main .only p, main .all')].map((e) => ({ is: e.textContent, r: box(e) })).filter((x) => x.r.width)
        return all.flatMap((a, i) => [...(a.r.left < 0 || a.r.right > innerWidth ? [`${a.is} leaves the page`] : []), ...all.slice(i + 1).filter((b) => a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 14 && b.r.top < a.r.bottom - 14).map((b) => `${a.is} / ${b.is}`)])
      })
      expect(clash, query).toEqual([])
    }
  })

test('fewer names on a small screen, and the page says so', async ({ page }) => {
  for (const [width, height, shown] of [[1440, 900, 8], [1280, 720, 6], [390, 844, 6], [320, 568, 3]] as const) {
    await page.setViewportSize({ width, height })
    await home(page)
    await expect(names(page)).toHaveCount(shown)
    await expect(opening(page).locator('.count')).toContainText(`${shown} of the 19 are named below`)
  }
})

test('a phone that hides its address bar does not move the names', async ({ page }, info) => {
  test.skip(!isPhone(info), 'only phones do this')
  await home(page)
  const before = await names(page).count()
  await page.setViewportSize({ width: 375, height: 760 })
  await page.waitForTimeout(150)
  await expect(names(page)).toHaveCount(before)
})

test('choosing a company with the keyboard changes the address, keeps the focus, and Back undoes it', async ({ page }) => {
  await home(page)
  const right = page.getByRole('button', { name: 'Anthropic, change company' })
  await right.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('combobox', { name: 'Compare OpenAI with' })).toBeFocused()
  await page.keyboard.type('mistral')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/\?left=openai&right=mistral-ai$/)
  await expect(heading(page)).toHaveAccessibleName('Who invested in both OpenAI and Mistral AI?')
  await expect(page.getByRole('button', { name: 'Mistral AI, change company' })).toBeFocused()
  await page.goBack()
  await expect(heading(page)).toHaveAccessibleName('Who invested in both OpenAI and Anthropic?')
})

test('a company with nothing on record can be chosen, and the page says what is missing', async ({ page }) => {
  await home(page)
  await page.getByRole('button', { name: 'OpenAI, change company' }).click()
  await page.keyboard.type('nvidia')
  await page.getByRole('option', { name: /^Nvidia/ }).click()
  await expect(opening(page).locator('.count')).toContainText('We have no investors on record for Nvidia')
  await expect(action(page)).toHaveText(/View Anthropic’s 54 investors/)
})

for (const [left, right] of [['nvidia', 'anthropic'], ['anthropic', 'nvidia']] as const)
  test(`${left} and ${right}: the main button leads to every investor it promises`, async ({ page }) => {
    await home(page, `?left=${left}&right=${right}`)
    await expect(opening(page).locator('.count')).toContainText('We have no investors on record for Nvidia')
    await expect(action(page)).toHaveText(/View Anthropic’s 54 investors/)
    await action(page).click()
    await expect(heading(page)).toHaveAccessibleName(/^(Who invested in Anthropic\?|Anthropic’s investors)$/)
    await expect(heading(page)).toBeFocused()
    await expect(page.locator('.total')).toContainText('54 recorded investors')
    const rows = page.locator('.table [role="row"]:not(.th)')
    await expect(rows).toHaveCount(54)
    await expect(rows.filter({ hasText: 'Google' }).first()).toBeVisible()
    await page.goBack()
    await expect(opening(page).locator('.count')).toContainText('We have no investors on record for Nvidia')
    // Compare explains the same gap, and shows the way to the same list.
    await page.goto(`./#/compare/${left}/${right}`)
    await expect(page.locator('.answer')).toHaveText('We have no recorded investors in Nvidia.')
    await expect(page.locator('.caveat')).toContainText('It doesn’t mean nobody invested.')
    await page.getByRole('link', { name: 'See Anthropic’s 54 recorded investors' }).click()
    await expect(rows).toHaveCount(54)
  })

test('with both companies on record, the main button leads to that many investors on Compare', async ({ page }) => {
  await home(page, '?left=deepseek&right=openai')
  await expect(action(page)).toHaveText(/View all 36 investors/)
  await action(page).click()
  await expect(page).toHaveURL(/#\/compare\/deepseek\/openai$/)
  await expect(page.getByLabel('Find among these 36 investors').or(page.getByPlaceholder('Find among these 36 investors')).first()).toBeVisible()
  await expect(page.locator('main [data-id]').first()).toBeVisible()
})

test('no company page links to the octopus', async ({ page }) => {
  for (const id of ['openai', 'anthropic', 'mistral-ai', 'nvidia']) {
    await page.goto(`./#/company/${id}`)
    await expect(page.getByRole('link', { name: /on the map/ })).toBeVisible()
    await expect(page.locator('a[href*="#/who"], a[href*="#/backs"]')).toHaveCount(0)
    await expect(page.getByRole('main')).not.toContainText(/octopus/i)
  }
})

test('a broken address opens the first pair', async ({ page }) => {
  await home(page, '?left=openai&right=not-a-company')
  await expect(heading(page)).toHaveAccessibleName('Who invested in both OpenAI and Anthropic?')
})

test('pointing shows an investor, choosing keeps it, and its evidence opens on Compare', async ({ page }, info) => {
  await home(page)
  const nvidia = names(page).filter({ hasText: 'Nvidia' })
  if (!isPhone(info)) {
    const at = (await nvidia.boundingBox())!
    await page.mouse.move(at.x + 5, at.y + at.height / 2, { steps: 5 })
    await expect(said(page)).toContainText(/Nvidia: \d+ records? for OpenAI, \d+ for Anthropic/)
    await page.mouse.move(2, 300)
    await expect(said(page)).toHaveText('Choose a name or a line to see its records.')
  }
  await nvidia.click()
  await page.mouse.move(2, 300)
  await expect(nvidia).toHaveAttribute('aria-pressed', 'true')
  await expect(opening(page).getByRole('status')).toContainText('Nvidia')
  await opening(page).getByRole('link', { name: 'Read the evidence' }).click()
  await expect(page).toHaveURL(/#\/compare\/openai\/anthropic\?investor=nvidia$/)
  await expect(page.locator('#evidence-title')).toBeFocused()
  await expect(page.locator('main [data-id="nvidia"]')).toBeInViewport()
})

test('the outer lines are sliders, walked with the arrow keys', async ({ page }) => {
  await home(page)
  const slider = opening(page).getByRole('slider', { name: 'Investors on record for OpenAI only' })
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  const first = (await slider.getAttribute('aria-valuetext'))!
  expect(first).toMatch(/, 2 of 9$/)
  await expect(said(page)).toContainText(first.replace(/, 2 of 9$/, ''))
  await expect(said(page)).toContainText('for OpenAI only')
  await page.keyboard.press('End')
  await expect(slider).toHaveAttribute('aria-valuetext', /, 9 of 9$/)
  await expect(slider).toBeFocused()
})

test('with reduced motion nothing on the homepage is animated', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await home(page)
  expect(await page.evaluate(() => [...document.querySelectorAll('main, main *')].filter((e) => { const s = getComputedStyle(e); return s.animationName !== 'none' || parseFloat(s.transitionDuration) > 0 }).length)).toBe(0)
})

for (const address of ['#/', '#/compare', '#/sea', '#/about', '#/company/nvidia', '#/sea/most', '#/who/openai'])
  test(`${address}: the first Tab stop skips the header`, async ({ page }) => {
    await page.goto(`./${address}`)
    await expect(heading(page)).toBeVisible()
    const skip = page.getByRole('link', { name: 'Skip to main content' })
    await page.keyboard.press('Tab')
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport({ ratio: 1 })
    const url = page.url()
    await page.keyboard.press('Enter')
    await expect(heading(page)).toBeFocused()
    expect(page.url().replace(/#\/$/, '')).toBe(url.replace(/#\/$/, ''))
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => !!document.activeElement!.closest('main'))).toBe(true)
  })

test('a new page starts at its heading, also with Back', async ({ page }, info) => {
  await home(page)
  const follow = async (name: string) => { if (isPhone(info)) await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click() }
  for (const [name, title] of [['About', /^About/], ['Compare', /^Who invested in both/], ['Explore', /OpenAI/]] as const) {
    await page.evaluate(() => scrollTo(0, 400))
    await follow(name)
    await expect(heading(page)).toHaveAccessibleName(title)
    await expect(heading(page)).toBeFocused()
    expect(await page.evaluate(() => scrollY)).toBe(0)
  }
  await page.goBack()
  await expect(heading(page)).toHaveAccessibleName(/^Who invested in both/)
  await expect(heading(page)).toBeFocused()
  await page.locator('header .brand').click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(heading(page)).toBeFocused()
})

test('opening the site does not take the focus, and a page that had to load gets it', async ({ page }, info) => {
  await home(page)
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
  // The list of companies is late, and every page has to wait for that.
  let send = () => {}
  await page.route('**/atlas.json', async (r) => { await new Promise<void>((go) => (send = go)); await r.continue() })
  await page.reload()
  await expect(page.getByText('Loading the company data')).toBeVisible()
  if (isPhone(info)) await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Explore' }).click()
  await expect(page.getByText('Loading the company data')).toBeVisible()
  send()
  await expect(heading(page)).toBeFocused()
})

test('what you do inside a page keeps its own focus', async ({ page }, info) => {
  await page.goto('./#/compare/openai/anthropic')
  const filter = page.getByRole('main').locator('input').first()
  await filter.click()
  await page.keyboard.type('google')
  await expect(filter).toBeFocused()
  await page.goto('./#/compare/openai/anthropic?group=both')
  const nvidia = page.locator('main [data-id="nvidia"]')
  await nvidia.click()
  await expect(page.locator('#evidence-title')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(nvidia).toBeFocused()
  if (!isPhone(info)) {
    await page.goto('./#/sea/openai?filter=funded')
    await page.locator('[data-id="nvidia"]').click()
    await expect(page.locator('#claim')).toBeFocused()
  }
})
