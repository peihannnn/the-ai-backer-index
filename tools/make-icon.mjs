// node tools/make-icon.mjs   Draws public/apple-touch-icon.png from public/favicon.svg.
// iPhones need a square, opaque PNG and round its corners themselves, so the mark is smaller here than in a browser tab.
import fs from 'node:fs'
import { chromium } from '@playwright/test'

const SIZE = 180, MARK = 0.8
const file = (name) => new URL(`../public/${name}`, import.meta.url)
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } })
await page.setContent(`<body style="margin:0;display:grid;place-items:center;height:100vh;background:#f6f0e3">${fs.readFileSync(file('favicon.svg'), 'utf8').replace('<svg ', `<svg width="${SIZE * MARK}" `)}`)
await page.screenshot({ path: file('apple-touch-icon.png').pathname })
await browser.close()
