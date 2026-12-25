// The five guided questions and the coverage section, below the visitor's own pair.
import { readFileSync } from 'node:fs'
import type { Locator, Page } from '@playwright/test'
import { expect, tab, test } from './base.ts'

const isPhone = (info: { project: { name: string } }) => info.project.name === 'phone'
const guided = (page: Page) => page.getByRole('region', { name: 'Five questions for the index' })
const question = (page: Page, name: RegExp) => guided(page).getByRole('button', { name })
const headline = (page: Page) => page.getByRole('heading', { level: 1 })
const preview = (page: Page) => guided(page).locator('.spread')
const state = (page: Page) => guided(page).locator('.state')
const use = (page: Page) => guided(page).getByRole('button', { name: 'Use this pair in the headline' })
const home = async (page: Page, query = '') => { await page.goto(`./#/${query}`); await expect(guided(page)).toBeVisible() }
/** Moves the mouse there the way a hand does, in several small steps. */
const point = async (page: Page, to: Locator) => { await to.scrollIntoViewIfNeeded(); const b = (await to.boundingBox())!; await page.mouse.move(b.x + b.width / 3, b.y + b.height / 2, { steps: 5 }) }
/** Scrolls until `under` lies beneath a mouse that doesn't move, then waits longer than a preview needs. */
const slide = async (page: Page, under: Locator, y: number) => { await under.evaluate((e, y) => { const b = e.getBoundingClientRect(); scrollBy({ top: b.top + b.height / 2 - y, behavior: 'instant' }) }, y); await page.waitForTimeout(400) }
/** Everything that says which preview is open must name the same one. */
const agrees = async (page: Page, name: RegExp, pair: [string, string], link: string) => {
  await expect(preview(page).locator('.words')).toHaveText(new RegExp(`${pair[0]}.*${pair[1]}`, 's'))
  await expect(guided(page).locator('.choice[aria-pressed="true"]')).toHaveCount(1)
  await expect(question(page, name)).toHaveAttribute('aria-pressed', 'true')
  await expect(guided(page).getByRole('status').last()).toContainText(`backed both ${pair[0]} and ${pair[1]}.`)
  await expect(preview(page).getByRole('link', { name: /^View / })).toHaveAttribute('href', link)
}
const RIVALS = /^Do direct competitors/, ROBOTS = /^Which robotics/, MOST = /^Which two companies/, CHIPS = /^Do the same chip/

test('five questions, each with its pair and its counts', async ({ page }) => {
  await home(page)
  await expect(guided(page).locator('.choice')).toHaveText([
    /share the most investors\?\s*OpenAI and Anthropic\s*19 of 63/, /most with Anthropic\?\s*Anthropic and Mistral AI\s*7 of 71/, /share backers\?\s*Moonshot AI and MiniMax\s*5 of 21/,
    /different labs\?\s*Cohere and Thinking Machines Lab\s*3 of 8/, /overlap most\?\s*Nuro and Wayve\s*3 of 7/])
})

test('a preview never changes the headline, the address or a chosen investor', async ({ page }, info) => {
  await home(page, '?left=openai&right=mistral-ai')
  const address = page.url(), opening = page.locator('.opening')
  await opening.locator('.name').first().click()
  const chosen = (await opening.locator('.said').textContent())!, steps = await page.evaluate(() => history.length)
  for (const [name, pair] of [[RIVALS, /Moonshot AI.*MiniMax/s], [CHIPS, /Cohere.*Thinking Machines Lab/s], [ROBOTS, /Nuro.*Wayve/s]] as const) {
    if (isPhone(info)) await question(page, name).tap(); else await point(page, question(page, name))
    await expect(preview(page).locator('.words')).toHaveText(pair)
    await expect(state(page)).toHaveText('Preview. The headline still compares OpenAI and Mistral AI.')
    // Walking through the preview's own investors stays in the preview too.
    await preview(page).locator('.name').first().click()
    await expect(preview(page).locator('.said')).toContainText('Read the evidence')
    await expect(headline(page)).toHaveAccessibleName('Who invested in both OpenAI and Mistral AI?')
    await expect(opening.locator('.said')).toHaveText(chosen)
    expect(page.url()).toBe(address)
  }
  expect(await page.evaluate(() => history.length)).toBe(steps)
})

