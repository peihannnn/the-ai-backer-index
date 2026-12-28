<script>
  // Throwaway: Compare 1. Everyone who backed both is in the middle; each company's rounds are a wing. Time runs down.
  import { pairOf, roundsOf, usd, PINK, BLUE, GOLD } from './pair.js'
  let { atlas, evidence } = $props()
  const { shared } = pairOf(atlas, evidence), W = 1440, H = 900, MID = 720, HALF = 124, TOP = 176, GAP = 17
  const r = (b) => (b ? Math.max(4, Math.sqrt(b) * 5.7) : 7)
  const sides = [['openai', 'OpenAI', PINK, -1, 318], ['anthropic', 'Anthropic', BLUE, 1, 1122]].map(([id, name, c, dir, x]) => ({ id, name, c, dir, x, list: roundsOf(atlas, id).sort((a, b) => a.date.localeCompare(b.date)) }))
  // A year is as tall as its fuller side needs. Inside a year the rounds are in order, not to scale.
  const years = [...new Set(sides.flatMap((s) => s.list.map((o) => o.date.slice(0, 4))))].sort(), of = (s, y) => s.list.filter((o) => o.date.startsWith(y))
  const need = (s, y) => of(s, y).reduce((n, o) => n + Math.max(30, r(o.raised) * 2) + GAP, 0)
  const tall = years.map((y) => Math.max(34, ...sides.map((s) => need(s, y)))), fit = Math.min(1, (H - 24 - TOP) / tall.reduce((a, b) => a + b))
  const starts = years.map((_, i) => TOP + tall.slice(0, i).reduce((a, b) => a + b, 0) * fit)
  const balls = sides.flatMap((s) => years.flatMap((y, i) => { const mine = of(s, y), free = (tall[i] - need(s, y)) / (mine.length + 1); let at = starts[i]; return mine.map((o) => { const h = Math.max(30, r(o.raised) * 2) + GAP; at += (free + h / 2) * fit; const b = { ...o, side: s, c: s.c, dir: s.dir, r: r(o.raised) * fit, y: at, x: s.x + s.dir * (o.raised > 20 ? 0 : 26), who: shared.filter((q) => q.rounds.has(o.key)) }; at += (h / 2) * fit; return b }) }))
  const step = (H - 60 - TOP) / (shared.length - 1), rowY = (i) => TOP + 14 + i * step
  const month = (o) => (o.key.endsWith('ipo') ? 'IPO, ' : '') + new Date(o.date + 'T12:00').toLocaleDateString('en', { month: 'short', year: 'numeric' })
  // Each thread lands on its own place on the inner edge of the round, in the order of the names, so threads to one round never cross.
  const threads = balls.flatMap((b) => b.who.map((s, k) => {
    const i = shared.indexOf(s), x0 = MID + b.dir * HALF, y0 = rowY(i), a = b.who.length > 1 ? (k / (b.who.length - 1) - 0.5) * 1.9 : 0, x1 = b.x - b.dir * Math.cos(a) * b.r, y1 = b.y + Math.sin(a) * b.r, d = x1 - x0
    return { s, b, key: s.id + b.key, d: `M${x0} ${y0}C${x0 + d * 0.5} ${y0} ${x1 - d * 0.46} ${b.y + (y1 - b.y) * 1.5} ${x1} ${y1}` }
  }))
  let hot = $state(null), ball = $state(null)
  const any = $derived(hot || ball), lit = (t) => t.s.id === hot || t.b.key === ball
  const named = (s) => s.id === hot || balls.some((b) => b.key === ball && b.who.includes(s)), ringed = (b) => b.key === ball || b.who.some((s) => s.id === hot)
  const says = $derived(ball ? ((b) => `${b.side.name}, ${month(b)}: ${b.who.length} of these ${shared.length} took part`)(balls.find((b) => b.key === ball)) : hot ? `${shared.find((s) => s.id === hot).name}: ${threads.filter((t) => t.s.id === hot).length} dated rounds across the two` : 'Each circle is a funding round, sized by the money raised. Point at a name or a circle.')
