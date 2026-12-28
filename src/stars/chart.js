// The star chart: a fixed place for every backed company, and the figure each investor draws between the companies it backs.
import { GOLD, random, short, wide } from './draw.svelte.js'
export const CX = 786, CY = 484, R = 306
export const TINT = { 'Model labs': '#ff7f92', 'Big tech': '#7fa8ff', 'Chips & hardware': '#5fe39a', 'Cloud & data': '#5fd6ee', 'Robotics & vehicles': '#ffa24f', Applications: '#c08cff', 'Other AI': '#c6e25f' }
const SAY = { 'Chips & hardware': 'Chips', 'Robotics & vehicles': 'Robotics' }
export const tone = (g) => TINT[g] ?? GOLD, say = (g) => SAY[g] ?? g
export const polar = (a, r) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r]

const charts = new WeakMap()
/** Gives every company its place, once. */
export function chartOf(data) {
  if (charts.has(data)) return charts.get(data)
  const { investors, companies: stars } = data, rnd = random(29)

  // --- Places: a slice for each kind of company; the more investors a company has, the nearer it is to the middle ---
  const ORDER = ['Model labs', 'Big tech', 'Chips & hardware', 'Cloud & data', 'Robotics & vehicles', 'Applications', 'Other AI'].filter((g) => stars.some((s) => s.g === g))
  const weight = ORDER.map((g) => 6 + stars.filter((s) => s.g === g).length), whole = weight.reduce((a, b) => a + b), slices = []
  let from = -Math.PI * 0.86
  ORDER.forEach((g, i) => { const span = (weight[i] / whole) * Math.PI * 2; slices.push({ g, a: from + 0.02, b: from + span - 0.02 }); from += span })
  stars.forEach((s, i) => { const k = slices.find((q) => q.g === s.g); s.size = 1.7 + Math.sqrt(s.by.size) * 0.85; s.r0 = 60 + (R - 80) * Math.sqrt((i + 0.5) / stars.length); s.r = s.r0; s.a = k.a + (k.b - k.a) * (0.08 + 0.84 * rnd()); s.k = k })
  for (let t = 0; t < 280; t++) for (let i = 0; i < stars.length; i++) for (let j = i + 1; j < stars.length; j++) {
    const p = stars[i], q = stars[j], [px, py] = polar(p.a, p.r), [qx, qy] = polar(q.a, q.r), d = Math.hypot(px - qx, py - qy) || 0.1, want = 15 + (p.size + q.size) * 2.2; if (d >= want) continue
    const f = ((want - d) / d) * 0.25; for (const [s, x, y] of [[p, px - (qx - px) * f, py - (qy - py) * f], [q, qx + (qx - px) * f, qy + (qy - py) * f]]) { const pad = Math.min((s.k.b - s.k.a) / 2, 0.12, 9 / s.r); let a = Math.atan2(y - CY, x - CX); while (a < s.k.a) a += Math.PI * 2; while (a > s.k.a + Math.PI * 2) a -= Math.PI * 2; if (a > s.k.b + 1) a = s.k.a; s.a = Math.max(s.k.a + pad, Math.min(s.k.b - pad, a)); s.r = Math.max(s.r0 - 16, Math.min(Math.min(R - 18, s.r0 + 16), Math.hypot(x - CX, y - CY))) }
  }
  for (const s of stars) [s.x, s.y] = polar(s.a, s.r)

  // --- A figure: the investor's own star takes a clear spot among its companies, and the shortest set of lines joins them all. Such lines never cross. ---
  const made = new Map(), kept = []
  function figure(me) {
    if (made.has(me)) return made.get(me)
    const has = me.backs, own = [...has.keys()], mx = own.reduce((n, s) => n + s.x, 0) / own.length, my = own.reduce((n, s) => n + s.y, 0) / own.length, turn = random([...me.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7))() * 6.283, tx = mx * 0.8 + CX * 0.2 + Math.cos(turn) * 55, ty = my * 0.8 + CY * 0.2 + Math.sin(turn) * 55
    let hub = null; for (let y = CY - R * 0.82; y < CY + R * 0.82; y += 9) for (let x = CX - R * 0.82; x < CX + R * 0.82; x += 9) { if (Math.hypot(x - CX, y - CY) > R * 0.82) continue
      let c = Math.hypot(x - tx, y - ty); for (const s of stars) { const d = Math.hypot(s.x - x, s.y - y), low = Math.abs(s.x - x) < 56 && s.y > y - 6 && s.y < y + 46, want = has.has(s) ? 58 : 24; if (d < want) c += (want - d) * 7; if (low) c += has.has(s) ? 120 : 14 }
      for (const o of kept) { const d = Math.hypot(o.x - x, o.y - y); if (d < 52) c += (52 - d) * 6 }
      if (!hub || c < hub.c) hub = { hub: true, id: `hub-${me.id}`, x, y, c, size: 7 } }
    if (kept.length < 40) kept.push(hub)
    const left = [...own], done = [{ s: hub, at: 0 }], lines = []
    while (left.length) { let best = null; for (const p of done) for (const s of left) { const d = Math.hypot(p.s.x - s.x, p.s.y - s.y); if (!best || d < best.d) best = { p, s, d } } lines.push({ a: best.p.s, b: best.s, d: best.d, from: best.p.at }); done.push({ s: best.s, at: best.p.at + best.d }); left.splice(left.indexOf(best.s), 1) }
    const far = Math.max(1, ...done.map((p) => p.at)), f = { me, id: me.id, name: me.name, n: own.length, has, hub, when: new Map(done.map((p) => [p.s, p.at / far])), lines: lines.map((l) => ({ ...l, from: l.from / far, d: l.d / far })) }
    const most = Object.entries(own.reduce((n, s) => ({ ...n, [s.g]: (n[s.g] ?? 0) + 1 }), {})).sort((p, q) => q[1] - p[1])[0][0]; f.tone = tone(most)
    const xs = own.map((s) => s.x).concat(hub.x), ys = own.map((s) => s.y).concat(hub.y), bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by, k = Math.min(40 / Math.max(60, bw), 32 / Math.max(48, bh)); f.mini = (s) => [24 + (s.x - bx - bw / 2) * k, 20 + (s.y - by - bh / 2) * k]
    made.set(me, f); return f
  }

  // Its name goes where no line and no star of its own runs: below, above, or beside. `big` is how much larger the words are where the chart itself is small.
  function sign({ me, has, hub, lines }, big = 1) { const own = [...has.keys()]; const m = wide(short(me.name), 21 * big), spots = [[0, 27 * (big > 1 ? 1.35 : 1)], [0, -39 * (big > 1 ? 1.2 : 1)], [m / 2 + 28, -6], [-m / 2 - 28, -6]].map(([dx, dy], i) => { const x = hub.x + dx, y = hub.y + dy, b = [x - m / 2 - 3, y + 1 - 11 * big, x + m / 2 + 3, y + 1 + 11 * big]; let c = i * 0.5 + (Math.hypot(Math.abs(x - CX) + m / 2, y - CY) > R - 8 ? 60 : 0); for (const l of lines) for (let t = 0; t <= 1; t += 0.03) { const px = l.a.x + (l.b.x - l.a.x) * t, py = l.a.y + (l.b.y - l.a.y) * t; if (px > b[0] && px < b[2] && py > b[1] && py < b[3]) c += 3 } for (const s of own) if (s.x > b[0] - 10 && s.x < b[2] + 10 && s.y > b[1] - 10 && s.y < b[3] + 10) c += 25; return { x, y, b, c } }); return spots.reduce((p, q) => (q.c < p.c ? q : p)) }

  // The forty busiest investors keep their stars apart, so any two of them can be compared.
  investors.slice(0, 40).forEach(figure)
  const chart = { stars, slices, ORDER, figure, sign }
  charts.set(data, chart); return chart
}
