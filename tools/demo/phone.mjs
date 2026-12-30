// Films the site as it is on a phone, upright, for LinkedIn and other feeds: large captions, because most people there watch without sound.
// npm run demo:phone -- <where to write it>   demo-phone.mp4, which git leaves out, if you name no place. See studio.mjs for what it needs.
import { SPARK, studio } from './studio.mjs'

const W = 1080, H = 1920, WIDE = 400, TALL = 632, K = 2.3, LEFT = (W - WIDE * K) / 2, TOP = 344
const { page, site, wait, click, say, quick, roll, finish } = await studio({ W, H, sharp: K, html: `<!doctype html><style>
  @font-face { font-family: N; src: url(FONT); font-weight: 200 800 } * { box-sizing: border-box; margin: 0 } html, body { height: 100% } body { background: radial-gradient(circle at 50% 12%, #182c55, #050914 58%); color: #f6eedd; font-family: N, Georgia, serif; overflow: hidden }
  #phone { position: fixed; left: ${LEFT}px; top: ${TOP}px; width: ${WIDE * K}px; height: ${TALL * K}px; border-radius: 54px; overflow: hidden; background: #050814; box-shadow: 0 0 0 3px #e9c98a88, 0 0 0 16px #0a1122, 0 0 0 18px #e9c98a33, 0 30px 90px #000a } iframe { width: ${WIDE}px; height: ${TALL}px; border: 0; transform: scale(${K}); transform-origin: 0 0; transition: opacity .22s } iframe.cut { opacity: 0 }
  #say { position: fixed; inset: 118px 60px auto; height: 190px; display: grid; place-items: center; text-align: center; font-size: 70px; line-height: 78px; font-weight: 460; letter-spacing: -.015em; text-wrap: balance } #say span { transition: opacity .25s }
  #at, #card { pointer-events: none } #at { position: fixed; left: -34px; top: -34px; width: 68px; height: 68px; border-radius: 50%; border: 4px solid #fff; background: #ffd58766; box-shadow: 0 0 40px #ffd587aa; z-index: 3; opacity: 0; transition: scale .15s, opacity .25s } #at.on { opacity: 1 } #at.down { scale: .65 }
  #card { position: fixed; inset: 0; z-index: 4; display: grid; place-content: center; justify-items: center; gap: 34px; text-align: center; background: radial-gradient(circle at 50% 44%, #1a3260, #04070f 68%); transition: opacity .6s } #card.off { opacity: 0 } #card svg { width: 150px; fill: #ffd587; filter: drop-shadow(0 0 40px #ffd587aa) } h1 { font-size: 168px; font-weight: 440; letter-spacing: -.02em } p { font-size: 62px; line-height: 76px; color: #dbe3f2 } small { margin-top: 26px; font-size: 44px; line-height: 58px; color: #ffd587 }
</style><div id="say"><span>Who is really behind the AI companies?</span></div><div id="phone"><iframe src="/#/?investor=nvidia"></iframe></div><div id="at"></div><div id="card" class="off"><svg viewBox="0 0 24 24"><path d="${SPARK}"/></svg><h1>Starbacked</h1><p>547 companies.<br>Every tie has its source.</p><small>peihannnn.github.io/<br>the-ai-backer-index</small></div>
<script>const at = document.getElementById('at'); window.pointer = (x, y) => (at.style.translate = x + 'px ' + y + 'px')</script>` })

const root = site.locator('html')
/** Another page of the site, behind a short dip to dark. */
async function cut(address, ready) { await page.evaluate(() => document.querySelector('iframe').classList.add('cut')); await wait(230); await root.evaluate((_, a) => { location.hash = a; scrollTo(0, 0) }, address); await site.locator(ready).first().waitFor(); await root.evaluate(() => document.activeElement.blur()); await wait(60); await page.evaluate(() => document.querySelector('iframe').classList.remove('cut')) }
/** Scrolls as a thumb does, until this is `from` the top of the screen. */
const glide = (what, from, ms = 700) => site.locator(what).first().evaluate((e, [from, ms]) => new Promise((done) => { const y0 = scrollY, y1 = y0 + e.getBoundingClientRect().top - from, began = performance.now(), step = (t) => { const k = Math.min(1, Math.max(0, t - began) / ms); scrollTo(0, y0 + (y1 - y0) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); else done() }; requestAnimationFrame(step) }), [from, ms])
/** A finger that comes, taps and goes. */
async function tap(what) { await page.evaluate(() => at.classList.add('on')); await click(what, 450); await wait(200); await page.evaluate(() => at.classList.remove('on')); await page.mouse.move(2, 2) }

await site.locator('.h-panel h2').waitFor(); await wait(2500)
await root.evaluate(() => { location.hash = '#/?investor=sequoia-capital' }); await wait(1300)
await roll(); await wait(1000); await root.evaluate(() => { location.hash = '#/?investor=andreessen-horowitz' }); await wait(2100)
await cut('#/compare/openai/anthropic', '.d-tabs'); await say('19 investors have backed both OpenAI and Anthropic'); await wait(2700)
await cut('#/sea/openai', '.e-star'); await say('57 companies are tied to OpenAI'); await wait(600); await glide('.e-kinds', 84); await wait(1300)
await tap(site.locator('.e-star[data-id="nvidia"] circle').nth(1)); await glide('.e-say', 84, 500); await say('Tap one to see how it is connected'); await wait(1700)
await say('and read the source behind it'); await glide('#evidence-title', 90, 900); await wait(2300)
await cut('#/connect/tesla/mistral-ai', '.c-hop, .c-say'); await say('From Tesla to Mistral AI in 4 steps'); await wait(900); await glide('.c-say', 90, 600); await wait(1700)
await cut('#/time', '.t-years'); await say('Watch the money arrive, 2012 to 2026'); await glide('h1', 24, 500); await quick(4, () => site.locator('.t-years [aria-pressed="true"][aria-label^="2026"]').waitFor({ timeout: 40000 })); await wait(1500)
await cut('#/play', '.g-options'); await say('Can you guess the investor?'); await wait(1300); await glide('.g-sky', 60, 600); await wait(500)
await tap(site.locator('.g-options button').filter({ hasText: 'General Catalyst' })); await site.locator('.g-yes').waitFor(); await wait(1500)
await page.evaluate(() => document.getElementById('card').classList.remove('off')); await wait(3400)
await finish(() => ({ film: process.argv[2] ?? 'demo-phone.mp4' }))
