import { defineConfig } from '@playwright/test'

// Chrome unless told otherwise: BROWSER=firefox or BROWSER=webkit (the engine of Safari) runs the same tests there.
const PORTS = { chrome: 4190, firefox: 4290, webkit: 4291 }
const browser = (process.env.BROWSER ?? 'chrome') as keyof typeof PORTS
if (!PORTS[browser]) throw new Error(`No such browser here: ${browser}`)
// Its own port and folder, so a preview you have open is never tested by mistake or stopped, and browsers can be tested side by side.
const PORT = PORTS[browser], FOLDER = `node_modules/.e2e-${browser}`
export default defineConfig({
  testDir: 'e2e',
  // These two test the earlier homepage and Compare, which the site no longer shows. stars.spec.ts tests the pages that took their place.
  testIgnore: ['home.spec.ts', 'compare.spec.ts'],
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  // GitHub's computers are slower, so a test gets longer there. One that passes only the second time is reported as flaky.
  timeout: process.env.CI ? 90_000 : 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  outputDir: `test-results/${browser}`,
  use: { baseURL: `http://localhost:${PORT}`, ...(browser === 'chrome' ? { channel: 'chrome' } : { browserName: browser }), trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  // Always the built site, in a folder of its own. The lock only guards against a second server on the same files.
  webServer: { command: `npx vite build --outDir ${FOLDER} --logLevel error && npx vite preview --bypass-lock --outDir ${FOLDER} --port ${PORT} --strictPort`, port: PORT, reuseExistingServer: false },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 375, height: 667 }, hasTouch: true, ...(browser !== 'firefox' && { isMobile: true }) } },
  ],
})
