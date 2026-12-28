<script>
  import { pairOf, roundsOf, usd, PINK, BLUE, GOLD } from './pair.js'
  let { atlas, evidence } = $props()
  const { shared } = pairOf(atlas, evidence)
  let hot = $state('nvidia')
  const W = 1440, H = 900, X0 = 400, X1 = 1345, TOP = 318, LOW = 590, AXIS = 818
  const rows = [['openai', TOP, PINK, 'OpenAI'], ['anthropic', LOW, BLUE, 'Anthropic']].map(([id, y, c, name]) => ({ id, y, c, name, list: roundsOf(atlas, id) }))
  // A busy year is given more room than a quiet one.
  const years = [2021, 2022, 2023, 2024, 2025, 2026], weight = years.map((y) => 1 + rows.flatMap((r) => r.list).filter((r) => +r.date.slice(0, 4) === y).length * 1.3), total = weight.reduce((a, b) => a + b)
  const start = years.map((_, i) => X0 + ((X1 - X0) * weight.slice(0, i).reduce((a, b) => a + b, 0)) / total), wide = weight.map((v) => ((X1 - X0) * v) / total)
  const x = (d) => { const i = +d.slice(0, 4) - 2021, f = (+d.slice(5, 7) - 1 + (+d.slice(8, 10) - 1) / 31) / 12; return start[i] + wide[i] * f }
  const r = (b) => (b ? Math.max(4, Math.sqrt(b) * 6.4) : 8)
  const balls = rows.flatMap((row) => { const done = []; return [...row.list].sort((p, q) => (q.raised ?? 0) - (p.raised ?? 0)).map((o) => { let bx = x(o.date), y = row.y, rr = r(o.raised); for (let k = 0; k < 40 && done.some((d) => Math.hypot(d.x - bx, d.y - y) < d.r + rr + 24); k++) y = row.y + (row.id === 'openai' ? -1 : 1) * (k + 1) * 6; const b = { ...o, x: bx, y, r: rr, beside: y !== row.y && rr <= 30, c: row.c, who: shared.filter((s) => s.rounds.has(o.key)) }; done.push(b); return b }) })
  const rowY = (i) => 176 + i * 32.4
  const month = (d) => new Date(d + 'T12:00').toLocaleDateString('en', { month: 'short', year: 'numeric' })
  // All threads run together between the two rows, then turn off to their round. The dates are on the other side, so none is crossed.
  const thread = (i, b) => {
    const y = rowY(i), up = b.c === PINK, d = i - 9, ex = b.x + (d / 9) * b.r * 0.55, ey = b.y + (up ? 1 : -1) * Math.sqrt(b.r ** 2 - (ex - b.x) ** 2)
    // The stream narrows and rises a little on its way, like water, instead of running straight.
    const y1 = 462 + d * 2.6, turn = Math.max(420, b.x - 230), y2 = 446 + d * 1.1, far = turn - 400
    return `M254 ${y}C330 ${y} 318 ${y1} 400 ${y1}C${400 + far * 0.4} ${y1} ${turn - far * 0.4} ${y2} ${turn} ${y2}C${turn + (ex - turn) * 0.72} ${y2} ${ex} ${lerp(y2, ey, 0.12)} ${ex} ${ey}`
  }
  const lerp = (a, b, t) => a + (b - a) * t
  const me = $derived(shared.find((s) => s.id === hot))
