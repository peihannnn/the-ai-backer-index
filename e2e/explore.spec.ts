// Explore: one company in the middle, every company it is tied to around it, and the evidence for each.
import type { Page, TestInfo } from '@playwright/test'
import { expect, openTie, test } from './base.ts'

const isPhone = (info: TestInfo) => info.project.name === 'phone'
const stars = (page: Page) => page.locator('.e-star'), star = (page: Page, key: string) => page.locator(`main [data-key="${key}"]`)
const title = (page: Page) => page.locator('#evidence-title'), says = (page: Page) => page.locator('.e-say'), kind = (page: Page, name: string) => page.locator('.e-kinds button', { hasText: name })

for (const [id, all, drawn] of [['openai', 57, 64], ['anthropic', 66, 70], ['weride', 4, 5], ['duolingo', 3, 3]] as const)
  test(`${id}: every tie has a star and a line in the list, and the count says why there are more stars than companies`, async ({ page }) => {
    await page.goto(`./#/sea/${id}`)
    await expect(kind(page, 'All ties')).toContainText(`${all}`)
    await expect(stars(page)).toHaveCount(drawn); await expect(page.locator('.e-list button')).toHaveCount(drawn)
    if (drawn > all) await expect(says(page)).toContainText(drawn - all === 1 ? 'One star more' : `${drawn - all} stars more`); else await expect(says(page)).not.toContainText('more, because')
  })