</script>
<svg viewBox="0 0 {W} {H}">
  <defs>
    {#each [['pk', PINK, 442, 594], ['bl', BLUE, 998, 846]] as [id, c, out, inn]}
      <linearGradient id="w-{id}" gradientUnits="userSpaceOnUse" x1={inn} x2={out}><stop stop-color={GOLD} /><stop offset="1" stop-color={c} /></linearGradient>
      <radialGradient id="o-{id}"><stop stop-color={c} stop-opacity=".1" /><stop offset=".72" stop-color={c} stop-opacity=".24" /><stop offset="1" stop-color={c} stop-opacity=".62" /></radialGradient>
      <radialGradient id="a-{id}"><stop offset=".55" stop-color={c} stop-opacity=".3" /><stop offset="1" stop-color={c} stop-opacity="0" /></radialGradient>
    {/each}
    <radialGradient id="w-bg" cy=".5"><stop stop-color="#0c1a30" /><stop offset=".55" stop-color="#070f1e" /><stop offset="1" stop-color="#03060d" /></radialGradient>
  </defs>
  <rect x="-2000" y="-1000" width="6000" height="4000" fill="url(#w-bg)" />
  <text x="28" y="38" class="w-brand">The AI Backer Index</text>
  <text x={MID} y="104" class="w-h">Who invested in both <tspan fill={PINK}>OpenAI</tspan> and <tspan fill={BLUE}>Anthropic</tspan>?</text>
  <text x={MID} y="138" class="w-s">{says}</text>
  {#each years as y, i}{#if i}<line x1="70" x2="1370" y1={starts[i]} y2={starts[i]} stroke="#9fc0ff" opacity=".07" />{/if}<text x="28" y={starts[i] + 20} class="w-y">{y}</text>{/each}
  {#each sides as s}<text x={s.x} y="152" class="w-c" fill={s.c}>{s.name}</text>{/each}
  {#each threads as t, i (t.key)}<path d={t.d} pathLength="1" class="w-in" style:animation-delay="{200 + i * 14}ms" fill="none" stroke="url(#w-{t.b.dir < 0 ? 'pk' : 'bl'})" stroke-width=".9" opacity={any ? 0.13 : 0.55} />{/each}
  {#each threads.filter(lit) as t (t.key + hot + ball)}<path d={t.d} fill="none" stroke={t.b.c} stroke-width="7" opacity=".13" /><path d={t.d} pathLength="1" class="w-run" fill="none" stroke="url(#w-{t.b.dir < 0 ? 'pk' : 'bl'})" stroke-width="2" />{/each}
  {#each balls as b}{@const id = b.dir < 0 ? 'pk' : 'bl'}{@const big = b.r > 24}<!-- svelte-ignore a11y_no_static_element_interactions --><g class="w-ball" opacity={any && !ringed(b) ? 0.4 : 1} onpointerenter={() => (ball = b.who.length ? b.key : null)} onpointerleave={() => (ball = null)}>
    {#if b.raised}<circle cx={b.x} cy={b.y} r={b.r * 1.55} fill="url(#a-{id})" />{/if}
    <circle cx={b.x} cy={b.y} r={b.r} fill={b.raised ? `url(#o-${id})` : 'transparent'} stroke={ringed(b) && any ? GOLD : b.c} stroke-width={ringed(b) && any ? 2 : 1.1} stroke-dasharray={b.raised ? undefined : '3 3'} />
    {#if big}<text x={b.x} y={b.y + 7} class="w-n" style:font-size="{b.r < 36 ? 17 : 22}px">{usd(b.raised)}</text>{/if}
    <text x={b.x + b.dir * (b.r + 14)} y={b.y + 5} class="w-d" text-anchor={b.dir < 0 ? 'end' : 'start'}>{#if !big}<tspan class="w-m">{b.raised ? usd(b.raised) : 'Size not stated'}</tspan>&ensp;{/if}{month(b)}</text></g>{/each}
  {#each shared as s, i}<!-- svelte-ignore a11y_no_static_element_interactions --><g class="w-who" opacity={any && !named(s) ? 0.4 : 1} onpointerenter={() => (hot = s.id)} onpointerleave={() => (hot = null)}><rect x={MID - HALF} y={rowY(i) - step / 2} width={HALF * 2} height={step} fill="transparent" />{#each [-1, 1] as d}<circle cx={MID + d * HALF} cy={rowY(i)} r={named(s) ? 4 : 2.2} fill={GOLD} />{/each}<text x={MID} y={rowY(i) + 6} fill={named(s) ? GOLD : '#fff'}>{s.name}</text></g>{/each}
</svg>
<style>
  svg { position: fixed; inset: 0; width: 100vw; height: 100vh; font-family: 'Libre Franklin', sans-serif; }
  text { pointer-events: none; }
  .w-brand { font: 500 21px Newsreader, serif; fill: #fff; } .w-h { font: 440 38px Newsreader, serif; fill: #fff; letter-spacing: -.02em; text-anchor: middle; } .w-s { font-size: 15px; fill: #bccbe6; text-anchor: middle; }
  .w-y { font: italic 440 17px Newsreader, serif; fill: #8fa3c6; } .w-c { font: italic 480 25px Newsreader, serif; text-anchor: middle; } .w-n { font: 500 22px Newsreader, serif; fill: #fff; text-anchor: middle; } .w-d { font-size: 13px; fill: #bccbe6; } .w-m { font: 500 16px Newsreader, serif; fill: #fff; }
  .w-who { cursor: pointer; } .w-who text { font: 460 18px Newsreader, serif; text-anchor: middle; } .w-ball { cursor: pointer; } g, path { transition: opacity .25s; }
  .w-in, .w-run { stroke-dasharray: 1; animation: run 1.1s ease-out backwards; } .w-run { animation-duration: .6s; } @keyframes run { from { stroke-dashoffset: 1; } }
  @media (prefers-reduced-motion: reduce) { .w-in, .w-run { animation: none; } }
</style>