</script>
<svg viewBox="0 0 {W} {H}">
  <defs>{#each [['pk', PINK], ['bl', BLUE]] as [id, c]}<linearGradient id="t-{id}" gradientUnits="userSpaceOnUse" x1="254" x2="1100"><stop stop-color={GOLD} /><stop offset=".35" stop-color={GOLD} /><stop offset="1" stop-color={c} /></linearGradient>{/each}{#each [['pk', PINK], ['bl', BLUE]] as [id, c]}<radialGradient id="g-{id}" cx=".4" cy=".35"><stop stop-color="#fff" stop-opacity=".7" /><stop offset=".3" stop-color={c} stop-opacity=".85" /><stop offset="1" stop-color={c} stop-opacity=".16" /></radialGradient>{/each}<radialGradient id="bg" cy=".45"><stop stop-color="#0c1a30" /><stop offset="1" stop-color="#03060d" /></radialGradient></defs>
  <rect width={W} height={H} fill="url(#bg)" />
  <text x="28" y="38" class="r-brand">The AI Backer Index</text>
  <text x="28" y="98" class="r-h">Who invested in both <tspan fill={PINK}>OpenAI</tspan> and <tspan fill={BLUE}>Anthropic</tspan>?</text>
  <text x="28" y="138" class="r-s"><tspan fill={GOLD} class="r-n">{shared.length}</tspan> investors. Each circle is a funding round, sized by the money raised. Point at a name to follow it.</text>
  {#each years as y, i}<line x1={start[i]} x2={start[i]} y1="180" y2={AXIS} stroke="#fff" opacity=".07" /><line x1={start[i] + 3} x2={start[i] + wide[i] - 3} y1={AXIS} y2={AXIS} stroke="#fff" stroke-width="2" opacity=".5" /><text x={start[i] + 4} y={AXIS + 24} class="r-y">{y}</text>{/each}
  {#each rows as row}<line x1={X0} x2={X1} y1={row.y} y2={row.y} stroke={row.c} opacity=".28" stroke-dasharray="2 5" /><text x={X0 + 6} y={row.y - 14} class="r-c" fill={row.c}>{row.name}</text>{/each}
  {#each shared as s, i}{#each balls.filter((b) => s.rounds.has(b.key)) as b}<path d={thread(i, b)} fill="none" stroke="url(#t-{b.c === PINK ? 'pk' : 'bl'})" stroke-width=".7" opacity={hot ? 0.3 : 0.5} />{/each}{/each}
  {#each shared.filter((s) => s.id === hot) as s (s.id)}{#each balls.filter((b) => s.rounds.has(b.key)) as b}{@const d = thread(shared.indexOf(s), b)}<path {d} class="r-hot" pathLength="1" fill="none" stroke={b.c} stroke-width="7" opacity=".14" /><path {d} class="r-hot" pathLength="1" fill="none" stroke="url(#t-{b.c === PINK ? 'pk' : 'bl'})" stroke-width="2" />{/each}{/each}
  {#each balls as b}{@const on = me?.rounds.has(b.key)}<g opacity={me && !on ? 0.72 : 1}>
    <circle cx={b.x} cy={b.y} r={b.r} fill={b.raised ? `url(#g-${b.c === PINK ? 'pk' : 'bl'})` : 'none'} stroke={on ? GOLD : b.c} stroke-width={on ? 2.5 : 1} stroke-dasharray={b.raised ? undefined : '3 3'} />
    {#if b.r > 30}<text x={b.x} y={b.y + 6} class="r-in">{usd(b.raised)}</text>{/if}
    {#if b.beside}<text x={b.x + b.r + 9} y={b.y + 5} class="r-d r-side">{usd(b.raised)} <tspan class="r-when">{month(b.date)}</tspan></text>{:else}<text x={b.x} y={b.c === PINK ? b.y - b.r - 24 : b.y + b.r + 18} class="r-d">{b.r > 30 ? '' : b.raised ? `${usd(b.raised)} ` : 'not stated '}</text><text x={b.x} y={b.c === PINK ? b.y - b.r - 9 : b.y + b.r + (b.r > 30 ? 18 : 33)} class="r-m">{b.key.endsWith('ipo') ? 'IPO, ' : ''}{month(b.date)}</text>{/if}</g>{/each}
  {#each shared as s, i}<!-- svelte-ignore a11y_no_static_element_interactions --><g onpointerenter={() => (hot = s.id)} style="cursor:pointer"><rect x="20" y={rowY(i) - 16} width="240" height="32" fill="transparent" /><circle cx="254" cy={rowY(i)} r={hot === s.id ? 5 : 2.5} fill={GOLD} /><text x="240" y={rowY(i) + 6} class="r-name" fill={hot === s.id ? GOLD : '#ece8fb'}>{s.name}</text></g>{/each}
</svg>
<style>
  svg { position: fixed; inset: 0; width: 100vw; height: 100vh; font-family: 'Libre Franklin', sans-serif; }
  .r-brand { font: 500 21px Newsreader, serif; fill: #fff; } .r-h { font: 440 36px Newsreader, serif; fill: #fff; letter-spacing: -.02em; } .r-s { font-size: 15px; fill: #b9b4d2; } .r-n { font: 500 24px Newsreader, serif; }
  .r-y { font: 440 17px Newsreader, serif; fill: #cfcae6; } .r-c { font: 500 22px Newsreader, serif; } .r-in { font: 500 22px Newsreader, serif; fill: #fff; paint-order: stroke; stroke: #0c081899; stroke-width: 4px; text-anchor: middle; } .r-d { font: 500 15px Newsreader, serif; fill: #fff; text-anchor: middle; } .r-side { text-anchor: start; } .r-when { font: 400 12px 'Libre Franklin', sans-serif; fill: #b9b4d2; } .r-m { font-size: 12px; fill: #b9b4d2; text-anchor: middle; } .r-name { font: 440 17px Newsreader, serif; text-anchor: end; }
  .r-hot { stroke-dasharray: 1; animation: run .8s ease-out; } @keyframes run { from { stroke-dashoffset: 1; } } @media (prefers-reduced-motion: reduce) { .r-hot { animation: none; } }
</style>
