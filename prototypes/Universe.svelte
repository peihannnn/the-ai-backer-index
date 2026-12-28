<script>
  import { GROUPS, FIGURES } from './groups.js'
  let { atlas, mode } = $props()
  const shapes = mode === 'shapes', turns = mode === 'both', mono = mode === 'shapes'
  const col = (g, a) => { const [r, gg, b] = mono ? (g === 'Investors' ? [255, 215, 140] : [205, 215, 245]) : GROUPS[g].c; return `rgba(${r},${gg},${b},${a})` }
  let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }, gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 1.1
  const short = (c) => c.name.replace(/ \(.*/, '')
  const nodes = atlas.companies.map((c) => ({ id: c.id, name: short(c), g: c.group, d: c.degree })), by = new Map(nodes.map((n) => [n.id, n]))
  const links = atlas.links.map((l) => ({ a: by.get(l.from), b: by.get(l.to), cash: l.type === 'investment' }))
  const figures = []
  for (const [g, G] of Object.entries(GROUPS)) {
    const mine = nodes.filter((n) => n.g === g).sort((a, b) => b.d - a.d), k = 1, [cx, cy] = G.at.map((v, i) => v * (shapes ? [1.32, 1.12][i] : 1))
    if (shapes || turns) {
      const lines = FIGURES[g].map((l) => l.map(([x, y]) => [cx + x * G.r * k * 0.86, cy + y * G.r * k * 0.86])), segs = lines.flatMap((l) => l.slice(1).map((p, i) => [l[i], p, Math.hypot(p[0] - l[i][0], p[1] - l[i][1])])), total = segs.reduce((s, x) => s + x[2], 0)
      figures.push({ g, lines })
      const spots = mine.map((_, i) => { let at = ((i + 0.5) / mine.length) * total; for (const [p, q, n] of segs) { if (at <= n) return [p[0] + ((q[0] - p[0]) * at) / n, p[1] + ((q[1] - p[1]) * at) / n]; at -= n } return lines[0][0] })
      // The best connected are spread over the figure, not side by side.
      const order = spots.map((_, i) => i).sort((a, b) => ((a * 0.618) % 1) - ((b * 0.618) % 1))
      mine.forEach((n, i) => { [n.x, n.y] = [n.fx, n.fy] = spots[order[i]] })
    }
    if (!shapes) mine.forEach((n, i) => { const f = 0.1 + 0.9 * Math.sqrt(rnd()), a = rnd() * 6.283; n.x = cx + Math.cos(a) * G.r * f * 1.08 + gauss() * 22; n.y = cy + Math.sin(a) * G.r * f * 0.92 + gauss() * 22; n.hx = n.x; n.hy = n.y })
  }
  if (!shapes) for (let t = 0; t < 130; t++) {
    for (const l of links) { const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, f = 0.004; l.a.x += (dx * f) / Math.sqrt(l.a.d); l.a.y += (dy * f) / Math.sqrt(l.a.d); l.b.x -= (dx * f) / Math.sqrt(l.b.d); l.b.y -= (dy * f) / Math.sqrt(l.b.d) }
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const p = nodes[i], q = nodes[j], dx = q.x - p.x, dy = q.y - p.y, m = 15 + Math.sqrt(p.d + q.d) * 1.6, r2 = dx * dx + dy * dy; if (r2 < m * m && r2 > 0.01) { const r = Math.sqrt(r2), f = ((m - r) / r) * 0.24; p.x -= dx * f; p.y -= dy * f; q.x += dx * f; q.y += dy * f } }
    for (const n of nodes) { n.x += (n.hx - n.x) * 0.02; n.y += (n.hy - n.y) * 0.02 }
  }
  const near = new Map(nodes.map((n) => [n, new Set()])); for (const l of links) { near.get(l.a).add(l.b); near.get(l.b).add(l.a) }
  // How far each kind of company has turned from a cloud into its figure.
  const turn = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0])); let aim = $state(null), moving = 0
  for (const n of nodes) { n.ox = n.x; n.oy = n.y }
  function morph() { let busy = false; for (const g in turn) { const to = g === aim ? 1 : 0; if (Math.abs(to - turn[g]) > 0.004) { turn[g] += (to - turn[g]) * 0.11; busy = true } else turn[g] = to } for (const n of nodes) { const t = turn[n.g]; n.x = n.ox + (n.fx - n.ox) * t; n.y = n.oy + (n.fy - n.oy) * t } draw(); moving = busy ? requestAnimationFrame(morph) : 0 }
  $effect(() => { void aim; if (turns && !moving) moving = requestAnimationFrame(morph) })
  const size = (n) => 0.9 + Math.sqrt(n.d) * 0.78
  const dust = Array.from({ length: 420 }, () => [rnd(), rnd(), rnd()])
  let canvas = $state(), w = $state(innerWidth), h = $state(innerHeight), hot = $state.raw(null), cam = { x: 0, y: 0, k: 1 }
  const base = () => Math.min(w / 1420, (h - 130) / (shapes ? 800 : 690))
  const SERIF = `Newsreader, Georgia, serif`, SANS = `'Libre Franklin', Arial, sans-serif`
  const sprites = {}; const glow = (g) => (sprites[g] ??= (() => { const s = document.createElement('canvas'); s.width = s.height = 128; const x = s.getContext('2d'), f = x.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, col(g, 1)); f.addColorStop(0.16, col(g, 0.5)); f.addColorStop(0.45, col(g, 0.12)); f.addColorStop(1, col(g, 0)); x.fillStyle = f; x.fillRect(0, 0, 128, 128); return s })())
  function draw() {
    if (!canvas) return
    const dpr = devicePixelRatio || 1; canvas.width = w * dpr; canvas.height = h * dpr
    const x = canvas.getContext('2d'); x.scale(dpr, dpr)
    const bg = x.createRadialGradient(w / 2, h * 0.52, 0, w / 2, h * 0.52, w * 0.72); bg.addColorStop(0, '#191531'); bg.addColorStop(0.55, '#0d0b1c'); bg.addColorStop(1, '#05040b'); x.fillStyle = bg; x.fillRect(0, 0, w, h)
    for (const [a, b, c] of dust) { x.fillStyle = `rgba(220,225,255,${0.08 + c * 0.3})`; x.fillRect(a * w, b * h, c > 0.93 ? 1.6 : 0.9, c > 0.93 ? 1.6 : 0.9) }
    const k = base() * cam.k, X = (v) => w / 2 + (v + 40 + cam.x) * k, Y = (v) => h / 2 - 14 + (v - (shapes ? 28 : 18) + cam.y) * k, spot = (g, px, py, r, a) => { x.globalAlpha = a; x.drawImage(glow(g), px - r, py - r, r * 2, r * 2); x.globalAlpha = 1 }
    x.globalCompositeOperation = 'lighter'
    const lit = hot && near.get(hot), on = (n) => !hot || n === hot || lit.has(n)
    if (!mono) for (const n of nodes) spot(n.g, X(n.x), Y(n.y), (shapes ? 58 : 105) * k, (shapes ? 0.05 : 0.085) * (hot ? 0.45 : 1) * (aim && n.g !== aim ? 0.4 : 1) * (n.g === 'Investors' || n.g === 'Other AI' ? 0.55 : 1))
    for (const { g, lines } of figures) { if (turns && turn[g] < 0.02) continue; x.strokeStyle = col(g, (hot ? 0.3 : 0.7) * (turns ? turn[g] ** 3 : 1)); x.lineWidth = 1; for (const l of lines) { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1])))); x.stroke() } }
    for (const l of links) {
      const mine = hot && (l.a === hot || l.b === hot); if (hot && !mine && shapes) continue
      const [ax, ay, bx, by] = [X(l.a.x), Y(l.a.y), X(l.b.x), Y(l.b.y)], f = x.createLinearGradient(ax, ay, bx, by), a = mine ? 0.85 : hot ? 0.03 : shapes ? 0.055 : aim ? (l.a.g === aim || l.b.g === aim ? 0.13 : 0.03) : 0.17
      f.addColorStop(0, col(l.a.g, a)); f.addColorStop(1, col(l.b.g, a)); x.strokeStyle = f; x.lineWidth = mine ? 1.3 : 0.7; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo((ax + bx) / 2 - (by - ay) * 0.12, (ay + by) / 2 + (bx - ax) * 0.12, bx, by); x.stroke()
    }
    for (const n of nodes) { const r = size(n) * Math.sqrt(k) , px = X(n.x), py = Y(n.y), a = (on(n) ? 1 : 0.2) * (aim && n.g !== aim && !hot ? 0.35 : 1); spot(n.g, px, py, r * 5.2 + 3, 0.75 * a); x.globalAlpha = a; x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, Math.max(0.7, r * 0.55), 0, 7); x.fill(); x.globalAlpha = 1 }
    x.globalCompositeOperation = 'source-over'; x.textAlign = 'center'; x.textBaseline = 'middle'
    const taken = [], put = (t, px, py, font, tone, shine, must) => { x.font = font; const m = x.measureText(t).width / 2 + 5, hh = parseInt(font.match(/(\d+)px/)[1]) * 0.6; const b = [px - m, py - hh, px + m, py + hh]; if (!must && taken.some((o) => b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3])) return; taken.push(b); x.shadowColor = shine; x.shadowBlur = 14; x.fillStyle = tone; x.fillText(t, px, py); x.shadowBlur = 5; x.fillText(t, px, py); x.shadowBlur = 0 }
    if (hot) put(hot.name, X(hot.x), Y(hot.y) - 20, `500 21px ${SERIF}`, '#fff', '#000', true)
    if (cam.k < 1.9 && !hot) for (const [g, G] of Object.entries(GROUPS)) { const y = shapes ? G.at[1] * 1.12 + G.r * 1.08 : G.at[1] + turn[g] * G.r * 1.1; put(G.say, X(G.at[0] * (shapes ? 1.32 : 1)), Y(y), `480 ${Math.round(24 * Math.min(1.3, Math.sqrt(cam.k)))}px ${SERIF}`, '#fffaf0', mono ? '#000' : col(g, 1), true) }
    const names = [...nodes].sort((a, b) => b.d - a.d).filter((n) => (hot ? n !== hot && lit.has(n) : n.d > 0)).slice(0, hot ? 40 : Math.round(16 * cam.k ** 2.2))
    for (const n of names) { const px = X(n.x), py = Y(n.y); if (px > 0 && px < w && py > 60 && py < h - 70) put(n.name, px, py + 9 + size(n) * k, `${n.d > 15 ? 560 : 420} ${n.d > 15 ? 13 : 12}px ${SANS}`, hot ? '#fff' : `rgba(240,242,255,${n.d > 15 ? 0.95 : 0.72})`, '#0a0818') }
  }
  $effect(() => { void [w, h, hot, canvas]; draw() }); $effect(() => { document.fonts.ready.then(draw); Promise.all([document.fonts.load(`480 24px Newsreader`), document.fonts.load(`500 13px 'Libre Franklin'`)]).then(draw) })
  let grip = null
  const at = (e) => { const k = base() * cam.k; return [(e.clientX - w / 2) / k - 40 - cam.x, (e.clientY - h / 2 + 14) / k + (shapes ? 28 : 18) - cam.y] }
  function move(e) { if (grip) { const k = base() * cam.k; cam.x = grip.cx + (e.clientX - grip.x) / k; cam.y = grip.cy + (e.clientY - grip.y) / k; draw(); return } const [px, py] = at(e); let best = null, far = 16 / (base() * cam.k); for (const n of nodes) { if (!n.d) continue; const d = Math.hypot(n.x - px, n.y - py) - size(n); if (d < far) { far = d; best = n } } if (best !== hot) hot = best
    if (turns) { let g = null; for (const [name, G] of Object.entries(GROUPS)) if (Math.abs(px - G.at[0]) < 75 && Math.abs(py - G.at[1]) < 24) g = name; if (!g && aim && Math.hypot(px - GROUPS[aim].at[0], py - GROUPS[aim].at[1]) < GROUPS[aim].r * 1.05) g = aim; if (g !== aim) aim = g; if (g && Math.abs(py - GROUPS[g].at[1]) < 24 && Math.abs(px - GROUPS[g].at[0]) < 75) hot = null } }
  function wheel(e) { e.preventDefault(); const [px, py] = at(e); cam.k = Math.max(0.8, Math.min(7, cam.k * Math.exp(-e.deltaY * 0.0016))); const k = base() * cam.k; cam.x = (e.clientX - w / 2) / k - 40 - px; cam.y = (e.clientY - h / 2 + 14) / k + (shapes ? 28 : 18) - py; draw() }
