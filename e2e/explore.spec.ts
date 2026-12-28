// Explore's map: names and lines, what the numbers say, and what the address remembers.
import type { Page, TestInfo } from '@playwright/test'
import { expect, openTie, test } from './base.ts'

const isPhone = (info: TestInfo) => info.project.name === 'phone'
const strip = (page: Page) => page.locator('.strip'), field = (page: Page) => page.locator('.field')
const investors = (page: Page) => page.locator('[data-group="funded"] li button'), name = (page: Page, key: string) => page.locator(`[data-key="${key}"]`)
const settled = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

for (const [id, says, sum] of [['openai', '57 unique companies · 7 appear in multiple groups.', 64], ['weride', '4 unique companies · 1 appears in multiple groups.', 5], ['safe-superintelligence', '5 unique companies', 0], ['duolingo', '3 unique companies', 0]] as const)
  test(`${id}: the count is short, and explains itself when asked`, async ({ page }) => {
    await page.goto(`./#/sea/${id}`)
    const counts = page.locator('.counts')
    await expect(counts).toContainText(says)
    if (!sum) return expect(counts.locator('summary')).toHaveCount(0)
    await expect(counts.locator('dl')).toBeHidden()
    await counts.locator('summary').focus(); await page.keyboard.press('Enter')
    await expect(counts).toContainText(`the groups add up to ${sum}`)
    await expect(counts.locator('dl')).toContainText(id === 'openai' ? 'Microsoft, SoftBank, Nvidia, Amazon, MGX' : 'one confirmed investment, and one we could not confirm')
  })

test('a list opens in steps, and keeps the choice, the focus and the place on the page', async ({ page }, info) => {
  const [start, step] = isPhone(info) ? [5, 5] : [10, 10]
  await page.goto('./#/sea/openai/microsoft?type=investment&from=microsoft&look=1')
  await expect(investors(page)).toHaveCount(start)
  const more = page.locator('[data-group="funded"] .further button').first()
  await more.scrollIntoViewIfNeeded(); await more.focus(); await settled(page)
  const y = await page.evaluate(() => scrollY)
  await page.keyboard.press('Enter')
  await expect(investors(page)).toHaveCount(start + step)
  await expect(more).toBeFocused()
  await settled(page)
  expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(2)
  await expect(name(page, 'funded/microsoft')).toHaveAttribute('aria-pressed', 'true')
  while (await more.innerText() !== 'Show fewer') await page.keyboard.press('Enter')
  await expect(investors(page)).toHaveCount(28)
  // Going to the list and back does not close it again.
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await expect(page.locator('.list li')).toHaveCount(57)
  await page.getByRole('button', { name: 'Map', exact: true }).click()
  await expect(investors(page)).toHaveCount(28)
  await expect(name(page, 'funded/microsoft')).toHaveAttribute('aria-pressed', 'true')
  await more.click()
  await expect(investors(page)).toHaveCount(start)
  await page.getByRole('button', { name: 'List all 28 investors' }).click()
  await expect(page).toHaveURL(/filter=funded.*view=list/)
})

test('a row of the list opens its evidence, and closing goes back to the row', async ({ page }) => {
  for (const [address, id, says] of [['openai?view=list', 'amd', /AMD/], ['openai?filter=funded&view=list', 'amazon', /^Amazon invested in OpenAI$/]] as const) {
    await page.goto(`./#/sea/${address}`)
    const row = page.locator(`.list [data-id="${id}"]`)
    await row.click()
    await expect(page.locator('#claim')).toHaveText(says)
    await expect(page.locator('#claim')).toBeFocused()
    await expect(page).toHaveURL(new RegExp(`sea/openai/${id}\\?.*view=list$`))
    await page.keyboard.press('Escape')
    await expect(page.locator('.inspector')).toHaveCount(0)
    await expect(row).toBeFocused()
  }
})

