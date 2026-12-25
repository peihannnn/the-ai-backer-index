// A company's profile: the funding ledger, the evidence inside the page, and an address that keeps all of it.
import type { Page } from '@playwright/test'
import { expect, tab, test } from './base.ts'

const MARCH = 'openai/funding-round-closed-march-2026', FEBRUARY = '1ej6piwwimdhg'
const phone = (page: Page) => (page.viewportSize()?.width ?? 0) < 900
const claim = (page: Page) => page.locator('#claim')
const row = (page: Page, when: string) => page.locator('[data-round]').filter({ has: page.getByRole('heading', { name: when, exact: true }) })
const at = async (page: Page, to: string) => { await page.goto(`./#/company/${to}`); await expect(page.locator('main h1')).toBeVisible(); await expect(page.getByText('Opening the sources…')).toHaveCount(0) }
const investors = (page: Page) => page.locator('#tie-funded .list > li')

test('evidence stays closed until a name is chosen', async ({ page }) => {
  for (const id of ['openai', 'weride', 'duolingo', 'safe-superintelligence']) {
    await at(page, id)
    await expect(row(page, '').or(page.locator('[data-round]')).first()).toBeVisible()
    await expect(page.locator('.tie-proof')).toHaveCount(0)
    await expect(page.locator('main [aria-expanded="true"], main [aria-pressed="true"]')).toHaveCount(0)
  }
})

test('the ledger keeps size, valuation and each investor’s part apart', async ({ page }) => {
  await at(page, 'openai')
  const march = row(page, 'Mar 2026')
  await expect(march.locator('.size')).toHaveText(/^\$122B\s*Round size, committed capital$/)
  await expect(march.locator('.valued')).toHaveText(/^\$852B\s*Valuation, post-money$/)
  await expect(march.locator('.took li').filter({ hasText: 'Nvidia' })).toHaveText(/^Nvidia\s*\$30B \(committed\)$/)
  await expect(march).toContainText('Announced in February 2026 at $110B, $730B pre-money. The same round, counted once.')
  await expect(row(page, 'Oct 2025').locator('.size')).toHaveText('Size unavailable')
  await expect(page.locator('#funding-history')).toContainText('don’t add them up')
  await expect(page.getByRole('main')).not.toContainText(/undisclosed/i)
  await at(page, 'weride')
  await expect(row(page, 'Sep 2017')).toContainText('2 investors on record'); await expect(row(page, 'Sep 2017')).toContainText('Sinovation Ventures Unconfirmed in this round, and not counted.')
})

test('two events of one month each have a row, and a matching month puts nobody in a round', async ({ page }) => {
  await at(page, 'anthropic')
  const november = row(page, 'Nov 2026')
  await expect(november).toHaveCount(2)
  await expect(november.nth(0)).toContainText('IPO'); await expect(november.nth(0).locator('.size')).toHaveText(/^\$91\.6B\s*Raised$/); await expect(november.nth(0)).toContainText('No investors on record for these figures.')
  await expect(november.nth(1).locator('.size')).toHaveText(/^\$26B\s*Round size$/); await expect(november.nth(1)).toContainText('6 investors on record')
  // An address from before, with the evidence open in a round it was never shown to belong to, opens the same record in the list.
  await at(page, 'moonshot-ai-kimi/alibaba/funded?type=investment&from=alibaba&record=1nwxeyl3fb8nc&under=figure-2026-03-31')
  await expect(page.locator('#tie-funded #claim')).toBeVisible(); await expect(page.locator('.tie-proof')).toContainText('Alibaba acquired 36% stake')
})

