// Films the site for the README: a real browser, driven by the steps below, with a pointer and captions drawn around it.
// npm run demo   needs Chrome and a Mac, whose own video encoder writes public/demo.mp4 and docs/demo.gif.
// The film is part of the site because GitHub does not play one from a repository.
// If the linker says it can't read the newest SDK, name an older one: SDKROOT=/Library/Developer/CommandLineTools/SDKs/MacOSX26.5.sdk npm run demo
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { music } from './music.mjs'

const W = 1920, H = 1080, BAND = 92, dir = mkdtempSync(join(tmpdir(), 'demo-')), only = process.argv[2]
const server = await createServer({ server: { host: '127.0.0.1', port: 5291, strictPort: true, hmr: false, watch: null }, logLevel: 'error' }); await server.listen()
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage({ viewport: { width: W, height: H } })
page.setDefaultTimeout(5000)
page.on('pageerror', (e) => { console.error(e); process.exitCode = 1 })
// The same questions every time.
await page.addInitScript(() => { let s = 11; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646 })
const SPARK = 'M12 0C12.7 8 16 11.3 24 12 16 12.7 12.7 16 12 24 11.3 16 8 12.7 0 12 8 11.3 11.3 8 12 0Z'
await page.route('**/film', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><style>
  @font-face { font-family: N; src: url(FONT); font-weight: 200 800 } * { box-sizing: border-box; margin: 0 } body { background: #03060d; color: #f6eedd; font-family: N, Georgia, serif; overflow: hidden }
  iframe { display: block; width: ${W}px; height: ${H - BAND}px; border: 0 } #say { position: fixed; inset: auto 0 0; height: ${BAND}px; display: grid; place-items: center; border-top: 1px solid #e9c98a55; font-size: 36px; background: #050a14 } #say span { transition: opacity .3s }
  #at, #card { pointer-events: none } #at { position: fixed; left: -14px; top: -14px; width: 28px; height: 28px; border-radius: 50%; border: 2px solid #fff; background: #ffd58766; box-shadow: 0 0 18px #ffd587aa; z-index: 3; transition: scale .15s } #at.down { scale: .6 }
  #card { position: fixed; inset: 0; z-index: 4; display: grid; place-content: center; justify-items: center; gap: 22px; text-align: center; background: radial-gradient(circle at 50% 42%, #14264a, #04070f 65%); transition: opacity .7s } #card.off { opacity: 0 } #card svg { width: 92px; fill: #ffd587; filter: drop-shadow(0 0 26px #ffd587aa) } h1 { font-size: 118px; font-weight: 440; letter-spacing: -.02em } p { font-size: 42px; color: #c9d3e6 } small { font-size: 32px; color: #ffd587 }
</style><iframe src="/#/"></iframe><div id="say"><span></span></div><div id="at"></div><div id="card"><svg viewBox="0 0 24 24"><path d="${SPARK}"/></svg><h1>Starbacked</h1><p>Who is behind the AI companies?</p><small></small></div>
<script>const at = document.getElementById('at'); window.pointer = (x, y) => (at.style.translate = x + 'px ' + y + 'px')</script>`.replace('FONT', '/src/stars/fonts/newsreader-roman-latin.woff2') }))

const site = page.frameLocator('iframe'), wait = (ms) => page.waitForTimeout(ms)
let mx = W / 2, my = 620
/** The pointer goes there the way a hand does: slowly at both ends. */
async function move(x, y, ms = 800) { const [x0, y0] = [mx, my], began = Date.now(); for (let k = 0; k < 1; ) { k = Math.min(1, (Date.now() - began) / ms); const e = k * k * (3 - 2 * k); mx = x0 + (x - x0) * e; my = y0 + (y - y0) * e; await page.mouse.move(mx, my); await page.evaluate(([x, y]) => window.pointer(x, y), [mx, my]); await wait(8) } }
const spot = async (what) => { const b = await (typeof what === 'string' ? site.locator(what).first() : what).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2] }
const to = async (what, ms) => move(...(await spot(what)), ms)
async function click(what, ms) { await to(what, ms); await wait(120); await page.evaluate(() => at.classList.add('down')); await page.mouse.down(); await wait(90); await page.mouse.up(); await page.evaluate(() => at.classList.remove('down')) }
const say = (text) => page.evaluate(async (t) => { const s = document.querySelector('#say span'); s.style.opacity = 0; await new Promise((r) => setTimeout(r, 280)); s.textContent = t; s.style.opacity = 1 }, text)
const nav = (name) => click(site.getByRole('navigation', { name: 'Main' }).getByRole('link', { name })), dot = (id) => site.locator(`${id} circle`).nth(1)
const marks = {}, quicker = []
/** What happens here is shown this many times as fast. */
async function quick(times, act) { const from = Date.now() / 1000; await act(); quicker.push({ from, to: Date.now() / 1000, times }) }

// Each idea once: evidence is opened on Explore only.
const SCENES = [
  ['home', async () => {
    await say('Every investor draws its own constellation.'); await wait(900)
    await click(site.getByRole('button', { name: /^Sequoia Capital, backs/ }), 600); await wait(2100)
  }],
  ['explore', async () => {
    await nav('Explore'); await dot('[data-key="funded/nvidia"]').waitFor(); await wait(300); marks.gif = Date.now(); await say('Explore one company, with every tie around it.'); await wait(1700)
    await to(dot('[data-key="funded/nvidia"]'), 700); await say('Point at a star to see who else it is tied to.'); await wait(1700)
    await click(dot('[data-key="funded/nvidia"]'), 100); await say('Choose it to read the evidence and its sources.'); await wait(2300)
    await say('Then travel there.'); await click(site.getByRole('button', { name: 'Travel here' }), 600); await wait(2300); marks.end = Date.now()
  }],
  ['compare', async () => { await nav('Compare'); await say('Compare two companies: 19 investors back both of these.'); await wait(3100) }],
  ['connect', async () => { await nav('Connect'); await say('Connect any two names, step by step.'); await wait(2900) }],
  ['time', async () => {
    await nav('Time machine'); await say('Watch the investments arrive, year by year.')
    // It plays by itself. The years are shown three times as fast as on the site.
    await quick(3, () => site.locator('.t-years [aria-pressed="true"][aria-label^="2026"]').waitFor({ timeout: 40000 })); await wait(1700)
  }],
  ['play', async () => {
    await nav('Play'); await say('Then test how well you know the sky.'); await wait(1300)
    await click(site.locator('.g-options button').filter({ hasText: 'General Catalyst' }), 600); await site.locator('.g-yes').waitFor(); if (await site.locator('.g-no').count()) throw new Error('The answer in the film is wrong'); await wait(1500)
  }],
]

await page.goto('http://127.0.0.1:5291/film'); await site.locator('.h-panel h2').waitFor(); await page.evaluate(() => document.fonts.ready); await page.evaluate(([x, y]) => window.pointer(x, y), [mx, my]); await wait(1500)
const frames = [], cdp = await page.context().newCDPSession(page); mkdirSync(join(dir, 'f'))
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { const file = join(dir, 'f', `${frames.length}.jpg`); writeFileSync(file, Buffer.from(data, 'base64')); frames.push({ file, t: metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}) })
if (only) await page.evaluate(() => document.getElementById('card').classList.add('off'))
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W, maxHeight: H })
if (!only) { await wait(1500); await page.evaluate(() => document.getElementById('card').classList.add('off')); await wait(400) }
for (const [name, act] of SCENES) if (!only || only === name) { console.log(name); await act() }
if (!only) { await page.evaluate(() => { document.querySelector('#card p').textContent = '547 companies. Every tie has its source.'; document.querySelector('#card small').textContent = 'peihannnn.github.io/the-ai-backer-index'; document.getElementById('card').classList.remove('off') }); await wait(3400) }
await cdp.send('Page.stopScreencast'); await browser.close(); await server.close()

const zero = frames[0].t, film = (t) => t - zero - quicker.reduce((s, q) => s + Math.max(0, Math.min(t, q.to) - q.from) * (1 - 1 / q.times), 0), long = film(frames.at(-1).t)
writeFileSync(join(dir, 'frames.json'), JSON.stringify({ frames: frames.map((f) => ({ file: f.file, t: film(f.t) })), gif: marks.gif ? [film(marks.gif / 1000), film(marks.end / 1000)] : [0, 1] }))
console.log(`${frames.length} pictures in ${long.toFixed(1)} s`)
music(join(dir, 'music.wav'), long)
execFileSync('clang', ['-fobjc-arc', new URL('encode.m', import.meta.url).pathname, ...['Foundation', 'AVFoundation', 'CoreMedia', 'CoreVideo', 'CoreGraphics', 'ImageIO'].flatMap((f) => ['-framework', f]), '-o', join(dir, 'encode')], { stdio: 'inherit' })
execFileSync(join(dir, 'encode'), [join(dir, 'frames.json'), join(dir, 'music.wav'), join(only ? dir : 'public', 'demo.mp4'), join(only ? dir : 'docs', 'demo.gif')], { stdio: 'inherit' })
if (only) console.log(dir); else rmSync(dir, { recursive: true })