test('the pair moves into the headline only when asked, and Back undoes it', async ({ page }) => {
  await home(page, '?left=openai&right=mistral-ai')
  await question(page, RIVALS).click()
  await use(page).click()
  await expect(page).toHaveURL(/#\/\?left=moonshot-ai-kimi&right=minimax$/)
  await expect(headline(page)).toHaveAccessibleName('Who invested in both Moonshot AI and MiniMax?')
  await expect(headline(page)).toBeFocused()
  await expect(headline(page)).toBeInViewport()
  await expect(state(page)).toHaveText('The same pair as in the headline.')
  await expect(use(page)).toHaveCount(0)
  await page.goBack()
  await expect(headline(page)).toHaveAccessibleName('Who invested in both OpenAI and Mistral AI?')
})

test('the same two companies the other way round are the same pair', async ({ page }) => {
  await home(page, '?left=anthropic&right=openai')
  await question(page, MOST).click()
  await expect(state(page)).toHaveText('The same pair as in the headline.')
})

test('a preview leads to the full comparison and to the evidence', async ({ page }) => {
  await home(page)
  await question(page, ROBOTS).click()
  await expect(preview(page).getByRole('link', { name: /^View all 7 investors/ })).toHaveAttribute('href', '#/compare/nuro/wayve')
  await preview(page).locator('.name').first().click()
  await preview(page).getByRole('link', { name: 'Read the evidence' }).click()
  await expect(page).toHaveURL(/#\/compare\/nuro\/wayve\?investor=/)
  await expect(page.locator('#evidence-title')).toBeFocused()
})

test('by keyboard: Enter opens a preview, and it is still there when you reach it', async ({ page }, info) => {
  await home(page)
  await question(page, RIVALS).focus()
  await page.keyboard.press('Enter')
  await expect(question(page, RIVALS)).toHaveAttribute(isPhone(info) ? 'aria-expanded' : 'aria-pressed', 'true')
  await expect(guided(page).getByRole('status').last()).toHaveText('Preview: 5 of 21 investors on record backed both Moonshot AI and MiniMax.')
  // On a wide screen the other questions come first. Passing them must not replace the preview.
  for (let i = 0; i < 25 && !(await use(page).evaluate((e) => e === document.activeElement)); i++) await tab(page)
  await expect(use(page)).toBeFocused()
  await expect(preview(page).locator('.words')).toHaveText(/Moonshot AI.*MiniMax/s)
  await page.keyboard.press('Enter')
  await expect(headline(page)).toHaveAccessibleName('Who invested in both Moonshot AI and MiniMax?')
})

test('crossing a question with the mouse does not preview it, resting does', async ({ page }, info) => {
  test.skip(isPhone(info), 'a finger does not hover')
  await page.clock.install({ time: 0 })
  await home(page)
  await point(page, question(page, ROBOTS))
  await expect(preview(page).locator('.words')).toHaveText(/Nuro.*Wayve/s)
  const box = (await question(page, CHIPS).boundingBox())!
  // The page's clock stands still while the mouse crosses, so a slow computer can't turn crossing into resting.
  await page.clock.pauseAt(3_600_000)
  await page.mouse.move(box.x + 60, box.y + 30)
  await page.mouse.move(box.x + box.width + 200, box.y)
  await page.clock.runFor(250)
  await expect(preview(page).locator('.words')).toHaveText(/Nuro.*Wayve/s)
  // Staying on it for the same time does open it.
  await page.mouse.move(box.x + 60, box.y + 30)
  await page.clock.runFor(250)
  await expect(preview(page).locator('.words')).toHaveText(/Cohere.*Thinking Machines Lab/s)
})

test.describe('mouse and keyboard together', () => {
  test.beforeEach(({}, info) => { test.skip(isPhone(info), 'needs a mouse') })
  const Y = 450
  const rivals = (page: Page) => agrees(page, RIVALS, ['Moonshot AI', 'MiniMax'], '#/compare/moonshot-ai-kimi/minimax')

  test('a question that scrolls under a still mouse does not replace a keyboard preview', async ({ page }) => {
    await home(page)
    await page.mouse.move(300, Y, { steps: 5 })
    await question(page, RIVALS).focus()
    await page.keyboard.press('Enter')
    for (const name of [ROBOTS, MOST, CHIPS]) { await slide(page, question(page, name), Y); await rivals(page) }
    await expect(question(page, RIVALS)).toBeFocused()
  })

  test('scrolling with the wheel does not open previews either', async ({ page }) => {
    await home(page)
    await page.mouse.move(300, Y, { steps: 5 })
    const before = await preview(page).locator('.words').innerText()
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 110); await page.waitForTimeout(200) }
    await expect(guided(page).locator('.choice:hover')).toHaveCount(1)
    expect(await preview(page).locator('.words').innerText()).toBe(before)
  })

  test('keyboard focus inside a preview survives scrolling and mouse movement', async ({ page }) => {
    await home(page)
    await page.mouse.move(300, Y, { steps: 5 })
    await question(page, RIVALS).focus()
    await page.keyboard.press('Enter')
    for (let i = 0; i < 25 && !(await use(page).evaluate((e) => e === document.activeElement)); i++) await tab(page)
    await expect(use(page)).toBeFocused()
    await slide(page, question(page, ROBOTS), Y)
    await expect(use(page)).toBeFocused()
    await rivals(page)
    await point(page, question(page, CHIPS))
    await page.waitForTimeout(300)
    await expect(use(page)).toBeFocused()
    await rivals(page)
    // A click is a decision, so it always wins.
    await question(page, CHIPS).click()
    await agrees(page, CHIPS, ['Cohere', 'Thinking Machines Lab'], '#/compare/cohere/thinking-machines-lab')
  })

  test('a nudge of the mouse is ignored after a key, a real movement previews again', async ({ page }) => {
    await home(page)
    await question(page, ROBOTS).scrollIntoViewIfNeeded()
    const b = (await question(page, ROBOTS).boundingBox())!, x = b.x + 100, y = b.y + 40
    await page.mouse.move(x, y, { steps: 5 })
    await question(page, RIVALS).focus()
    await page.keyboard.press('Enter')
    await page.mouse.move(x + 2, y + 1)
    await page.waitForTimeout(300)
    await rivals(page)
    await page.mouse.move(x + 60, y + 4, { steps: 5 })
    await agrees(page, ROBOTS, ['Nuro', 'Wayve'], '#/compare/nuro/wayve')
  })

  for (const where of ['.opening', '.guided'])
    test(`${where}: a name that scrolls under a still mouse does not take away a focused link`, async ({ page }) => {
      await home(page)
      const names = page.locator(`${where} .name`), link = page.locator(where).getByRole('link', { name: 'Read the evidence' })
      await page.mouse.move(300, 300, { steps: 3 })
      await names.first().focus()
      await page.keyboard.press('Enter')
      for (let i = 0; i < 25 && !(await link.evaluate((e) => e === document.activeElement)); i++) await tab(page)
      const chosen = await names.first().innerText(), href = (await link.getAttribute('href'))!
      const stays = async () => { await expect(link).toBeFocused(); await expect(link).toHaveAttribute('href', href); await expect(page.locator(`${where} .said`)).toContainText(chosen) }
      const other = names.nth(2), x = await other.evaluate((e) => { const b = e.getBoundingClientRect(); return b.left + b.width / 2 })
      await page.mouse.move(x, 300, { steps: 3 })
      await stays()
      await slide(page, other, 300)
      expect(await other.evaluate((e) => e.matches(':hover'))).toBe(true)
      await stays()
      await page.mouse.move(x + 12, 304, { steps: 4 })
      await stays()
      // Once the focus is elsewhere, pointing works again.
      await names.first().focus()
      await page.mouse.move(x - 12, 300, { steps: 4 })
      await expect(page.locator(`${where} .said`)).toContainText(await other.innerText())
    })
})

