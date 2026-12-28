<script>
  import { pairOf, PINK, BLUE, GOLD } from './pair.js'
  let { atlas } = $props()
  const { all, shared } = pairOf(atlas), W = 1440, H = 900
  const ZONES = [['openai', 330, PINK, 'only OpenAI'], ['both', 720, GOLD, 'both'], ['anthropic', 1110, BLUE, 'only Anthropic']]
  const y = (n) => 790 - Math.sqrt(n - 1) * 122
  const dots = ZONES.flatMap(([side, cx, c]) => { const done = []; return all.filter((a) => a.side === side).sort((a, b) => b.n - a.n).map((a) => { const r = 5 + Math.sqrt(a.n) * 2.6, py = y(a.n); let px = cx; for (let k = 0; k < 80; k++) { px = cx + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 9; if (!done.some((d) => Math.hypot(d.x - px, d.y - py) < d.r + r + 3)) break } const d = { ...a, x: px, y: py, r, c }; done.push(d); return d }) })
  let hot = $state(null)
  const top = dots.filter((d) => d.n >= 7)
</script>
<svg viewBox="0 0 {W} {H}">
  <defs><radialGradient id="bg2" cy=".45"><stop stop-color="#191531" /><stop offset="1" stop-color="#07060f" /></radialGradient><filter id="soft" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="7" /></filter></defs>
  <rect width={W} height={H} fill="url(#bg2)" />
  <text x="28" y="38" class="b-brand">The AI Backer Index</text><text x="28" y="98" class="b-h">Who invested in both <tspan fill={PINK}>OpenAI</tspan> and <tspan fill={BLUE}>Anthropic</tspan>?</text>
  <text x="28" y="134" class="b-s">Each dot is an investor. Higher means it backs more AI companies.</text>
  {#each [1, 2, 5, 10, 20] as n}<line x1="96" x2="1380" y1={y(n)} y2={y(n)} stroke="#fff" opacity=".08" /><text x="82" y={y(n) + 5} class="b-t">{n}</text>{/each}<text x="28" y={y(24)} class="b-s">AI companies backed</text>
  {#each ZONES as [side, cx, c, say]}<text x={cx} y="852" class="b-z" fill={c}><tspan class="b-n">{all.filter((a) => a.side === side).length}</tspan> backed {say}</text>{/each}
  {#each dots as d}<!-- svelte-ignore a11y_no_static_element_interactions --><g onpointerenter={() => (hot = d)} onpointerleave={() => (hot = null)}><circle cx={d.x} cy={d.y} r={d.r * 1.25} fill={d.c} opacity=".55" filter="url(#soft)" /><circle cx={d.x} cy={d.y} r={d.r} fill={d.c} /><circle cx={d.x} cy={d.y} r={d.r * 0.4} fill="#fff" /></g>{/each}
  {#each top as d}{@const k = dots.some((o) => o !== d && o.y === d.y && o.x > d.x) || (d.n === 8 && d.side === 'anthropic') ? -1 : 1}<path d="M{d.x + k * (d.r + 4)} {d.y}l{k * 14} -10h{k * 14}" fill="none" stroke="#fff" opacity=".4" /><text x={d.x + k * (d.r + 36)} y={d.y - 5} text-anchor={k < 0 ? 'end' : 'start'} class="b-l">{d.name} <tspan class="b-s">{d.n}</tspan></text>{/each}
  {#if hot && hot.n < 7}<text x={hot.x} y={hot.y - hot.r - 10} class="b-l" text-anchor="middle">{hot.name} {hot.n}</text>{/if}
</svg>
<style>
  svg { position: fixed; inset: 0; width: 100vw; height: 100vh; font-family: 'Libre Franklin', sans-serif; }
  .b-brand { font: 500 21px Newsreader, serif; fill: #fff; } .b-h { font: 440 36px Newsreader, serif; fill: #fff; letter-spacing: -.02em; } .b-s { font: 400 14px 'Libre Franklin', sans-serif; fill: #b9b4d2; } .b-t { font: 440 16px Newsreader, serif; fill: #b9b4d2; text-anchor: end; } .b-z { font: 440 20px Newsreader, serif; text-anchor: middle; } .b-n { font-size: 32px; } .b-l { font: 460 17px Newsreader, serif; fill: #fff; }
</style>