test('a shared choice from far down a list is on the map', async ({ page }, info) => {
  await page.goto('./#/sea/openai/sound-ventures')
  if (isPhone(info)) await page.keyboard.press('Escape')
  await expect(name(page, 'funded/sound-ventures')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.funded .amount')).toHaveText(isPhone(info) ? '6 of 28 shown' : '11 of 28 shown')
})

test('what is drawn is never passed off as everything', async ({ page }) => {
  await page.goto('./#/sea/openai/microsoft?type=investment&from=microsoft&look=1')
  await expect(strip(page)).toContainText('20 other recorded connections')
  await page.locator('.toggle').click()
  await expect(strip(page)).toContainText('These are the connections in our sources. There may be others.')
  await expect(strip(page)).toContainText('13 more companies have no recorded tie to OpenAI')
  // One that is not drawn can be added, and the page goes to it.
  await strip(page).locator('li', { hasText: 'add to the map' }).filter({ hasText: 'Databricks' }).getByRole('button').click()
  const added = page.locator('.field [data-id="databricks"]').first()
  await expect(added).toBeFocused(); await expect(added).toBeInViewport({ ratio: 1 })
  await expect(name(page, 'funded/microsoft')).toHaveAttribute('aria-pressed', 'true')
})

test('no records is a gap in our sources, never proof', async ({ page }) => {
  await page.goto('./#/sea/safe-superintelligence')
  await expect(page.locator('.absent')).toContainText('That is a gap in our sources, not proof that there are none')
  await page.goto('./#/sea/openai/duolingo?look=1')
  await expect(page.locator('.lost')).toContainText('No record found between OpenAI and Duolingo')
})

test('the evidence, then the lit line, then nothing: each is one step, and each has an address', async ({ page, context }, info) => {
  await page.goto('./#/sea/openai')
  await openTie(page, 'nvidia')
  await expect(page.locator('#claim')).toBeFocused()
  await page.locator('.pick button', { hasText: 'Oct 2024' }).click()
  await expect(page.locator('.when')).toContainText('October 2024')
  const reading = page.url()
  expect(reading).not.toContain('look=')
  await page.getByRole('button', { name: 'Close this relationship' }).click()
  await expect(page).toHaveURL(/look=1/)
  const lit = page.url()
  expect(new URL(lit.replace('#', '')).searchParams.get('record')).toBe(new URL(reading.replace('#', '')).searchParams.get('record'))
  await expect(name(page, 'funded/nvidia')).toHaveAttribute('aria-pressed', 'true')
  await expect(strip(page)).toContainText('Oct 2024')
  // The same in a new window, and after a refresh: the chosen record, with the evidence closed.
  const fresh = await context.newPage(); await fresh.goto(lit)
  await expect(strip(fresh)).toContainText('Oct 2024'); await expect(fresh.locator('.inspector')).toHaveCount(0)
  await fresh.reload(); await expect(strip(fresh)).toContainText('Nvidia invested in OpenAI')
  await fresh.goto(reading); await expect(fresh.locator('.when')).toContainText('October 2024')
  // Back opens it again, Forward closes it, and Clear lets go.
  await page.goBack(); await expect(page.locator('.when')).toContainText('October 2024')
  await page.goForward(); await expect(page.locator('.inspector')).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear the choice' }).click()
  await expect(page).toHaveURL(/#\/sea\/openai$/)
  await expect(page.locator('.field [aria-pressed="true"]')).toHaveCount(0)
  if (isPhone(info)) await expect(strip(page)).toHaveCount(0)
})

test('the filter, the question and the view are in the address too', async ({ page }) => {
  await page.goto('./#/sea/openai?filter=funded&also=works')
  await expect(page.locator('.total')).toContainText('5 recorded investors that also work with OpenAI')
  await expect(investors(page)).toHaveCount(5)
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await expect(page).toHaveURL(/filter=funded&also=works&view=list$/)
  await page.reload()
  await expect(page.locator('.table .tr:not(.th)')).toHaveCount(5)
  await page.goBack()
  await expect(investors(page)).toHaveCount(5)
})

test('another filter keeps the chosen company if it has a place there', async ({ page }, info) => {
  const show = (id: string, label: string) => (isPhone(info) ? page.locator('.which select').selectOption(id) : page.locator('.filters button', { hasText: label }).click())
  await page.goto('./#/sea/openai/nvidia?type=investment&from=nvidia&look=1')
  await show('business', 'Business')
  await expect(name(page, 'business/nvidia')).toHaveAttribute('aria-pressed', 'true')
  await expect(strip(page)).toContainText('Nvidia partnered with OpenAI')
  await show('backs', 'Invested in')
  await expect(page).toHaveURL(/#\/sea\/openai\?filter=backs$/)
})

test('on a phone the strip folds away without losing the choice', async ({ page }, info) => {
  test.skip(!isPhone(info), 'a wide window has room for the strip')
  await page.goto('./#/sea/openai')
  await name(page, 'funded/nvidia').tap()
  await expect(strip(page)).toContainText('Nvidia invested in OpenAI')
  const tall = (await strip(page).boundingBox())!.height, address = page.url()
  const hide = page.getByRole('button', { name: 'Hide details' })
  await hide.tap()
  const unfold = page.getByRole('button', { name: 'Show details' })
  await expect(unfold).toHaveAttribute('aria-expanded', 'false')
  expect((await strip(page).boundingBox())!.height).toBeLessThan(Math.min(64, tall / 2))
  // Still chosen, still named, still lit, at the same address.
  expect(page.url()).toBe(address)
  await expect(name(page, 'funded/nvidia')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.field g.lit')).toHaveCount(1)
  await expect(strip(page)).toContainText('Nvidia invested in OpenAI')
  // The longest names, on the smallest phone: nothing runs under the buttons.
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('./#/sea/andreessen-horowitz/safe-superintelligence?look=1')
  await expect(strip(page)).toContainText('Safe Superintelligence')
  const [words, corner] = await Promise.all([strip(page).locator('.claim').boundingBox(), strip(page).locator('.corner').boundingBox()])
  expect(words!.x + words!.width).toBeLessThanOrEqual(corner!.x)
  expect(await strip(page).locator('.claim span:not(.sr)').evaluateAll((l) => l.every((e) => e.scrollWidth <= e.clientWidth || getComputedStyle(e).display === 'inline'))).toBe(true)
  await page.setViewportSize({ width: 375, height: 667 }); await page.goBack()
  await expect(name(page, 'funded/nvidia')).toHaveAttribute('aria-pressed', 'true')
  for (const b of await strip(page).getByRole('button').all()) { const box = (await b.boundingBox())!; expect(box.height).toBeGreaterThanOrEqual(44) }
  // The map can be used while it is folded, by touch and by keyboard.
  await page.locator('[data-group="funded"] .further button').first().tap()
  await expect(investors(page)).toHaveCount(10)
  await expect(unfold).toBeVisible()
  await unfold.focus(); await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Hide details' })).toBeFocused()
  await expect(page.getByRole('button', { name: 'Read the evidence' })).toBeVisible()
  // Another name opens it again: there is something new to read.
  await page.getByRole('button', { name: 'Hide details' }).tap()
  await name(page, 'funded/microsoft').tap()
  await expect(page.getByRole('button', { name: 'Read the evidence' })).toBeVisible()
})

test('on a phone the page is where you left it, however the evidence was closed', async ({ page }, info) => {
  test.skip(!isPhone(info), 'a wide window shows both at once')
  await page.goto('./#/sea/openai')
  await name(page, 'backs/figure-ai').tap()
  await expect(strip(page)).toBeVisible(); await settled(page)
  const y = await page.evaluate(() => scrollY)
  expect(y).toBeGreaterThan(50)
  for (const leave of [() => page.getByRole('button', { name: 'Close this relationship' }).tap(), () => page.keyboard.press('Escape'), () => page.goBack()]) {
    await page.getByRole('button', { name: 'Read the evidence' }).tap()
    await expect(page.locator('#claim')).toBeInViewport()
    await leave()
    await expect(page.locator('.inspector')).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(y)
  }
})

test('the whole map works from the keyboard: one stop for Tab, arrows inside it', async ({ page }, info) => {
  test.skip(isPhone(info), 'the same code, tried once')
  await page.goto('./#/sea/openai')
  await expect(field(page).locator('[data-node][tabindex="0"]')).toHaveCount(1)
  const first = name(page, 'funded/microsoft')
  await first.focus(); await page.keyboard.press('ArrowDown')
  await expect(name(page, 'funded/softbank')).toBeFocused()
  await expect(strip(page)).toContainText('SoftBank has')
  // The keyboard leads in dark ink. Rust is only for what is chosen.
  await expect(field(page).locator('g.near')).toHaveCount(1); await expect(field(page).locator('g.lit')).toHaveCount(0)
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.field :focus')).toHaveAttribute('data-key', /^(backs|business|other)\//)
  await first.focus(); await page.keyboard.press('Enter')
  await expect(page.locator('#claim')).toBeFocused()
  await expect(field(page).locator('g.lit')).toHaveCount(1)
})

test('the companies you came through are a way back', async ({ page }) => {
  await page.goto('./#/sea/openai')
  const trail = page.getByRole('navigation', { name: 'Companies you came through' })
  await expect(trail).toHaveCount(0)
  await page.goto('./#/sea/nvidia'); await page.goto('./#/sea/weride')
  await expect(trail).toHaveText(/OpenAI\s*›\s*Nvidia\s*›\s*WeRide/)
  await trail.getByRole('link', { name: 'OpenAI' }).click()
  await expect(page).toHaveURL(/#\/sea\/openai$/)
  await expect(trail).toHaveCount(0)
})

// Every line is drawn from where the names are, so this asks the page itself, at many widths and with long and short lists.
/** Lines between two names that run through a word. */
const crossings = (page: Page) => page.evaluate(() => {
  const stage = document.querySelector('.field')!, words: [string, DOMRect][] = [], hits = new Set<string>()
  for (const e of stage.querySelectorAll('li button, small, h2, .company span, .further > *')) { const r = document.createRange(); r.selectNodeContents(e); for (const q of r.getClientRects()) if (q.width > 2) words.push([e.textContent!.trim(), q]) }
  const lines = stage.querySelectorAll<SVGPathElement>('g:is(.quiet, .ink) .wire:not(.gap)')
  for (const p of lines) { const m = p.getScreenCTM()!, long = p.getTotalLength(); for (let i = 0; i <= long; i += 3) { const { x, y } = p.getPointAtLength(i); for (const [text, b] of words) if (x + m.e > b.left + 1 && x + m.e < b.right - 1 && y + m.f > b.top + 4 && y + m.f < b.bottom - 4) hits.add(text) } }
  return { lines: lines.length, hits: [...hits] }
})
for (const id of ['openai', 'anthropic', 'nvidia', 'weride', 'safe-superintelligence', 'duolingo'])
  test(`${id}: no line runs through a name, and nothing is wider than the screen`, async ({ page }, info) => {
    test.setTimeout(60_000)
    let lines = 0
    for (const [width, height] of isPhone(info) ? [[390, 844], [320, 568]] as const : [[1440, 900], [1024, 768]] as const) {
      await page.setViewportSize({ width, height }); await page.goto(`./#/sea/${id}`)
      await expect(field(page).locator('.wire').first()).toBeAttached(); await settled(page); await settled(page)
      expect(await wide(page), `${width}`).toBe(0)
      const cut = await field(page).locator('li button, small, .company span, h2').evaluateAll((l) => l.filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > document.documentElement.clientWidth }).map((e) => e.textContent))
      expect(cut).toEqual([])
      for (const key of (await field(page).locator('[data-key]').evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.key!))).slice(0, 16)) {
        // Focus by script, after a key, shows a name's own lines without choosing it.
        await page.keyboard.press('ArrowDown'); await name(page, key).evaluate((e: HTMLElement) => e.focus({ preventScroll: true }))
        await expect(name(page, key)).toHaveClass(/near/); await settled(page)
        const found = await crossings(page); lines += found.lines
        expect(found.hits, `${key} at ${width}`).toEqual([])
      }
    }
    if (['openai', 'nvidia'].includes(id)) expect(lines).toBeGreaterThan(20)
  })

test('every name hangs from a line that reaches the company, also in several columns', async ({ page }, info) => {
  test.skip(isPhone(info), 'a phone has one column')
  for (const width of [1440, 1024]) {
    await page.setViewportSize({ width, height: 900 }); await page.goto('./#/sea/openai?filter=business')
    await expect(name(page, 'business/amd')).toBeVisible(); await settled(page); await settled(page)
    // Where each name's branch begins, some longer line passes by.
    const loose = await field(page).evaluate((f) => {
      const all = [...f.querySelectorAll<SVGPathElement>('.wire:not(.gap)')].map((p) => ({ long: p.getTotalLength(), at: (d: number) => p.getPointAtLength(d) })), stems = all.filter((p) => p.long > 100), near = (x: number, y: number) => stems.some((p) => { for (let d = 0; d <= p.long; d += 2) { const q = p.at(d); if (Math.hypot(q.x - x, q.y - y) < 4) return true } return false })
      return all.filter((p) => p.long <= 100 && !near(p.at(0).x, p.at(0).y)).length
    })
    expect(loose, `${width}`).toBe(0)
  }
})

test('an unconfirmed investment looks different, and never counts as an investor', async ({ page }) => {
  await page.goto('./#/sea/weride')
  await expect(page.locator('[data-group="funded"] h2')).toHaveText(/^3\s*Funded by$/)
  await expect(field(page).locator('g.unconfirmed')).toHaveCount(1)
  await expect(name(page, 'other/sinovation-ventures').locator('..')).toContainText('unconfirmed investor in one round, confirmed in another')
  await expect(name(page, 'funded/sinovation-ventures')).toHaveAccessibleName(/^Sinovation Ventures invested in WeRide/)
  await expect(page.getByRole('list', { name: 'What the lines mean' })).toContainText('Unconfirmed, not counted as an investment')
})

test('every control on a phone is at least 44 pixels high', async ({ page }, info) => {
  test.skip(!isPhone(info), 'fingers')
  await page.goto('./#/sea/openai/microsoft?type=investment&from=microsoft&look=1')
  await page.locator('.toggle').tap()
  await expect(strip(page).locator('.all')).toBeVisible()
  const low = await page.locator('main :is(button, select, a, summary)').evaluateAll((l) => l.filter((e) => e.getClientRects().length && !e.closest('.all p')).map((e) => [e.textContent!.trim().slice(0, 24), e.getBoundingClientRect().height] as const).filter(([, h]) => h < 43.5))
  expect(low).toEqual([])
})

test('someone who asked for less motion gets none', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/sea/openai')
  await expect(field(page).locator('g').first()).toHaveCSS('transition-duration', '0s')
  await expect(name(page, 'funded/microsoft')).toHaveCSS('transition-duration', '0s')
})
