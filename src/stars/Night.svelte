<script>
  // The night behind every page: a faint band of dust, stars of many sizes and tints, and a few that twinkle. Drawn once, on a canvas.
  import { view } from './view.svelte.js'
  import { random, spark } from './draw.svelte.js'
  let { haze = 1 } = $props()
  let canvas
  // A phone's window gets taller when its address bar slides away. That is no reason to draw the sky again.
  let h = $state(view.h)
  const w = $derived(view.w)
  $effect(() => { if (view.w >= 1000 || view.h > h) h = view.h })
  // Words are easier to read without a star behind them. In a picture that is where its words are; on a page that scrolls, the whole column.
  let hidden = $state([])
  function quiet() {
    const main = document.querySelector('main.k'), zones = []
    if (!main) return () => false
    if (main.matches('.k-flow')) zones.push(main.getBoundingClientRect())
    else {
      for (const e of main.querySelectorAll('section')) zones.push(e.getBoundingClientRect())
      const line = document.createRange()
      for (const e of main.querySelectorAll('h1, p, li, span, small')) { line.selectNodeContents(e); zones.push(...line.getClientRects()) }
    }
    return (x, y, pad = 7) => zones.some((r) => r.width && x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad)
  }
  function draw(w, h) {
    const worded = quiet(); hidden = glints.map((g) => worded((g.x / 100) * w, (g.y / 100) * h, 18))
    const dpr = Math.min(2, devicePixelRatio), c = canvas.getContext('2d'), rnd = random(71); canvas.width = w * dpr; canvas.height = h * dpr
    // Smooth noise in several sizes, on a small grid that is then stretched.
    const N = 64, grid = Float32Array.from({ length: N * N }, rnd), at = (x, y) => { const i = Math.floor(x), j = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), g = (a, b) => grid[(((b % N) + N) % N) * N + (((a % N) + N) % N)]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v }
    const fbm = (x, y) => { let v = 0, a = 0.5; for (let o = 0; o < 6; o++) { v += a * at(x, y); x = x * 2.03 + 7; y = y * 2.03 + 3; a *= 0.5 } return v }
    const gw = 480, gh = Math.round((480 * h) / w), small = new OffscreenCanvas(gw, gh), s = small.getContext('2d'), px = s.createImageData(gw, gh), thick = []
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const u = x / gw, v = y / gh, warp = fbm(u * 3 + 4, v * 2 + 1) - 0.5, d = (v - 0.62 + (u - 0.5) * 0.95 + warp * 0.5) / 0.3, band = Math.exp(-d * d), cloud = Math.max(0, fbm(u * 7, v * 4.4) - 0.4) * 2.3, lane = Math.max(0, fbm(u * 11 + 20, v * 8) - 0.46) * 2.4, k = band * Math.max(0, cloud - lane) * haze, i = (y * gw + x) * 4, warm = fbm(u * 5 + 40, v * 4)
      const glow = Math.exp(-(((u - 0.5) / 0.55) ** 2) - ((v - 0.5) / 0.6) ** 2)
      px.data[i] = 3 + glow * 2 + k * (20 + warm * 26); px.data[i + 1] = 7 + glow * 6 + k * 34; px.data[i + 2] = 15 + glow * 13 + k * (58 - warm * 14); px.data[i + 3] = 255; thick.push(k)
    }
    s.putImageData(px, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, canvas.width, canvas.height); c.scale(dpr, dpr)
    const tints = ['#ffffff', '#dfeaff', '#ffe9c9', '#c4d9ff', '#ffd9c4'], many = (w * h) / 240
    for (let n = 0; n < many; n++) { const x = rnd() * w, y = rnd() * h, b = rnd() ** 7, near = thick[Math.min(gh - 1, Math.floor((y / h) * gh)) * gw + Math.min(gw - 1, Math.floor((x / w) * gw))]; const odds = rnd(); if (odds > 0.085 + near * 1.5) continue; const fine = odds > 0.085
      c.globalAlpha = fine ? 0.1 + rnd() * 0.32 : 0.16 + b * 0.75; c.fillStyle = tints[Math.floor(rnd() * tints.length)]; if (worded(x, y)) continue; c.beginPath(); c.arc(x, y, fine ? 0.45 : 0.4 + b * 0.9, 0, 7); c.fill() }
    c.globalAlpha = 1
  }
  $effect(() => { const t = setTimeout(() => draw(w, h), canvas.dataset.done ? 150 : 0); canvas.dataset.done = '1'; void haze; return () => clearTimeout(t) })
  const r = random(9), glints = [[3, 71], [27, 20], [36, 97], [70.5, 15], [73.6, 80], [99.2, 34], [98, 78], [0.9, 52]].map(([x, y]) => ({ x, y, s: 3 + r() * 4, t: 4 + r() * 5, c: r() > 0.5 ? '#ffe2ab' : '#cfe2ff' }))
</script>
<div class="k-sky" aria-hidden="true"><canvas bind:this={canvas}></canvas>{#each glints as g, i}<svg style:display={hidden[i] ? 'none' : null} style:left="{g.x}%" style:top="{g.y}%" style:animation-duration="{g.t}s" style:animation-delay="{-g.s}s" width={g.s * 2} height={g.s * 2} viewBox="-10 -10 20 20"><path d={spark(0, 0, 10, 0.1)} fill={g.c} /></svg>{/each}</div>
<style>
  .k-sky { position: fixed; inset: 0; background: #04080f; overflow: hidden; } canvas { width: 100%; height: 100%; display: block; }
  svg { position: absolute; animation: glint 6s ease-in-out infinite; } @keyframes glint { 0%, 100% { opacity: .7; } 50% { opacity: .12; } }
  @media (prefers-reduced-motion: reduce) { svg { animation: none; } }
</style>
