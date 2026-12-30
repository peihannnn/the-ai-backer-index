// What both films share: a real browser on the site itself, a pointer that moves like a hand, captions, music, and the Mac's own video encoder.
// If the linker says it can't read the newest SDK, name an older one: SDKROOT=/Library/Developer/CommandLineTools/SDKs/MacOSX26.5.sdk npm run demo
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { music } from './music.mjs'

export const SPARK = 'M12 0C12.7 8 16 11.3 24 12 16 12.7 12.7 16 12 24 11.3 16 8 12.7 0 12 8 11.3 11.3 8 12 0Z'
/**
 * Opens `html`, a page of W by H around an iframe with the site in it, with #say for captions and #at for the pointer.
 * The iframe may be scaled up: `sharp` is how much, so that the site draws its sky at that size.
 */
export async function studio({ W, H, html, sharp = 1 }) {
  const dir = mkdtempSync(join(tmpdir(), 'demo-')), server = await createServer({ server: { host: '127.0.0.1', port: 5291, strictPort: true, hmr: false, watch: null }, logLevel: 'error' }); await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage({ viewport: { width: W, height: H } })
  page.setDefaultTimeout(5000)
  page.on('pageerror', (e) => { console.error(e); process.exitCode = 1 })
  // The same questions every time.
  await page.addInitScript((sharp) => { let s = 11; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; if (sharp > 1 && window !== top) Object.defineProperty(window, 'devicePixelRatio', { get: () => sharp }) }, sharp)
  await page.route('**/film', (r) => r.fulfill({ contentType: 'text/html', body: html.replace('FONT', '/src/stars/fonts/newsreader-roman-latin.woff2') }))
  const site = page.frameLocator('iframe'), wait = (ms) => page.waitForTimeout(ms), now = () => Date.now() / 1000
  let mx = W / 2, my = H * 0.57
  /** The pointer goes there the way a hand does: slowly at both ends. */
  async function move(x, y, ms = 800) { const [x0, y0] = [mx, my], began = Date.now(); for (let k = 0; k < 1; ) { k = Math.min(1, (Date.now() - began) / ms); const e = k * k * (3 - 2 * k); mx = x0 + (x - x0) * e; my = y0 + (y - y0) * e; await page.mouse.move(mx, my); await page.evaluate(([x, y]) => window.pointer(x, y), [mx, my]); await wait(8) } }
  /** The middle of something on the site, where it is in the film. */
  const spot = async (what) => { const [x, y] = await (typeof what === 'string' ? site.locator(what).first() : what).evaluate((e) => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] }), f = await page.evaluate(() => { const i = document.querySelector('iframe'), b = i.getBoundingClientRect(); return { x: b.x, y: b.y, k: b.width / i.offsetWidth } }); return [f.x + x * f.k, f.y + y * f.k] }
  const to = async (what, ms) => move(...(await spot(what)), ms)
  async function click(what, ms) { await to(what, ms); await wait(120); await page.evaluate(() => at.classList.add('down')); await page.mouse.down(); await wait(90); await page.mouse.up(); await page.evaluate(() => at.classList.remove('down')) }
  const say = (text) => page.evaluate(async (t) => { const s = document.querySelector('#say span'); s.style.opacity = 0; await new Promise((r) => setTimeout(r, 280)); s.textContent = t; s.style.opacity = 1 }, text)
  const quicker = [], frames = []
  /** What happens here is shown this many times as fast. */
  async function quick(times, act) { const from = now(); await act(); quicker.push({ from, to: now(), times }) }
  let cdp
  async function roll() {
    cdp = await page.context().newCDPSession(page); mkdirSync(join(dir, 'f'))
    cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { const file = join(dir, 'f', `${frames.length}.jpg`); writeFileSync(file, Buffer.from(data, 'base64')); frames.push({ file, t: metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}) })
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W, maxHeight: H })
  }
  /** Writes the film, and a loop of one part of it if asked. `where` is given the folder of the pictures. */
  async function finish(where) {
    // Chrome sends a picture only when something changes, so the last one is held until now.
    const end = now(); await cdp.send('Page.stopScreencast'); frames.push({ file: frames.at(-1).file, t: end }); await browser.close(); await server.close()
    const { film, loop, part = [0, 1], keep } = where(dir), zero = frames[0].t, at = (t) => t - zero - quicker.reduce((s, q) => s + Math.max(0, Math.min(t, q.to) - q.from) * (1 - 1 / q.times), 0), long = at(frames.at(-1).t)
    writeFileSync(join(dir, 'frames.json'), JSON.stringify({ frames: frames.map((f) => ({ file: f.file, t: at(f.t) })), gif: loop ? part.map(at) : part }))
    console.log(`${frames.length} pictures in ${long.toFixed(1)} s`)
    music(join(dir, 'music.wav'), long)
    execFileSync('clang', ['-w', '-fobjc-arc', new URL('encode.m', import.meta.url).pathname, ...['Foundation', 'AVFoundation', 'CoreMedia', 'CoreVideo', 'CoreGraphics', 'ImageIO'].flatMap((f) => ['-framework', f]), '-o', join(dir, 'encode')], { stdio: 'inherit' })
    execFileSync(join(dir, 'encode'), [join(dir, 'frames.json'), join(dir, 'music.wav'), film, ...(loop ? [loop] : [])], { stdio: 'inherit' })
    console.log(film); if (!keep) rmSync(dir, { recursive: true })
  }
  await page.goto('http://127.0.0.1:5291/film'); await page.evaluate(() => document.fonts.ready); await page.evaluate(([x, y]) => window.pointer(x, y), [mx, my])
  return { page, site, wait, move, to, click, say, quick, now, roll, finish }
}