test('by touch: one question open at a time, the tapped one stays put, a second tap closes it', async ({ page }, info) => {
  test.skip(!isPhone(info), 'wide windows show the preview beside the list')
  await home(page)
  await expect(preview(page)).toHaveCount(0)
  await question(page, MOST).tap()
  await expect(preview(page)).toHaveCount(1)
  const last = question(page, ROBOTS)
  await last.scrollIntoViewIfNeeded()
  const before = (await last.boundingBox())!.y
  await last.tap()
  await expect(last).toHaveAttribute('aria-expanded', 'true')
  await expect(question(page, MOST)).toHaveAttribute('aria-expanded', 'false')
  await expect(preview(page)).toHaveCount(1)
  await page.waitForTimeout(200)
  expect(Math.abs((await last.boundingBox())!.y - before)).toBeLessThan(2)
  await last.tap()
  await expect(preview(page)).toHaveCount(0)
})

test('with reduced motion nothing fades, and the page jumps instead of gliding', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await home(page)
  await question(page, ROBOTS).click()
  await expect(preview(page)).toBeVisible()
  expect(await page.evaluate(() => [...document.querySelectorAll('main, main *')].filter((e) => { const s = getComputedStyle(e); return s.animationName !== 'none' || parseFloat(s.transitionDuration) > 0 }).length)).toBe(0)
  // Focus and the jump to the top happen in the same moment, so there is no glide in between.
  await page.evaluate(() => { document.querySelector('h1')!.addEventListener('focus', () => { (window as unknown as { at: number }).at = scrollY }) })
  await use(page).click()
  await expect(headline(page)).toBeFocused()
  expect(await page.evaluate(() => (window as unknown as { at: number }).at)).toBe(0)
})

