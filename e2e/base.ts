// What every browser test shares.
import { expect, test as base, type Page } from '@playwright/test'

export { expect }
// Every test also fails if the page throws. The web fonts are blocked, so results don't depend on the network.
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = []
    // Safari reports it as an error when a resize takes two frames to settle. Nothing is lost, and other browsers don't mention it.
    page.on('pageerror', (e) => { if (!e.message.startsWith('ResizeObserver loop')) errors.push(e.message) })
    await page.context().route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort())
    await use(page)
    expect(errors).toEqual([])
  },
})
/** Moves to the next control. On a Mac, Safari's Tab passes links by unless Option is held or a setting is changed. */
export const tab = (page: Page, back = false) => page.keyboard.press(`${page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+' : ''}${back ? 'Shift+' : ''}Tab`)
/** Opens the evidence for a company on Explore's map. On a phone a tap says a little about it first. */
export async function openTie(page: Page, id: string) {
  await page.locator(`.field [data-id="${id}"]`).first().click()
  if ((page.viewportSize()?.width ?? 0) < 900) await page.getByRole('button', { name: 'Read the evidence' }).click()
}
