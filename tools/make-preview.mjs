// node tools/make-preview.mjs   Draws public/preview.png, the picture shown when someone shares a link to the site.
// 1200 by 630 is the size LinkedIn, Slack and iMessage expect.
import fs from 'node:fs'
import { chromium } from '@playwright/test'

const file = (name) => new URL(`../public/${name}`, import.meta.url)
const mark = fs.readFileSync(file('favicon.svg'), 'utf8').replace(/<rect[^>]*>/, '')
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;500&family=Newsreader:opsz,wght@6..72,400..700&display=block">
<style>
  body { margin: 0; box-sizing: border-box; height: 100vh; padding: 64px 72px; display: flex; flex-direction: column; justify-content: space-between; background: #070c1b; color: #f6f1e6; font: 30px/1.4 'Libre Franklin'; }
  .brand { display: flex; align-items: center; gap: 18px; font: 560 40px/1 Newsreader; } .brand svg { width: 56px; }
  h1 { margin: 0; font: 480 92px/1.04 Newsreader; letter-spacing: -0.02em; }
  p { margin: 0; padding-top: 26px; border-top: 2px solid #55637f; color: #a3b0c9; }
</style>
<div class="brand">${mark}The AI Backer Index</div><h1>Who invested in both<br>OpenAI and Anthropic?</h1><p>Compare two AI companies. Check the source behind every investment.</p>`)
await page.evaluate(() => document.fonts.ready)
if (!await page.evaluate(() => document.fonts.check('92px Newsreader') && [...document.fonts].some((f) => f.status === 'loaded'))) throw new Error('The fonts did not load')
await page.screenshot({ path: file('preview.png').pathname })
await browser.close()