test('a star opens its evidence, closing returns to it, and Back opens it again', async ({ page }) => {
  await page.goto('./#/sea/openai?filter=funded')
  await openTie(page, 'nvidia')
  await expect(title(page)).toHaveText('Nvidia'); await expect(title(page)).toBeFocused()
  await expect(page.locator('.e-panel')).toContainText('Nvidia invested in OpenAI'); await expect(page.locator('.e-panel .k-cite a').first()).toHaveAttribute('href', /^https:/)
  await expect(page).toHaveURL(/sea\/openai\/nvidia\?type=investment&from=nvidia&filter=funded$/)
  await page.keyboard.press('Escape')
  await expect(title(page)).toHaveCount(0); await expect(star(page, 'funded/nvidia')).toBeFocused(); await expect(page).toHaveURL(/#\/sea\/openai\?filter=funded$/)
  await page.goBack(); await expect(title(page)).toHaveText('Nvidia')
  await page.getByRole('button', { name: 'Close the evidence' }).click(); await expect(title(page)).toHaveCount(0)
})

test('travelling puts the other company in the middle, and the trail leads back', async ({ page }) => {
  await page.goto('./#/sea/openai')
  await openTie(page, 'nvidia')
  await page.getByRole('button', { name: 'Travel here' }).click()
  await expect(page).toHaveURL(/#\/sea\/nvidia$/); await expect(page.locator('main h1')).toHaveText('Who is connected to Nvidia?')
  await expect(stars(page)).toHaveCount(48)
  const trail = page.getByRole('navigation', { name: 'Companies you came through' })
  await expect(trail).toHaveText(/OpenAI\s*›\s*Nvidia/)
  await trail.getByRole('link', { name: 'OpenAI' }).click()
  await expect(page).toHaveURL(/#\/sea\/openai$/); await expect(trail).toHaveCount(0)
})
test('choosing the same star twice travels there, and leaving on the way cancels it', async ({ page }, info) => {
  test.skip(isPhone(info), 'the same code, tried once')
  await page.goto('./#/sea/openai/nvidia')
  await star(page, 'funded/nvidia').press('Enter'); await expect(page).toHaveURL(/#\/sea\/nvidia$/)
  await page.goto('./#/sea/openai/nvidia')
  await star(page, 'funded/nvidia').press('Enter'); await page.evaluate(() => { location.hash = '#/about' })
  await expect(page.locator('main h1')).toBeVisible(); await page.waitForTimeout(900); await expect(page).toHaveURL(/#\/about$/)
})

test('a kind of tie shows only its own, keeps the chosen company if it belongs there, and is in the address', async ({ page }) => {
  await page.goto('./#/sea/openai/nvidia')
  await kind(page, 'Business').click()
  await expect(stars(page)).toHaveCount(24); await expect(page.locator('main h1')).toHaveText('Who does OpenAI do business with?')
  await expect(page.locator('.e-panel h3').first()).toHaveText('Nvidia partnered with OpenAI')
  await kind(page, 'Invested in').click()
  await expect(page).toHaveURL(/#\/sea\/openai\?filter=backs$/); await expect(stars(page)).toHaveCount(4); await expect(title(page)).toHaveCount(0)
  await page.goBack(); await expect(stars(page)).toHaveCount(24)
})

test('pointing at a star shows who else it is tied to, and lets go again', async ({ page }, info) => {
  test.skip(isPhone(info), 'a finger does not hover')
  await page.goto('./#/sea/openai')
  await expect(page.locator('.e-chord')).toHaveCount(0)
  await star(page, 'funded/nvidia').hover()
  await expect(says(page)).toContainText('Nvidia invested in OpenAI. Also tied to 11 other names here.')
  expect(await page.locator('.e-chord').count()).toBeGreaterThanOrEqual(11)
  await page.mouse.move(5, 400); await expect(page.locator('.e-chord')).toHaveCount(0)
})

test('the sky works from the keyboard: one stop for Tab, arrows round it', async ({ page }, info) => {
  test.skip(isPhone(info), 'a phone has the list')
  await page.goto('./#/sea/openai')
  await expect(page.locator('.e-star[tabindex="0"]')).toHaveCount(1)
  await star(page, 'funded/microsoft').focus(); await page.keyboard.press('ArrowRight')
  await expect(star(page, 'funded/softbank')).toBeFocused(); await expect(says(page)).toContainText('SoftBank invested in OpenAI')
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await expect(star(page, 'other/safe-superintelligence')).toBeFocused()
  await page.keyboard.press('Enter'); await expect(title(page)).toHaveText('Safe Superintelligence')
})

test('a gap in our sources is never called proof', async ({ page }) => {
  await page.goto('./#/sea/safe-superintelligence'); await expect(page.locator('.e-gap')).toContainText('That is a gap in our sources, not proof that there are none')
  await page.goto('./#/sea/openai/duolingo'); await expect(page.locator('main')).toContainText('No record found between OpenAI and Duolingo. That is a gap in our sources')
})
test('an unconfirmed investment has a broken line, and never counts as an investor', async ({ page }) => {
  await page.goto('./#/sea/weride')
  await expect(kind(page, 'Funded by')).toContainText('3'); await expect(page.locator('.e-line[stroke-dasharray]')).toHaveCount(1)
  await star(page, 'other/sinovation-ventures').click()
  await expect(page.locator('.e-panel section').first()).toContainText('Unconfirmed investment by Sinovation Ventures in WeRide')
})

// Addresses of the page this one replaced.
for (const [address, count, name] of [['openai?filter=funded&view=list', 28, null], ['openai?filter=funded&also=works', 28, null], ['openai/microsoft?type=investment&from=microsoft&look=1', 64, 'Microsoft'], ['openai/sound-ventures', 64, 'Sound Ventures'], ['openai/figma?filter=funded', 64, 'Figma']] as const)
  test(`a shared address still opens: ${address}`, async ({ page }) => {
    await page.goto(`./#/sea/${address}`)
    await expect(stars(page)).toHaveCount(count)
    if (name) await expect(title(page)).toHaveText(name)
  })
test('a record that has since been removed is said to be gone', async ({ page }) => {
  await page.goto('./#/sea/openai/nvidia?type=investment&from=nvidia&record=nothing&filter=funded')
  await expect(page.locator('.e-panel')).toContainText('The record in this link is no longer in our data.')
})

for (const id of ['openai', 'anthropic', 'nvidia', 'weride', 'safe-superintelligence'])
  test(`${id}: every name is inside the window, clear of the others and of the panels`, async ({ page }, info) => {
    test.skip(isPhone(info), 'a phone has the list')
    for (const [width, height] of [[1440, 900], [1280, 720], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height }); await page.goto(`./#/sea/${id}`); await expect(stars(page).first()).toBeVisible()
      // The sky takes a moment to open, longer on a busy computer.
      await expect.poll(() => page.evaluate(() => {
        // Each name as three points of its own middle line, in the drawing's own turn.
        const names = [...document.querySelectorAll<SVGTextElement>('.e-star text')].map((t) => { const b = t.getBBox(), m = t.getScreenCTM()!; return { says: t.textContent!, tall: b.height * Math.hypot(m.a, m.b), at: Array.from({ length: 13 }, (_, i) => new DOMPoint(b.x + (b.width * i) / 12, b.y + b.height / 2).matrixTransform(m)) } })
        const top = document.querySelector('header')!.getBoundingClientRect().bottom, side = document.querySelector('.e-side')!.getBoundingClientRect().right, panel = document.querySelector('.e-panel')!.getBoundingClientRect().left, out: string[] = []
        names.forEach((n, i) => {
          if (n.at.some((p) => p.x < side || p.x > panel || p.y < top || p.y > innerHeight)) out.push(`${n.says} is outside`)
          for (const o of names.slice(i + 1)) if (n.at.some((p) => o.at.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < Math.min(n.tall, o.tall) * 0.5))) out.push(`${n.says} touches ${o.says}`)
        })
        return out
      }), { message: `${width}` }).toEqual([])
    }
  })

test('on a phone every control is at least 44 pixels high, and a tap takes the nearest star', async ({ page }, info) => {
  test.skip(!isPhone(info), 'fingers')
  await page.goto('./#/sea/openai/microsoft')
  await expect(says(page)).toBeInViewport(); await expect(says(page)).toContainText('Microsoft invested in OpenAI')
  const low = await page.locator('main :is(button, .e-act a, .e-trail a)').evaluateAll((l) => l.filter((e) => e.getClientRects().length && !e.classList.contains('k-link')).map((e) => [e.textContent!.trim().slice(0, 24), e.getBoundingClientRect().height] as const).filter(([, h]) => h < 43.5))
  expect(low).toEqual([])
  await page.goto('./#/sea/weride'); await expect(stars(page)).toHaveCount(5); await page.waitForTimeout(900); await page.locator('.e-sky').scrollIntoViewIfNeeded()
  const b = (await page.locator('.e-star[data-id="baidu"] circle').nth(1).boundingBox())!
  await page.touchscreen.tap(b.x + b.width / 2 + 9, b.y + b.height / 2 - 6)
  await expect(title(page)).toHaveText('Baidu')
})
test('someone who asked for less motion travels at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./#/sea/openai/nvidia')
  await page.getByRole('button', { name: 'Travel here' }).click(); await expect(page.locator('main h1')).toHaveText('Who is connected to Nvidia?', { timeout: 550 })
})