</script>
<svelte:window bind:innerWidth={w} bind:innerHeight={h} onpointerup={() => (grip = null)} />
<canvas bind:this={canvas} onpointermove={move} onpointerdown={(e) => (grip = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y })} onwheel={wheel} style:cursor={hot ? 'pointer' : 'grab'}></canvas>
<header><b>The AI Backer Index</b><span>Compare</span><span>About</span></header>
<p class="u-hint">{#if hot}<b>{hot.name}</b> {hot.g} · tied to {near.get(hot).size} others{:else}Scroll to zoom&emsp;·&emsp;Drag to move&emsp;·&emsp;{turns ? 'Point at a category to see its constellation' : 'Point at a star to see its ties'}{/if}</p>
<p class="u-ask">Who invested in both <u>OpenAI</u> and <u>Anthropic</u>? <em>19 investors →</em></p>
<style>
  canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; touch-action: none; }
  header { position: fixed; top: 0; left: 0; display: flex; gap: 26px; align-items: center; height: 60px; padding: 0 28px; border: 0; background: none; color: #c9c5de; font-size: 14px; pointer-events: none; } header b { font: 500 21px Newsreader, serif; color: #fff; }
  .u-hint { position: fixed; left: 0; right: 0; bottom: 74px; text-align: center; font-size: 13px; color: #b9b4d2; pointer-events: none; } .u-hint b { font: 500 18px Newsreader, serif; color: #fff; }
  .u-ask { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); padding: 10px 12px 10px 22px; border: 1px solid #fff2; border-radius: 26px; background: #0c0a1ccc; font: 440 18px/24px Newsreader, serif; color: #f4f0ff; white-space: nowrap; } .u-ask u { text-decoration-color: #ffcd78; text-underline-offset: 4px; } .u-ask em { margin-left: 12px; padding: 7px 14px; border-radius: 18px; background: #ffcd78; color: #14101f; font: 600 13px 'Libre Franklin', sans-serif; }
</style>
