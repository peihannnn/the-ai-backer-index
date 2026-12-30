// Films the site for the README, at the size of a computer's window.
// npm run demo   writes public/demo.mp4 and docs/demo.gif. It needs Chrome and a Mac: see studio.mjs.
// The film is part of the site because GitHub does not play one from a repository.
import { join } from 'node:path'
import { SPARK, studio } from './studio.mjs'

const W = 1920, H = 1080, BAND = 92, only = process.argv[2]
const { page, site, wait, to, click, say, quick, now, roll, finish } = await studio({ W, H, html: `<!doctype html><style>
  @font-face { font-family: N; src: url(FONT); font-weight: 200 800 } * { box-sizing: border-box; margin: 0 } body { background: #03060d; color: #f6eedd; font-family: N, Georgia, serif; overflow: hidden }
  iframe { display: block; width: ${W}px; height: ${H - BAND}px; border: 0 } #say { position: fixed; inset: auto 0 0; height: ${BAND}px; display: grid; place-items: center; border-top: 1px solid #e9c98a55; font-size: 36px; background: #050a14 } #say span { transition: opacity .3s }
  #at, #card { pointer-events: none } #at { position: fixed; left: -14px; top: -14px; width: 28px; height: 28px; border-radius: 50%; border: 2px solid #fff; background: #ffd58766; box-shadow: 0 0 18px #ffd587aa; z-index: 3; transition: scale .15s } #at.down { scale: .6 }
  #card { position: fixed; inset: 0; z-index: 4; display: grid; place-content: center; justify-items: center; gap: 22px; text-align: center; background: radial-gradient(circle at 50% 42%, #14264a, #04070f 65%); transition: opacity .7s } #card.off { opacity: 0 } #card svg { width: 92px; fill: #ffd587; filter: drop-shadow(0 0 26px #ffd587aa) } h1 { font-size: 118px; font-weight: 440; letter-spacing: -.02em } p { font-size: 42px; color: #c9d3e6 } small { font-size: 32px; color: #ffd587 }
</style><iframe src="/#/"></iframe><div id="say"><span></span></div><div id="at"></div><div id="card"><svg viewBox="0 0 24 24"><path d="${SPARK}"/></svg><h1>Starbacked</h1><p>Who is behind the AI companies?</p><small></small></div>
<script>const at = document.getElementById('at'); window.pointer = (x, y) => (at.style.translate = x + 'px ' + y + 'px')</script>` })
const nav = (name) => click(site.getByRole('navigation', { name: 'Main' }).getByRole('link', { name })), dot = (id) => site.locator(`${id} circle`).nth(1)
const marks = {}

// Each idea once: evidence is opened on Explore only.
const SCENES = [
  ['home', async () => {
    await say('Every investor draws its own constellation.'); await wait(900)
    await click(site.getByRole('button', { name: /^Sequoia Capital, backs/ }), 600); await wait(2100)
  }],
  ['explore', async () => {
    await nav('Explore'); await dot('[data-key="funded/nvidia"]').waitFor(); await wait(300); marks.gif = now(); await say('Explore one company, with every tie around it.'); await wait(1700)
    await to(dot('[data-key="funded/nvidia"]'), 700); await say('Point at a star to see who else it is tied to.'); await wait(1700)
    await click(dot('[data-key="funded/nvidia"]'), 100); await say('Choose it to read the evidence and its sources.'); await wait(2300)
    await say('Then travel there.'); await click(site.getByRole('button', { name: 'Travel here' }), 600); await wait(2300); marks.end = now()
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

await site.locator('.h-panel h2').waitFor(); await wait(1500)
if (only) await page.evaluate(() => document.getElementById('card').classList.add('off'))
await roll()
if (!only) { await wait(1500); await page.evaluate(() => document.getElementById('card').classList.add('off')); await wait(400) }
for (const [name, act] of SCENES) if (!only || only === name) { console.log(name); await act() }
if (!only) { await page.evaluate(() => { document.querySelector('#card p').textContent = '547 companies. Every tie has its source.'; document.querySelector('#card small').textContent = 'peihannnn.github.io/the-ai-backer-index'; document.getElementById('card').classList.remove('off') }); await wait(3400) }
await finish((dir) => (only ? { film: join(dir, 'demo.mp4'), keep: true } : { film: 'public/demo.mp4', loop: 'docs/demo.gif', part: [marks.gif, marks.end] }))