test('a round paid in stages is one row, and a valuation from elsewhere links to where it is from', async ({ page }) => {
  await at(page, 'openai')
  await expect(row(page, 'Aug 2025')).toHaveCount(0)
  const march = row(page, 'Mar 2025')
  await expect(march.locator('.size')).toHaveText(/^\$40B\s*Round size, announced$/); await expect(march).toContainText('Reported in stages: $10B in March 2025 and $8.3B in August 2025. Parts of the same round, counted once.')
  await at(page, 'openai?round=figure-2025-08-01'); await expect(page.getByText('The round in this link is no longer in our data')).toHaveCount(0); await expect(row(page, 'Mar 2025')).toHaveClass(/chosen/)
  await at(page, 'mistral-ai')
  await expect(row(page, 'Jun 2023').locator('.valued')).toHaveText(/^\$260M\s*Valuation, from another source$/); await expect(row(page, 'Jun 2023').getByRole('link', { name: 'from another source' })).toHaveAttribute('href', /techcrunch/)
  await expect(page.getByText(/more records? mentions? an investment/)).toHaveCount(0)
})

test('evidence opens under the round it was chosen in, and a refresh keeps company, round and record', async ({ page }) => {
  await at(page, 'openai')
  await row(page, 'Mar 2026').locator('[data-id="nvidia"]').click()
  await expect(claim(page)).toHaveText('Nvidia invested in OpenAI'); await expect(claim(page)).toBeFocused(); await expect(claim(page)).toBeInViewport()
  await page.getByRole('button', { name: 'Feb 2026', exact: true }).click()
  const check = async () => {
    await expect(row(page, 'Mar 2026').locator('.tie-proof dl')).toHaveText(/February 2026\s*Announced.*\$30B\s*committed.*\$110B\s*announced.*\$730B\s*pre-money/s)
    await expect(page.getByRole('button', { name: 'Feb 2026', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(claim(page)).toBeInViewport()
  }
  await check()
  const address = page.url()
  expect(address).toContain(`record=${FEBRUARY}`); expect(address).toContain(`under=${encodeURIComponent(MARCH)}`)
  await page.reload(); await check(); expect(page.url()).toBe(address)
  // The same address sent to someone who starts from nothing.
  await page.goto('about:blank'); await page.goto(address); await check()
})

test('Back and Forward walk through evidence and highlight, and the focus follows', async ({ page }) => {
  await at(page, 'openai')
  const seven = row(page, 'Oct 2024'), name = seven.locator('[data-id="softbank"]')
  await name.click(); await expect(claim(page)).toHaveText('SoftBank invested in OpenAI')
  const open = page.url()
  await page.getByRole('button', { name: /^Close/ }).click(); await expect(claim(page)).toHaveCount(0); await expect(name).toBeFocused()
  await seven.locator('.light').click(); await expect(page.locator('.lamp')).toContainText('3 investors highlighted')
  const lit = page.url()
  await page.goBack(); await expect(page.locator('.lamp')).not.toContainText('highlighted'); await expect(claim(page)).toHaveCount(0)
  await page.goBack(); await expect(claim(page)).toHaveText('SoftBank invested in OpenAI'); await expect(claim(page)).toBeFocused(); expect(page.url()).toBe(open)
  await page.goBack(); await expect(claim(page)).toHaveCount(0); await expect(name).toBeFocused(); expect(page.url()).toMatch(/#\/company\/openai$/)
  await page.goForward(); await expect(seven.locator('#claim')).toBeVisible()
  await page.goForward(); await page.goForward(); await expect(page.locator('.lamp')).toContainText('3 investors highlighted'); expect(page.url()).toBe(lit)
})

test('a highlighted round marks its investors everywhere, puts them first, and can be cleared', async ({ page }) => {
  await at(page, 'openai')
  const light = row(page, 'Oct 2024').locator('.light')
  await light.focus(); await page.keyboard.press('Enter')
  await expect(light).toHaveAttribute('aria-pressed', 'true'); await expect(light).toBeFocused()
  await expect(investors(page).locator('.name')).toHaveText([/Microsoft/, /SoftBank/, /Nvidia/, ...Array(phone(page) ? 2 : 7).fill(/./)])
  await expect(page.locator('#tie-funded .in')).toHaveCount(3); await expect(page.locator('#tie-funded .now')).toHaveText('3 of 28 are on record in the Oct 2024 round, listed first.')
  await expect(page.locator('#tie-funded .out').first()).toContainText('Not on record in this round')
  // Someone chosen from the list opens with the record of that round, and the highlight stays through a refresh.
  await page.locator('#tie-funded [data-id="nvidia"]').click()
  await expect(page.locator('#tie-funded .tie-proof dl')).toContainText('$6.6B')
  await page.reload()
  await expect(page.locator('#tie-funded .tie-proof dl')).toContainText('$6.6B'); await expect(page.locator('#tie-funded .in')).toHaveCount(3)
  await page.keyboard.press('Escape'); await expect(claim(page)).toHaveCount(0); await expect(page.locator('#tie-funded .in')).toHaveCount(3)
  await page.locator('.lamp').getByRole('button', { name: 'Clear' }).click()
  await expect(page.locator('.hit, .in, .out')).toHaveCount(0); await expect(light).toBeFocused(); await expect(page).toHaveURL(/#\/company\/openai$/)
})

test('a shared address opens at once: in the list, one tie among several, a whole list, or an unconfirmed record', async ({ page }) => {
  await at(page, 'openai/nvidia/business'); await expect(claim(page)).toHaveText('Nvidia partnered with OpenAI'); await expect(claim(page)).toBeInViewport(); await expect(page.locator('#tie-business .tie-proof')).toHaveCount(1)
  await at(page, 'openai/nvidia'); await expect(claim(page)).toHaveText('Nvidia invested in OpenAI')
  await at(page, 'openai/investors'); await expect(investors(page)).toHaveCount(28); await expect(page.locator('#name-funded')).toBeInViewport()
  await at(page, 'nvidia/backs'); await expect(page.locator('#tie-backs .list > li')).toHaveCount(22); await expect(page.locator('#name-backs')).toBeInViewport()
  await at(page, 'weride'); await row(page, 'Sep 2017').locator('[data-id="sinovation-ventures"]').click()
  await expect(claim(page)).toHaveText('Unconfirmed investment by Sinovation Ventures in WeRide')
  await page.reload(); await expect(row(page, 'Sep 2017').locator('#claim')).toHaveText('Unconfirmed investment by Sinovation Ventures in WeRide'); await expect(page.locator('.tie-proof dl')).not.toContainText('contribution')
})

test('a record or a round that is gone is said to be gone, never swapped in silence', async ({ page }) => {
  await at(page, 'openai/nvidia/funded?type=investment&from=nvidia&record=gone')
  await expect(page.locator('.tie-proof')).toContainText('The record in this link is no longer in our data.')
  await at(page, 'openai?round=gone'); await expect(page.getByText('The round in this link is no longer in our data')).toBeVisible()
  await at(page, 'openai/duolingo'); await expect(page.getByText('No record found between OpenAI and Duolingo')).toBeVisible()
})

test('a qualification stands beside the sentence it is about', async ({ page }) => {
  await at(page, 'weride/nvidia/funded')
  const quote = page.locator('.tie-proof blockquote'), note = page.locator('.tie-proof [role="note"]')
  await expect(quote).toContainText('led by Qiming Venture Partners, Sinovation Ventures, Nvidia and others')
  await expect(note).toContainText('This sentence also names Sinovation Ventures. We couldn’t confirm that part, so it isn’t counted.')
  const [q, n] = [(await quote.boundingBox())!, (await note.boundingBox())!]
  if (phone(page)) { expect(n.y - (q.y + q.height)).toBeGreaterThanOrEqual(0); expect(n.y - (q.y + q.height)).toBeLessThan(24) } else { expect(n.x).toBeGreaterThan(q.x + q.width); expect(Math.abs(n.y - q.y)).toBeLessThan(8) }
})

test('no records, one round, many rounds and an investor each say what we have', async ({ page }) => {
  await at(page, 'safe-superintelligence'); await expect(page.locator('[data-round]')).toHaveCount(1)
  await at(page, 'harvey'); expect(await page.locator('[data-round]').count()).toBeGreaterThan(5)
  await at(page, 'github'); await expect(page.locator('main h1')).toHaveText('GitHub')
  await at(page, 'sequoia-capital'); await expect(page.locator('#funding-history')).toHaveCount(0); await expect(page.locator('.facts')).toContainText('it invested in')
  const bare = await page.evaluate(async () => { const d = await (await fetch('./data/atlas.json')).json(); const tied = new Set(d.links.flatMap((l: { from: string; to: string }) => [l.from, l.to])), paid = new Set(d.links.filter((l: { type: string }) => l.type === 'investment').map((l: { to: string }) => l.to)); const ok = (c: { id: string; group: string }) => c.group !== 'Investors' && !paid.has(c.id) && !d.series[c.id] && !d.rounds[c.id]; return [d.companies.find((c: { id: string; group: string }) => ok(c) && tied.has(c.id))?.id, d.companies.find((c: { id: string; group: string }) => ok(c) && !tied.has(c.id))?.id] })
  for (const id of bare.filter(Boolean)) { await at(page, id); await expect(page.getByText('We have no funding round on record for')).toBeVisible(); await expect(page.getByText('not proof that it raised nothing')).toBeVisible(); await expect(page.locator('[data-round]')).toHaveCount(0) }
})

test('everything can be reached and closed with the keyboard, and nothing focused is hidden', async ({ page }) => {
  await at(page, 'duolingo')
  const first = page.locator('[data-round] [data-id]').first()
  await first.focus(); await page.keyboard.press('Enter'); await expect(claim(page)).toBeFocused()
  for (let i = 0; i < 14; i++) {
    await tab(page)
    const seen = await page.evaluate(() => { const e = document.activeElement!, r = e.getBoundingClientRect(); if (!e.closest('main') || e.closest('.jumps')) return true; const p = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 12)); return !!p && (e.contains(p) || p.contains(e)) })
    expect(seen, await page.evaluate(() => document.activeElement!.textContent)).toBe(true)
  }
  await page.keyboard.press('Escape'); await expect(claim(page)).toHaveCount(0); await expect(page).toHaveURL(/#\/company\/duolingo$/)
})

test('a screen reader hears a whole row: the name, the date, the round and the amount', async ({ page }) => {
  await at(page, 'openai')
  await expect(page.locator('#tie-funded [data-id="softbank"]')).toHaveAccessibleName(/^SoftBank Mar 2026, Closed \$30B \(committed; since completed\)$/)
  await expect(page.locator('#tie-funded [data-id="microsoft"]')).toHaveAccessibleName(/^Microsoft Mar 2026, Closed Amount unavailable$/)
  await row(page, 'Oct 2024').locator('.light').click()
  await expect(page.locator('#tie-funded [data-id="microsoft"]')).toHaveAccessibleName(/^Microsoft Oct 2024/)
  await expect(page.locator('#tie-funded .out button').first()).toHaveAccessibleName(/Not on record in this round$/)
})

test('moving to a section does not animate when motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await at(page, 'openai')
  await page.locator('.jumps a', { hasText: 'Investors' }).click()
  await expect(page.locator('#tie-funded')).toBeFocused()
  expect(await page.locator('#tie-funded').evaluate((e) => { const top = e.getBoundingClientRect().top; return top > 60 && top < 140 })).toBe(true)
})

test('the lists open step by step, and keep the chosen company', async ({ page }) => {
  await at(page, 'openai')
  const n = phone(page) ? 5 : 10
  await expect(investors(page)).toHaveCount(n)
  await page.locator('#tie-funded .steps button').first().click(); await expect(investors(page)).toHaveCount(2 * n); await expect(investors(page).nth(n).locator('button')).toBeFocused()
  await page.locator('#tie-funded').getByRole('button', { name: /^Show (all 28|8 more)$/ }).click(); await expect(investors(page)).toHaveCount(28)
  await investors(page).last().locator('button').click(); await expect(claim(page)).toBeVisible()
  await page.reload(); await expect(claim(page)).toBeInViewport(); await expect(investors(page)).toHaveCount(n + 1)
})

test('Explore and the profile open the same record in each other', async ({ page }) => {
  await page.goto(`./#/sea/openai/nvidia?type=investment&from=nvidia&record=${FEBRUARY}&filter=funded`)
  await page.getByRole('link', { name: 'View in profile' }).click()
  await expect(page.locator('.tie-proof dl')).toContainText('$110B')
  await page.getByRole('link', { name: 'See this on Explore' }).click()
  await expect(page.locator('.inspector .when')).toHaveText(/February 2026\s*Announced/)
  await page.goBack(); await expect(page.locator('.tie-proof dl')).toContainText('$110B'); await expect(claim(page)).toBeInViewport()
})

for (const [width, height] of [[320, 568], [375, 667], [768, 1024], [1000, 700], [1100, 800], [1440, 900], [1920, 1080]] as const)
  test(`at ${width}px nothing is cut, overlaps or is too small to tap, also with the longest names`, async ({ page }, info) => {
    test.skip((info.project.name === 'phone') !== width < 900, 'the other project’s widths')
    await page.setViewportSize({ width, height })
    for (const to of ['openai', `openai/amazon/funded?type=investment&from=amazon&under=${encodeURIComponent(MARCH)}&round=${encodeURIComponent(MARCH)}`, 'weride/nvidia/funded', 'mistral-ai', 'duolingo', 'safe-superintelligence', 'harvey', 'institutional-venture-partners', 'jpmorganchase', 'andreessen-horowitz']) {
      await at(page, to)
      const bad = await page.evaluate((small) => {
        const root = document.documentElement, out: string[] = [], shown = (e: Element) => e.getClientRects().length > 0
        if (root.scrollWidth > root.clientWidth) out.push(`sideways ${root.scrollWidth}`)
        const type = [...document.querySelectorAll('main *')].filter((e) => shown(e) && !e.closest('.trend, .sr, summary') && !e.querySelector('.sr') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
        for (const e of type) { const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); if ((q.right > root.clientWidth + 1 || q.left < -1) && !e.closest('.jumps nav')) out.push(`cut: ${e.textContent!.slice(0, 30)}`); if (parseFloat(getComputedStyle(e).fontSize) < 14) out.push(`small type: ${e.textContent!.slice(0, 30)}`) }
        // Two pieces of text in one row of the ledger or of a list never touch.
        for (const line of document.querySelectorAll('[data-round], .list > li > button, .head, .jumps, .lid')) {
          const cells = [...line.querySelectorAll('h1, h3, b, i, small, .size span, .valued span, .own, .role, .acts a, .place, .light, .lamp p, .lamp button, .lid button')].filter((e) => shown(e) && !e.closest('.jumps nav') && !(line.matches('[data-round]') && e.closest('.under')) && e.textContent!.trim()).map((e) => { const r = document.createRange(); r.selectNodeContents(e.querySelector('.sr') ? e.firstChild! : e); return { e, r: r.getBoundingClientRect() } })
          cells.forEach((a, i) => cells.slice(i + 1).forEach((b) => { if (!a.e.contains(b.e) && !b.e.contains(a.e) && a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 5 && b.r.top < a.r.bottom - 5) out.push(`${a.e.textContent!.slice(0, 20)} on ${b.e.textContent!.slice(0, 20)}`) }))
        }
        for (const e of document.querySelectorAll('main a')) if (shown(e) && e.getBoundingClientRect().height < (small && e.matches('.took a, .valued a, .facts a, .value a') ? 43.5 : 23.5)) out.push(`small link: ${e.textContent!.slice(0, 30)} ${e.getBoundingClientRect().height}`)
        if (small) for (const e of document.querySelectorAll('main button, .jumps a, .acts a, .onward a, .sources a')) if (shown(e) && e.getBoundingClientRect().height < 43.5) out.push(`tap: ${e.textContent!.slice(0, 30)} ${e.getBoundingClientRect().height}`)
        return out
      }, width < 900)
      expect(bad, `${to} at ${width}`).toEqual([])
    }
  })