test('the coverage section shows the counts of the data and says what they cannot', async ({ page }) => {
  const atlas = JSON.parse(readFileSync('public/data/atlas.json', 'utf8')), s = atlas.stats, investments = atlas.links.filter((l: { type: string }) => l.type === 'investment')
  await home(page)
  const section = page.getByRole('region', { name: /^What the index covers/ })
  await expect(section.locator('dd')).toHaveText([new Set(investments.map((l: { to: string }) => l.to)).size, new Set(investments.map((l: { from: string }) => l.from)).size, investments.flatMap((l: { evidence: number[] }) => l.evidence).length].map(String))
  await expect(section).toContainText(`all ${s.reviewed} matches: ${s.rejected} were rejected, 1 was a duplicate and ${s.kept} were kept`)
  await expect(section).toContainText('It doesn’t prove there was no investment')
  for (const row of await section.locator('ul li').all()) expect(await row.locator('i').count()).toBe(parseInt(await row.locator('b').innerText()))
  await section.getByRole('link', { name: 'Read the full method' }).click()
  await expect(headline(page)).toHaveText(/^About/)
  await expect(headline(page)).toBeFocused()
})

test('no line runs through the count, and names can be tapped one at a time', async ({ page }, info) => {
  await home(page)
  for (const name of [MOST, /^After OpenAI/, RIVALS, CHIPS, ROBOTS]) {
    await question(page, name).click()
    await expect(question(page, name)).toHaveAttribute(isPhone(info) ? 'aria-expanded' : 'aria-pressed', 'true')
    const { hit, gap, tall } = await preview(page).evaluate((el) => {
      const text = [...el.querySelectorAll('.count b, .count span')].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect() })
      const svg = el.querySelector('.drawing svg')!.getBoundingClientRect()
      const hit = [...el.querySelectorAll<SVGPathElement>('path.line, path.thin')].some((p) => { const n = p.getTotalLength(); for (let i = 0; i <= n; i += 2) { const q = p.getPointAtLength(i), x = q.x + svg.left, y = q.y + svg.top; if (text.some((r) => x > r.left - 4 && x < r.right + 4 && y > r.top + 3 && y < r.bottom - 3)) return true } return false })
      const names = [...el.querySelectorAll('.name')].map((e) => e.getBoundingClientRect())
      return { hit, gap: Math.min(99, ...names.slice(1).map((r, i) => r.top - names[i]!.bottom)), tall: Math.min(...names.map((r) => r.height)) }
    })
    expect(hit, String(name)).toBe(false)
    expect(gap, String(name)).toBeGreaterThanOrEqual(-0.5)
    expect(tall).toBeGreaterThanOrEqual(isPhone(info) ? 40 : 24)
  }
})

test('nothing below the headline overlaps or leaves the page, at any width', async ({ page }) => {
  for (const width of [320, 375, 768, 899, 900, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('about:blank')
    await home(page)
    for (const name of [CHIPS, MOST]) {
      await question(page, name).click()
      await expect(preview(page)).toBeVisible()
      const wrong = await page.evaluate(() => {
        const box = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect() }
        const all = [...document.querySelectorAll('.guided :is(.wording, .duo, .answer, .state, .words > *, .count b, .count span, .name, .only p, .all, .legend, .said, .take), main dl *, main h2, main h3, main .marks, main .marks + b')].map((e) => ({ is: e.textContent!.trim().slice(0, 30), e, r: e.matches('.marks + b') ? e.getBoundingClientRect() : box(e) })).filter((x) => x.r.width)
        return all.flatMap((a, i) => [...(a.r.left < 0 || a.r.right > innerWidth ? [`${a.is} leaves the page`] : []), ...all.slice(i + 1).filter((b) => !a.e.contains(b.e) && a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 14 && b.r.top < a.r.bottom - 14).map((b) => `${a.is} / ${b.is}`)])
      })
      expect(wrong, `${width}`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}`).toBeLessThanOrEqual(0)
    }
  }
})
