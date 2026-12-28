<script>
  // Throwaway: Home 2. Each kind of company is a constellation, and money runs from the investors out to all of them.
  // Three canvases: the far stars, the still drawing, and a light top layer for everything that keeps moving.
  import { FIGURES } from './figures.js'
  let { atlas } = $props()
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, SERIF = 'Newsreader, Georgia, serif', SANS = `'Libre Franklin', Arial, sans-serif`
  let seed = 11
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const rgba = (g, a) => `rgba(${FIGURES[g].c},${a})`, lerp = (a, b, t) => a + (b - a) * t, ease = (t) => 1 - (1 - t) ** 3

  // --- Who backs whom ---
  const nodes = atlas.companies.map((c) => ({ id: c.id, name: c.name.replace(/ \(.*/, ''), g: c.group, d: c.degree, out: [], into: [] })), by = new Map(nodes.map((n) => [n.id, n])), links = []
  for (const l of atlas.links) if (l.type === 'investment') { const a = by.get(l.from), b = by.get(l.to); if (!a.out.some((o) => o.b === b)) { const link = { a, b }; links.push(link); a.out.push(link); b.into.push(link) } }
  const ties = (n) => n.out.length + n.into.length

  // --- Where each star is: the best connected on the corners, the others near the lines, those without a tie scattered around ---
  const figures = Object.entries(FIGURES).map(([g, F]) => ({ g, ...F, lines: F.lines.map((l) => l.map(([x, y]) => [F.at[0] + x * F.r, F.at[1] + y * F.r])) }))
  for (const f of figures) {
    const mine = nodes.filter((n) => n.g === f.g).sort((a, b) => b.d - a.d), corners = []
    for (const p of f.lines.flat()) if (!corners.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 3)) corners.push(p)
    // Steps of the golden ratio keep the biggest stars apart.
    const order = corners.map((_, i) => i).sort((a, b) => ((a * 0.618) % 1) - ((b * 0.618) % 1)), segs = f.lines.flatMap((l) => l.slice(1).map((q, i) => [l[i], q]))
    const linked = mine.filter((n, i) => n.d || i < corners.length)
    mine.forEach((n, i) => {
      if (i < corners.length) { [n.x, n.y] = corners[order[i]]; n.corner = true }
      else if (i < linked.length) { const [p, q] = segs[Math.floor(((i * 0.618) % 1) * segs.length)], t = 0.2 + rnd() * 0.6, off = (rnd() - 0.5) * 26; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; n.x = lerp(p[0], q[0], t) - ((q[1] - p[1]) / l) * off; n.y = lerp(p[1], q[1], t) + ((q[0] - p[0]) / l) * off }
      else { const a = rnd() * 6.283, r = f.r * (0.3 + rnd() * 0.95); n.x = f.at[0] + Math.cos(a) * r; n.y = f.at[1] + Math.sin(a) * r; n.far = true }
      const a = rnd() * 6.283, r = 160 + rnd() * 620; n.sx = Math.cos(a) * r; n.sy = Math.sin(a) * r * 0.6; n.late = rnd() * 0.35; n.beat = rnd() * 6.283
    })
  }
  // Stars change places inside their own drawing until each faces the companies it is tied to, so lines leave from the near side.
  // Corners only swap with corners, which keeps the big stars on them.
  const partners = new Map(nodes.map((n) => [n, [...n.out.map((l) => l.b), ...n.into.map((l) => l.a)].filter((o) => o.g !== n.g)]))
  const pull = (n, x, y) => partners.get(n).reduce((s, o) => s + Math.hypot(FIGURES[o.g].at[0] - x, FIGURES[o.g].at[1] - y), 0)
  for (const f of figures) for (const corner of [true, false]) {
    const mine = nodes.filter((n) => n.g === f.g && !n.far && !!n.corner === corner)
    for (let better = true, round = 0; better && round < 12; round++) { better = false; for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) { const a = mine[i], b = mine[j]; if (pull(a, b.x, b.y) + pull(b, a.x, a.y) < pull(a, a.x, a.y) + pull(b, b.x, b.y) - 0.5) { [a.x, a.y, b.x, b.y] = [b.x, b.y, a.x, a.y]; better = true } } }
  }
  const size = (n) => (n.far ? 0.8 : 1.3 + Math.sqrt(n.d) * 0.72 + (n.corner ? 0.7 : 0))

  // --- State ---
  let back = $state(), cloth = $state(), still = $state(), top = $state(), w = $state(innerWidth), h = $state(innerHeight)
  let hot = $state.raw(null), group = $state(null), held = $state.raw(null), touring = $state(!calm)
  let cam = { x: 0, y: 0, k: 1 }, born = performance.now(), since = 0, grow = calm ? 1 : 0, litNames = [], hotName = null
  const base = () => Math.min(w / 1420, (h - 160) / 760), K = () => base() * cam.k
  const X = (v) => w / 2 + (v + cam.x) * K(), Y = (v) => (h - 40) / 2 + (v + cam.y) * K()
  const place = (n) => { const t = ease(Math.max(0, Math.min(1, (grow - n.late) / 0.62))); return [X(lerp(n.sx, n.x, t)), Y(lerp(n.sy, n.y, t))] }
  // Every line between the same two constellations bends through the same two points, so they gather into one ribbon and
  // open again at their stars. Ribbons that would cross the investors go around them.
  const routes = {}
  function route(ga, gb) {
    return (routes[ga + gb] ??= (() => {
      const A = FIGURES[ga], B = FIGURES[gb], [ax, ay] = A.at, [bx, by] = B.at, n = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / n, dy = (by - ay) / n
      const from = Math.min(A.r * 1.35, n * 0.45), to = Math.min(B.r * 1.7, n * 0.5), p = [ax + dx * from, ay + dy * from], q = [bx - dx * to, by - dy * to]
      let sx = -dy, sy = dx, push = 42
      if (ga !== 'Investors' && gb !== 'Investors') { const mx = (ax + bx) / 2, my = (ay + by) / 2 + 22, off = mx * sx + my * sy, side = Math.abs(off) < 8 ? (sy < 0 ? 1 : -1) : Math.sign(off); sx *= side; sy *= side; const u = Math.max(0, Math.min(1, (-ax * dx - (ay + 22) * dy) / n)), miss = Math.hypot(ax + dx * n * u, ay + dy * n * u + 22); push = miss < 225 ? Math.max(24, (225 - Math.abs(off)) / 0.75) : 24 }
      return [p[0] + sx * push, p[1] + sy * push, q[0] + sx * push, q[1] + sy * push]
    })())
  }
  const curve = (l) => {
    const { a, b } = l
    if (a.g === b.g) { const dx = b.x - a.x, dy = b.y - a.y, c = [a.x + dx * 0.3 - dy * 0.28, a.y + dy * 0.3 + dx * 0.28, a.x + dx * 0.7 - dy * 0.28, a.y + dy * 0.7 + dx * 0.28]; return [X(a.x), Y(a.y), X(c[0]), Y(c[1]), X(c[2]), Y(c[3]), X(b.x), Y(b.y)] }
    if (a.g !== 'Investors' && b.g !== 'Investors') return arc({ l })
    const r = route(a.g, b.g), A = FIGURES[a.g].at, B = FIGURES[b.g].at, k = 0.16
    return [X(a.x), Y(a.y), X(r[0] + (a.x - A[0]) * k), Y(r[1] + (a.y - A[1]) * k), X(r[2] + (b.x - B[0]) * k), Y(r[3] + (b.y - B[1]) * k), X(b.x), Y(b.y)]
  }
  // All the money between two constellations is one ribbon: the more investments, the wider it is. Its strands are real
  // investments. Each leaves the investor's own star, joins the others on the way, and opens out again to land on the company's star.
  const ribbons = Object.values(links.reduce((all, l) => { const { a, b } = l; if (a.g !== b.g) (all[a.g + b.g] ??= { a: a.g, b: b.g, links: [], beat: rnd() * 6.283 }).links.push(l); return all }, {})).sort((p, q) => q.links.length - p.links.length)
  for (const rb of ribbons) {
    const c = route(rb.a, rb.b), A = FIGURES[rb.a], B = FIGURES[rb.b], edge = ([x, y], q, px, py) => { const n = Math.hypot(px - x, py - y) || 1; return [x + ((px - x) / n) * q, y + ((py - y) / n) * q] }
    const p = edge(A.at, A.r * 0.95, c[0], c[1]), q = edge(B.at, B.r * 0.95, c[2], c[3])
    rb.n = rb.links.length; rb.spine = [...p, ...c, ...q]
    // Stars on the near side and big stars first, and no star twice until all have had a turn, so the ends spread over the drawing.
    const used = new Map(), most = Math.max(1, Math.min(11, Math.round(Math.sqrt(rb.n) * 1.5))), pool = [...rb.links]; rb.strands = []
    while (rb.strands.length < most && pool.length) {
      const cost = ({ a, b }) => Math.hypot(a.x - p[0], a.y - p[1]) / A.r + Math.hypot(b.x - q[0], b.y - q[1]) / B.r - (a.corner ? 0.5 : 0) - (b.corner ? 0.5 : 0) + ((used.get(a) ?? 0) + (used.get(b) ?? 0)) * 0.9
      let best = 0; pool.forEach((l, i) => { if (cost(l) < cost(pool[best])) best = i })
      const [l] = pool.splice(best, 1); used.set(l.a, (used.get(l.a) ?? 0) + 1); used.set(l.b, (used.get(l.b) ?? 0) + 1); rb.strands.push(l)
    }
    // Side by side in the order they arrive, so they cross as little as possible.
    const nx = -(q[1] - p[1]), ny = q[0] - p[0]; rb.strands.sort((l, m) => (l.a.x + l.b.x - m.a.x - m.b.x) * nx + (l.a.y + l.b.y - m.a.y - m.b.y) * ny)
  }
  // At rest there is one line for each constellation: to the investors if they back it, or else to its biggest partner with a clear way there.
  // Everything else waits until someone points. A line is a real investment between two corner stars that face each other.
  const between = (g) => ribbons.filter((rb) => rb.a === g || rb.b === g)
  // Not through somebody else's drawing, with room to spare because the line will bow.
  const clear = ({ a, b }) => Object.entries(FIGURES).every(([g, F]) => { if (g === a || g === b || g === 'Investors') return true; const [ax, ay] = FIGURES[a].at, [bx, by] = FIGURES[b].at, dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((F.at[0] - ax) * dx + (F.at[1] - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(ax + dx * u - F.at[0], ay + dy * u - F.at[1]) > F.r * 1.7 })
  const trunks = [], taken = new Set()
  for (const g of Object.keys(FIGURES).filter((g) => g !== 'Investors')) {
    const mine = between(g), rb = mine.find((q) => q.a === 'Investors' && q.n >= 5) ?? mine.find((q) => q.a !== 'Investors' && !trunks.some((t) => t.rb === q) && clear(q)); if (!rb) continue
    const cost = ({ a, b }) => Math.hypot(a.x - b.x, a.y - b.y) + (a.corner ? 0 : 70) + (b.corner ? 0 : 70) + (taken.has(a) ? 90 : 0) + (taken.has(b) ? 90 : 0)
    const l = [...rb.links].sort((p, q) => cost(p) - cost(q))[0]; taken.add(l.a).add(l.b); trunks.push({ rb, l, g })
  }
  /** A calm arc from star to star. One that would cross the investors bows out around them. */
  function arc({ l: { a, b } }) {
    const dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 22, inside = a.g === 'Investors' || b.g === 'Investors', far = Math.hypot(mx, my) || 1
    const push = inside ? n * 0.14 : Math.max(n * 0.12, (215 - far) / 0.75), ux = inside ? -dy / n : mx / far, uy = inside ? dx / n : my / far
    return [X(a.x), Y(a.y), X(a.x + dx * 0.3 + ux * push), Y(a.y + dy * 0.3 + uy * push), X(a.x + dx * 0.7 + ux * push), Y(a.y + dy * 0.7 + uy * push), X(b.x), Y(b.y)]
  }
  function drawTrunk(x, t, strength) {
    const c = arc(t), wide = 0.9 + Math.sqrt(t.rb.n) * 0.17, f = x.createLinearGradient(c[0], c[1], c[6], c[7]); f.addColorStop(0, rgba(t.l.a.g, strength)); f.addColorStop(1, rgba(t.l.b.g, strength)); x.strokeStyle = f; x.lineCap = 'round'
    for (const [w, a] of [[wide * 7, 0.09], [wide, 0.85]]) { x.globalAlpha = a; x.lineWidth = w; x.beginPath(); x.moveTo(c[0], c[1]); x.bezierCurveTo(...c.slice(2)); x.stroke() } x.globalAlpha = 1
  }
  const soft = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
  /** Where strand `k` of a ribbon is at `t`, from its investor's star (0) to its company's star (1). */
  function along(rb, k, t, now) {
    const c = rb.spine, l = rb.strands[k], [px, py] = on(c, t), [ax, ay] = on(c, Math.max(0, t - 0.01)), [bx, by] = on(c, Math.min(1, t + 0.01)), n = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / n, ny = (bx - ax) / n
    const near = 1 - soft(t / 0.5), far = 1 - soft((1 - t) / 0.5), free = (1 - near) * (1 - far), slot = rb.strands.length > 1 ? k / (rb.strands.length - 1) - 0.5 : 0
    const o = free * (slot * (5 + Math.sqrt(rb.n) * 3.2) + Math.sin(t * 4 + rb.beat + now / 3600) * 5) + (1 - Math.max(near, far)) * Math.sin(now / 2600 + k * 0.7 + t * 6) * 1.4
    return [X(px + nx * o + (l.a.x - c[0]) * near + (l.b.x - c[6]) * far), Y(py + ny * o + (l.a.y - c[1]) * near + (l.b.y - c[7]) * far)]
  }
  function silk(x, rb, now, strength) {
    const N = 40, at = (k) => Array.from({ length: N + 1 }, (_, i) => along(rb, k, i / N, now)), all = rb.strands.map((_, k) => at(k)), c = rb.spine
    const tone = (stops) => { const f = x.createLinearGradient(X(c[0]), Y(c[1]), X(c[6]), Y(c[7])); for (const [u, g, a] of stops) f.addColorStop(u, rgba(g, Math.min(1, a * strength))); return f }
    x.lineWidth = 0.9; x.strokeStyle = tone([[0, rb.a, 0.5], [0.3, rb.a, 0.4], [0.65, rb.b, 0.42], [1, rb.b, 0.6]])
    x.beginPath(); for (const line of all) line.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke()
  }
  const on = (c, t) => { const u = 1 - t, m = u * u * u, n = 3 * u * u * t, o = 3 * u * t * t, p = t * t * t; return [m * c[0] + n * c[2] + o * c[4] + p * c[6], m * c[1] + n * c[3] + o * c[5] + p * c[7]] }
  const sprites = {}
  const glow = (g) => (sprites[g] ??= (() => { const s = document.createElement('canvas'); s.width = s.height = 128; const x = s.getContext('2d'), f = x.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, rgba(g, 1)); f.addColorStop(0.18, rgba(g, 0.5)); f.addColorStop(0.5, rgba(g, 0.1)); f.addColorStop(1, rgba(g, 0)); x.fillStyle = f; x.fillRect(0, 0, 128, 128); return s })())
  const shine = (x, g, px, py, r, a) => { x.globalAlpha = a; x.drawImage(glow(g), px - r, py - r, r * 2, r * 2); x.globalAlpha = 1 }
  function sheet(canvas, most = 2) { const dpr = Math.min(most, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H } const x = canvas.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); return x }

  // --- Names: beside their star, never on a line of a figure, on a star, or on another name ---
  function naming(x, taken, paths = []) {
    const dots = hot ? paths.flatMap((c) => Array.from({ length: 49 }, (_, i) => on(c, i / 48))) : trunks.flatMap((t) => { const c = arc(t); return Array.from({ length: 49 }, (_, i) => on(c, i / 48)) })
    const lines = figures.flatMap((f) => f.lines.flatMap((l) => l.slice(1).map((q, i) => [X(l[i][0]), Y(l[i][1]), X(q[0]), Y(q[1])]))), stars = nodes.filter((n) => !n.far).map((n) => [X(n.x), Y(n.y), size(n)])
    const crosses = (b) => lines.some(([ax, ay, bx, by]) => { for (let t = 0; t <= 1; t += 0.05) { const px = lerp(ax, bx, t), py = lerp(ay, by, t); if (px > b[0] && px < b[2] && py > b[1] && py < b[3]) return true } return false })
    return (n, font, tall, must) => {
      x.font = font; const m = x.measureText(n.name).width, px = X(n.x), py = Y(n.y), r = size(n) + 6; let best = null, cost = Infinity
      for (const far of must ? [r, r + 14, r + 30, r + 48] : [r, r + 9]) for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283, cx = px + Math.cos(a) * (far + m / 2), cy = py + Math.sin(a) * (far + tall / 2), b = [cx - m / 2 - 3, cy - tall / 2 - 1, cx + m / 2 + 3, cy + tall / 2 + 1]
        if (b[0] < 6 || b[2] > w - 6 || b[1] < 62 || b[3] > h - 84 || taken.some((o) => b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3])) continue
        const c = (crosses(b) ? 50 : 0) + stars.filter(([sx, sy, sr]) => sx > b[0] - sr && sx < b[2] + sr && sy > b[1] - sr && sy < b[3] + sr).length * 8 + (far - r) * 0.5 + Math.min(hot ? 40 : 18, dots.filter(([dx, dy]) => dx > b[0] && dx < b[2] && dy > b[1] && dy < b[3]).length * 3) + Math.abs(Math.sin(a)) * 2
        if (c < cost) { cost = c; best = { n, x: cx, y: cy, b, font, gap: far - r } }
      }
      if (!best || (!must && cost > 30)) return null
      taken.push(best.b); return best
    }
  }
  function write(x, p, tone, a = 1) { x.globalAlpha = a; x.font = p.font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#050a14d9'; x.lineWidth = 4; x.strokeText(p.n.name, p.x, p.y); x.fillStyle = tone; x.fillText(p.n.name, p.x, p.y); x.globalAlpha = 1 }

  function paintBack() {
    if (!back) return
    const x = sheet(back), g = x.createRadialGradient(w / 2, h * 0.47, 0, w / 2, h * 0.47, w * 0.7); g.addColorStop(0, '#0c1a30'); g.addColorStop(0.5, '#070f1e'); g.addColorStop(1, '#03060d'); x.fillStyle = g; x.fillRect(0, 0, w, h)
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 620; i++) { const b = r(); x.fillStyle = `rgba(214,228,255,${0.06 + b * b * 0.5})`; x.beginPath(); x.arc(r() * w, r() * h, b > 0.96 ? 1.2 : 0.6, 0, 7); x.fill() }
  }
  function paint() {
    if (!still) return
    const x = sheet(still), k = K(), quiet = hot ? 0.3 : 1, ready = Math.max(0, (grow - 0.7) / 0.3), here = (g) => (group && g !== group ? 0.3 : 1)
    // Rings around the investors, as on an old star chart.
    x.strokeStyle = '#9fc0ff'; for (const [r, a] of [[190, 0.13], [196, 0.07], [420, 0.055], [650, 0.045]]) { x.globalAlpha = a * ready; x.lineWidth = 1; x.beginPath(); x.arc(X(0), Y(-22), r * k, 0, 7); x.stroke() }
    x.globalAlpha = 0.2 * ready; for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.283, l = i % 10 ? 4 : 10; x.beginPath(); x.moveTo(X(Math.cos(a) * 196), Y(-22 + Math.sin(a) * 196)); x.lineTo(X(Math.cos(a) * (196 + l)), Y(-22 + Math.sin(a) * (196 + l))); x.stroke() } x.globalAlpha = 1
    x.globalCompositeOperation = 'lighter'
    for (const f of figures) {
      const a = ready * quiet * here(f.g), cx = X(f.at[0]), cy = Y(f.at[1])
      shine(x, f.g, cx, cy, f.r * 1.75 * k, 0.17 * a)
      const wash = x.createLinearGradient(cx, cy - f.r * k, cx, cy + f.r * k); wash.addColorStop(0, rgba(f.g, 0.17 * a)); wash.addColorStop(1, rgba(f.g, 0.03 * a)); x.fillStyle = wash
      const outline = f.lines[0]; x.beginPath(); outline.forEach((p, i) => (i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1])))); x.fill()
      // Lines stop short of their stars.
      for (const [wide, tone] of [[5, 0.1], [1, 0.8]]) { x.strokeStyle = rgba(f.g, tone * a); x.lineWidth = wide; x.lineCap = 'round'; x.beginPath(); for (const l of f.lines) l.slice(1).forEach((q, i) => { const p = l[i], ax = X(p[0]), ay = Y(p[1]), bx = X(q[0]), by = Y(q[1]), n = Math.hypot(bx - ax, by - ay), g = Math.min(8, n * 0.2) / n; x.moveTo(lerp(ax, bx, g), lerp(ay, by, g)); x.lineTo(lerp(bx, ax, g), lerp(by, ay, g)) }); x.stroke() }
    }
    const lit = hot && new Set([hot, ...hot.out.map((l) => l.b), ...hot.into.map((l) => l.a)])
    for (const n of nodes) {
      const [px, py] = place(n), r = size(n) * Math.sqrt(k), a = (lit ? (lit.has(n) ? 1 : 0.28) : 1) * (lit ? 1 : here(n.g)) * (n.far ? 0.45 : 1)
      shine(x, n.g, px, py, n.corner ? r * 5.5 + 3 : r * 3.6 + 2, (n.corner ? 0.85 : 0.6) * a); x.globalAlpha = a; x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, Math.max(0.6, r * 0.5), 0, 7); x.fill()
      if (n.d > 12 && ready) { x.strokeStyle = rgba(n.g, 0.75 * a); x.lineWidth = 0.9; const s = r * 3.4; x.beginPath(); x.moveTo(px - s, py); x.lineTo(px + s, py); x.moveTo(px, py - s); x.lineTo(px, py + s); x.stroke() }
      x.globalAlpha = 1
    }
    x.globalCompositeOperation = 'source-over'
    if (ready < 1) return
    const taken = []
    for (const f of figures) {
      const y = Y(f.at[1] + f.r * (f.g === 'Other AI' ? 0.72 : f.g === 'Cloud & data' ? 0.66 : 1.02)) + 22, a = hot ? 0.5 : here(f.g), t = `italic 480 ${Math.round(23 * Math.min(1.25, Math.sqrt(k)))}px ${SERIF}`
      x.font = t; const m = x.measureText(f.say).width; f.label = [X(f.at[0]) - m / 2 - 8, y - 15, X(f.at[0]) + m / 2 + 8, y + 15]; taken.push(f.label); write(x, { n: { name: f.say }, x: X(f.at[0]), y, font: t }, `rgb(${f.c.map((v) => Math.round(lerp(v, 255, 0.35)))})`, a)
    }
    const name = naming(x, taken, hot ? [...hot.out, ...hot.into].map(curve) : [])
    if (hot) {
      hotName = name(hot, `560 20px ${SERIF}`, 23, true)
      litNames = [...lit].filter((n) => n !== hot).sort((a, b) => b.d - a.d).slice(0, Math.round(16 * cam.k ** 1.6)).map((n) => name(n, `520 13px ${SANS}`, 15, true)).filter(Boolean)
    } else {
      litNames = []
      const many = {}; for (const n of [...nodes].sort((a, b) => b.d - a.d)) { if (!n.d || (many[n.g] ?? 0) >= (n.g === 'Investors' ? 4 : 3) * cam.k ** 2) continue; const px = X(n.x), py = Y(n.y); if (px < 0 || px > w || py < 0 || py > h) continue; const p = name(n, `${n.d > 12 ? 600 : 460} 12.5px ${SANS}`, 15); if (p) { many[n.g] = (many[n.g] ?? 0) + 1; write(x, p, n.d > 12 ? '#fff' : '#dce6f8', here(n.g)) } }
    }
  }

  // --- The moving layer: money on its way, a lit investor's paths growing out, and a slow twinkle ---
  let last = 0
  function comet(x, at, t, g, big) {
    const [s, e] = [at(0), at(1)], long = 46 / (Math.hypot(e[0] - s[0], e[1] - s[1]) || 1), from = Math.max(0, t - long), seen = Math.min(1, t * 8, (1 - t) * 8), p = at(t), q = at(from), f = x.createLinearGradient(q[0], q[1], p[0], p[1])
    f.addColorStop(0, rgba(g, 0)); f.addColorStop(1, `rgba(255,255,255,${0.9 * seen})`); x.strokeStyle = f; x.lineWidth = 1.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(...q); for (let i = 1; i <= 6; i++) x.lineTo(...at(lerp(from, t, i / 6))); x.stroke()
    shine(x, g, p[0], p[1], big, 0.9 * seen)
  }
  // The ribbons drift slowly, so a dozen pictures a second are enough, and none while they are dimmed behind a chosen star.
  let woven = 0, settled = ''
  function weave(now) {
    const open = Math.max(0, (grow - 0.9) / 0.1), fresh = calm ? 1 : Math.min(1, (now - since) / 450), state = [w, h, cam.x, cam.y, cam.k, hot?.id, group].join()
    if (!open || (state === settled && fresh === 1 && (hot || calm || now - woven < 80))) return
    woven = now; if (fresh === 1 && open === 1) settled = state
    const x = sheet(cloth, 1.5); x.globalCompositeOperation = 'lighter'
    const rest = open * (hot ? 1 - fresh : group ? 1 - fresh : 1)
    if (rest > 0.01) for (const t of trunks) drawTrunk(x, t, rest)
    // Pointing at a constellation opens its own line into the investments it stands for.
    if (group) for (const rb of group === 'Investors' ? trunks.filter((t) => t.rb.a === 'Investors').map((t) => t.rb) : [trunks.find((t) => t.g === group)?.rb].filter(Boolean)) silk(x, rb, calm ? 0 : now, 1.5 * fresh)
  }
  function move(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (grow < 1) { grow = Math.min(1, (now - born) / 2300); paint() }
    const x = sheet(top); x.globalCompositeOperation = 'lighter'
    weave(now)
    if (hot) {
      const t = calm ? 1 : ease(Math.min(1, (now - since) / 650))
      const named = new Set(litNames.map((p) => p.n))
      for (const [i, l] of [...hot.out, ...hot.into].entries()) {
        const main = named.has(l.a === hot ? l.b : l.a) ? 1 : 0.38
        // Always from the investor to the company, because that is the way the money went.
        const c = curve(l), A = FIGURES[l.a.g === l.b.g ? l.a.g : 'Investors'].c, B = FIGURES[l.b.g].c, N = 36, pts = Array.from({ length: N + 1 }, (_, s) => on(c, (s / N) * t))
        x.lineCap = 'round'; x.globalCompositeOperation = 'lighter'; x.strokeStyle = rgba(l.b.g, 0.07); x.lineWidth = 6 * main; x.beginPath(); pts.forEach((p, s) => (s ? x.lineTo(...p) : x.moveTo(...p))); x.stroke()
        x.globalCompositeOperation = 'source-over'
        // Thin where the ribbon is crowded, a little fuller as it reaches the company.
        x.globalAlpha = main
        for (let s = 0; s < N; s++) { const u = ((s + 0.5) / N) * t, m = Math.min(1, u * 1.5); x.strokeStyle = `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], m)))})`; x.lineWidth = lerp(0.7, 1.7, u); x.beginPath(); x.moveTo(...pts[s]); x.lineTo(...pts[s + 1]); x.stroke() }
        x.globalAlpha = 1
        x.globalCompositeOperation = 'lighter'
        if (!calm && t === 1 && main === 1) comet(x, (t) => on(c, t), (now / 3600 + i * 0.237) % 1, l.b.g, 6)
      }
      x.globalCompositeOperation = 'source-over'; const a = Math.max(0, (t - 0.6) / 0.4)
      for (const p of litNames) { if (p.gap > 8) { x.globalAlpha = 0.5 * a; x.strokeStyle = '#dce6f8'; x.lineWidth = 0.8; const px = X(p.n.x), py = Y(p.n.y), ex = Math.max(p.b[0], Math.min(p.b[2], px)), ey = Math.max(p.b[1], Math.min(p.b[3], py)); x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke() } write(x, p, '#fff', a) }
      if (hotName) write(x, hotName, '#fff')
    } else if (grow === 1 && !calm && !group) trunks.forEach((t, i) => { const c = arc(t); comet(x, (u) => on(c, u), (now / 5200 + i * 0.381) % 1, t.l.b.g, 7) })
    if (grow === 1 && !calm) { x.globalCompositeOperation = 'lighter'; for (const n of nodes) if (n.corner && !hot) shine(x, n.g, X(n.x), Y(n.y), size(n) * 8 * Math.sqrt(K()), 0.22 + 0.22 * Math.sin(now / 900 + n.beat)) }
    frame = requestAnimationFrame(move)
  }
  let frame = 0
  $effect(() => { if (!top) return; born = last = performance.now(); frame = requestAnimationFrame(move); return () => cancelAnimationFrame(frame) })
  $effect(() => { void [w, h, back]; paintBack() })
  $effect(() => { void [w, h, hot, group, still]; since = performance.now(); paint() })
  $effect(() => { Promise.all([`italic 480 23px Newsreader`, `560 20px Newsreader`, `520 13px 'Libre Franklin'`].map((f) => document.fonts.load(f))).then(paint) })
  // Until someone takes over, the sky shows a few investors by itself.
  const TOUR = ['nvidia', 'andreessen-horowitz', 'sequoia-capital', 'softbank'].map((id) => by.get(id)).filter(Boolean)
  $effect(() => { if (!touring) return; let i = 0, t = setTimeout(function next() { hot = i % 2 ? null : TOUR[(i / 2) % TOUR.length]; t = setTimeout(next, i++ % 2 ? 1800 : 4200) }, 3400); return () => clearTimeout(t) })

  // --- Pointing, dragging, zooming ---
  let grip = null
  function over(e) {
    if (touring) { if (Math.abs(e.movementX) + Math.abs(e.movementY) < 1) return; touring = false; hot = null }
    if (grip) { if (Math.hypot(e.clientX - grip.x, e.clientY - grip.y) > 4) grip.far = true; if (grip.far) { cam.x = grip.cx + (e.clientX - grip.x) / K(); cam.y = grip.cy + (e.clientY - grip.y) / K(); paint() } return }
    if (!calm) back.style.transform = `scale(1.03) translate(${(0.5 - e.clientX / w) * 16}px, ${(0.5 - e.clientY / h) * 12}px)`
    if (held) return
    let best = null, far = 15; for (const n of nodes) { if (!ties(n)) continue; const d = Math.hypot(X(n.x) - e.clientX, Y(n.y) - e.clientY) - size(n); if (d < far) { far = d; best = n } }
    hot = best; group = best ? null : figures.find(({ label: b }) => b && e.clientX > b[0] && e.clientX < b[2] && e.clientY > b[1] && e.clientY < b[3])?.g ?? null
  }
  function press(e) { touring = false; grip = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y } }
  function release(e) { const g = grip; grip = null; if (!g || g.far) return; const was = held; held = null; over(e); held = hot && hot !== was ? hot : null }
  function wheel(e) { e.preventDefault(); touring = false; const px = (e.clientX - w / 2) / K() - cam.x, py = (e.clientY - (h - 40) / 2) / K() - cam.y; cam.k = Math.max(0.85, Math.min(6, cam.k * Math.exp(-e.deltaY * 0.0015))); cam.x = (e.clientX - w / 2) / K() - px; cam.y = (e.clientY - (h - 40) / 2) / K() - py; paint() }
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`
  const says = $derived(hot && [hot.out.length && `Backs ${count(hot.out.length, 'company', 'companies')}`, hot.into.length && `Backed by ${count(hot.into.length, 'investor', 'investors')}`].filter(Boolean).join(' · '))
  // For the check script.
  window.sky = { nodes, find: (id) => { const n = by.get(id); return { x: X(n.x), y: Y(n.y), lit: ties(n) } }, names: () => litNames.length, trunks: trunks.map((t) => `${t.l.a.name} > ${t.l.b.name} (${t.rb.a} > ${t.rb.b}, ${t.rb.n})`), gap: () => Math.max(...trunks.map((t) => { const c = arc(t); return Math.hypot(c[0] - X(t.l.a.x), c[1] - Y(t.l.a.y)) + Math.hypot(c[6] - X(t.l.b.x), c[7] - Y(t.l.b.y)) })), get touring() { return touring } }
</script>

<svelte:window bind:innerWidth={w} bind:innerHeight={h} onpointerup={release} onkeydown={(e) => { if (e.key === 'Escape') held = hot = null }} />
<canvas bind:this={back} style="transform: scale(1.03)"></canvas><canvas bind:this={cloth}></canvas><canvas bind:this={still}></canvas>
<canvas bind:this={top} onpointermove={over} onpointerdown={press} onwheel={wheel} style:cursor={hot || group ? 'pointer' : 'grab'}></canvas>
<header><b>The AI Backer Index</b><span>Compare</span><span>About</span></header>
<div class="c-say">{#if hot}<b>{hot.name}</b><span>{says}</span>{#if ties(hot) > 16}<span>Zoom in for more names</span>{/if}{:else if group}<b>{FIGURES[group].say}</b><span>{count(nodes.filter((n) => n.g === group).length, 'star', 'stars')}</span>{:else}<b>Follow the money</b><span>Point at a star. Click to keep it lit.</span>{/if}</div>
<p class="c-ask">Who invested in both <u>OpenAI</u> and <u>Anthropic</u>? <em>19 investors →</em></p>

<style>
  canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; touch-action: none; }
  header { position: fixed; top: 0; left: 0; display: flex; gap: 26px; align-items: center; height: 60px; padding: 0 28px; border: 0; background: none; color: #bccbe6; font-size: 14px; pointer-events: none; } header b { font: 500 21px Newsreader, serif; color: #fff; }
  .c-say { position: fixed; left: 28px; bottom: 22px; display: grid; gap: 2px; padding-left: 14px; border-left: 2px solid #ffcb6b; color: #bccbe6; font-size: 14px; pointer-events: none; } .c-say b { font: 500 25px/1.1 Newsreader, serif; color: #fff; }
  .c-ask { position: fixed; right: 28px; bottom: 20px; margin: 0; padding: 9px 10px 9px 20px; border: 1px solid #ffcb6b55; border-radius: 6px; background: #081120e6; font: 440 18px/24px Newsreader, serif; color: #fff; white-space: nowrap; } .c-ask u { text-decoration-color: #ffcb6b; text-underline-offset: 4px; } .c-ask em { margin-left: 12px; padding: 7px 13px; border-radius: 4px; background: #ffcb6b; color: #0a1220; font: 600 13px 'Libre Franklin', sans-serif; }
</style>
