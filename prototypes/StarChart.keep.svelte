<script>
  // Throwaway: Home 3. One star chart where every backed company has a fixed place. An investor is the figure its companies make.
  import { FIGURES } from './figures.js'
  let { atlas } = $props()
  const W = 1440, H = 900, CX = 800, CY = 474, R = 338, GOLD = '#ffcb6b', ICE = '#86dcff', calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  let seed = 29
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const tone = (g) => `rgb(${FIGURES[g].c})`, polar = (a, r) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r]

  const all = new Map(atlas.companies.map((c) => [c.id, { id: c.id, name: c.name.replace(/ \(.*/, ''), g: c.group, by: new Set(), backs: new Set() }]))
  for (const l of atlas.links) if (l.type === 'investment') { const a = all.get(l.from), b = all.get(l.to); a.backs.add(b); b.by.add(a) }
  const stars = [...all.values()].filter((c) => c.by.size && c.g !== 'Investors').sort((a, b) => b.by.size - a.by.size || a.name.localeCompare(b.name))

  // --- Places: a slice for each kind of company; the more investors a company has, the nearer it is to the middle ---
  const ORDER = ['Model labs', 'Big tech', 'Chips & hardware', 'Cloud & data', 'Robotics & vehicles', 'Applications', 'Other AI'].filter((g) => stars.some((s) => s.g === g))
  const weight = ORDER.map((g) => 6 + stars.filter((s) => s.g === g).length), whole = weight.reduce((a, b) => a + b), slices = []
  let from = -Math.PI * 0.86
  ORDER.forEach((g, i) => { const wide = (weight[i] / whole) * Math.PI * 2; slices.push({ g, a: from + 0.025, b: from + wide - 0.025 }); from += wide })
  for (const s of stars) s.size = 1.7 + Math.sqrt(s.by.size) * 0.95
  stars.forEach((s, i) => { const k = slices.find((q) => q.g === s.g); s.r0 = 62 + (R - 84) * Math.sqrt((i + 0.5) / stars.length); s.r = s.r0; s.a = k.a + (k.b - k.a) * (0.08 + 0.84 * rnd()); s.k = k })
  for (let t = 0; t < 260; t++) for (let i = 0; i < stars.length; i++) for (let j = i + 1; j < stars.length; j++) {
    const p = stars[i], q = stars[j], [px, py] = polar(p.a, p.r), [qx, qy] = polar(q.a, q.r), d = Math.hypot(px - qx, py - qy) || 0.1, want = 14 + (p.size + q.size) * 2.3; if (d >= want) continue
    const f = ((want - d) / d) * 0.25; for (const [s, x, y] of [[p, px - (qx - px) * f, py - (qy - py) * f], [q, qx + (qx - px) * f, qy + (qy - py) * f]]) { const pad = Math.min(0.12, 9 / s.r); let a = Math.atan2(y - CY, x - CX); while (a < s.k.a) a += Math.PI * 2; while (a > s.k.a + Math.PI * 2) a -= Math.PI * 2; if (a > s.k.b + 1) a = s.k.a; s.a = Math.max(s.k.a + pad, Math.min(s.k.b - pad, a)); s.r = Math.max(s.r0 - 16, Math.min(Math.min(R - 18, s.r0 + 16), Math.hypot(x - CX, y - CY))) }
  }
  for (const s of stars) { [s.x, s.y] = polar(s.a, s.r) }

  // --- A figure: the shortest set of lines that joins an investor's companies. Such lines never cross. ---
  function figure(id) {
    const me = all.get(id), left = stars.filter((s) => me.backs.has(s)), first = left.reduce((a, b) => (Math.hypot(b.x - CX, b.y - CY) < Math.hypot(a.x - CX, a.y - CY) ? b : a)), done = [{ s: first, at: 0 }], lines = []; left.splice(left.indexOf(first), 1)
    while (left.length) { let best = null; for (const p of done) for (const s of left) { const d = Math.hypot(p.s.x - s.x, p.s.y - s.y); if (!best || d < best.d) best = { p, s, d } } const at = best.p.at + best.d; lines.push({ a: best.p.s, b: best.s, d: best.d, from: best.p.at }); done.push({ s: best.s, at }); left.splice(left.indexOf(best.s), 1) }
    const far = Math.max(1, ...done.map((p) => p.at)); return { id, name: me.name, n: done.length, has: new Set(done.map((p) => p.s)), when: new Map(done.map((p) => [p.s, p.at / far])), lines: lines.map((l) => ({ ...l, from: l.from / far, d: l.d / far })) }
  }
  const figures = [...all.values()].map((c) => [c, stars.filter((s) => c.backs.has(s)).length]).sort((a, b) => b[1] - a[1] || a[0].name.localeCompare(b[0].name)).slice(0, 10).map(([c]) => figure(c.id))

  // --- What is shown ---
  let main = $state.raw(figures[0]), other = $state.raw(null), star = $state.raw(null), alone = $state(!calm), tick = $state(0)
  const show = (f) => { alone = false; other = null; star = null; if (f !== main) { main = f; tick++ } }
  $effect(() => { if (!alone) return; const t = setInterval(() => { main = figures[(figures.indexOf(main) + 1) % figures.length]; tick++ }, 6500); return () => clearInterval(t) })
  const both = $derived(other ? [...main.has].filter((s) => other.has.has(s)) : [])
  const kinds = $derived(ORDER.map((g) => ({ g, n: [...main.has].filter((s) => s.g === g).length })).filter((k) => k.n).sort((a, b) => b.n - a.n))

  // --- Names beside the stars, off the lines, the other stars and each other ---
  const wide = (() => { const x = document.createElement('canvas').getContext('2d'); return (t, big) => { x.font = `${big ? 600 : 500} ${big ? 14 : 13}px 'Libre Franklin', Arial, sans-serif`; return x.measureText(t).width } })()
  const names = $derived.by(() => {
    const want = other ? [...both, ...[...main.has, ...other.has].filter((s) => !both.includes(s))] : [...main.has], drawn = [...main.lines, ...(other?.lines ?? [])], shown = [...new Set(want)].sort((a, b) => b.by.size - a.by.size), taken = [], out = []
    if (star && !shown.includes(star)) shown.unshift(star)
    for (const s of other ? [...both, ...shown.filter((q) => q === star && !both.includes(q))] : shown) {
      const big = s.by.size > 9, m = wide(s.name, big), h = 15; let best = null
      for (const gap of [s.size + 7, s.size + 14, s.size + 24]) for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283, x = s.x + Math.cos(a) * (gap + m / 2), y = s.y + Math.sin(a) * (gap + h / 2), b = [x - m / 2 - 3, y - h / 2, x + m / 2 + 3, y + h / 2]
        if (Math.hypot(Math.max(Math.abs(b[0] - CX), Math.abs(b[2] - CX)), y - CY) > R + 4) continue
        let c = (gap - s.size) * 0.4 + Math.abs(Math.sin(a)) * 3; for (const o of taken) if (b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3]) c += 200
        for (const l of drawn) for (let t = 0; t <= 1; t += 0.04) { const px = l.a.x + (l.b.x - l.a.x) * t, py = l.a.y + (l.b.y - l.a.y) * t; if (px > b[0] && px < b[2] && py > b[1] && py < b[3]) c += 5 }
        for (const o of shown) if (o !== s && o.x > b[0] - 4 && o.x < b[2] + 4 && o.y > b[1] - 4 && o.y < b[3] + 4) c += 30
        if (!best || c < best.c) best = { c, s, x, y, b, big }
      }
      if (best && best.c < 200) { taken.push(best.b); out.push(best) }
    }
    return out
  })
  const slice = (k, r) => { const flip = Math.sin((k.a + k.b) / 2) > 0.25, [a, b] = flip ? [k.b, k.a] : [k.a, k.b], [x0, y0] = polar(a, r + (flip ? 13 : 0)), [x1, y1] = polar(b, r + (flip ? 13 : 0)); return `M${x0} ${y0}A${r + (flip ? 13 : 0)} ${r + (flip ? 13 : 0)} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${flip ? 0 : 1} ${x1} ${y1}` }
  const edge = (k, r) => { const [x0, y0] = polar(k.a, r), [x1, y1] = polar(k.b, r); return `M${x0} ${y0}A${r} ${r} 0 ${k.b - k.a > Math.PI ? 1 : 0} 1 ${x1} ${y1}` }
  const wedge = (k) => { const [x0, y0] = polar(k.a, 40), [x1, y1] = polar(k.b, 40), [x2, y2] = polar(k.b, R), [x3, y3] = polar(k.a, R); return `M${x0} ${y0}A40 40 0 0 1 ${x1} ${y1}L${x2} ${y2}A${R} ${R} 0 0 0 ${x3} ${y3}Z` }
  const dust = Array.from({ length: 260 }, () => [rnd() * W, rnd() * H, rnd()]), plates = figures.map((f, i) => ({ f, x: 1258 + (i % 2) * 112, y: 142 + Math.floor(i / 2) * 142 })), cut = (t, n) => (t.length > n ? t.replace(/ (Capital|Ventures|Venture Partners|Partners|Management|Horowitz)$/, '') : t)
  const hit = (f, s) => f.has.has(s), key = (go) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go() } }
  // For the check script.
  window.chart = { figures: () => figures.map((f) => `${f.name} ${f.n}`), main: () => main.name, named: () => names.length, places: stars, crossings: () => figures.reduce((n, f) => n + f.lines.reduce((m, l, i) => m + f.lines.slice(i + 1).filter((o) => { const side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return ![l.a, l.b].some((s) => s === o.a || s === o.b) && side(l.a, l.b, o.a) * side(l.a, l.b, o.b) < 0 && side(o.a, o.b, l.a) * side(o.a, o.b, l.b) < 0 }).length, 0), 0) }
</script>

{#snippet lines(f, c, id)}{#each f.lines as l (id + l.a.id + l.b.id)}<g class="s-line" style:--at="{l.from * 1100}ms" style:--for="{Math.max(120, l.d * 1100)}ms"><line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke={c} stroke-width="7" opacity=".1" pathLength="1" /><line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke={c} stroke-width="1.5" pathLength="1" /></g>{/each}{/snippet}

<svg viewBox="0 0 {W} {H}">
  <defs>
    <radialGradient id="s-bg" cx=".555" cy=".52" r=".62"><stop stop-color="#0e2136" /><stop offset=".55" stop-color="#07111f" /><stop offset="1" stop-color="#03070d" /></radialGradient>
    {#each ORDER as g, i}<radialGradient id="s-g{i}"><stop stop-color="#fff" /><stop offset=".2" stop-color={tone(g)} stop-opacity=".75" /><stop offset="1" stop-color={tone(g)} stop-opacity="0" /></radialGradient><radialGradient id="s-w{i}" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={R}><stop offset=".35" stop-color={tone(g)} stop-opacity="0" /><stop offset="1" stop-color={tone(g)} stop-opacity=".13" /></radialGradient><path id="s-p{i}" d={slice(slices[i], R + 24)} />{/each}
  </defs>
  <rect x="-2000" y="-1000" width="6000" height="4000" fill="url(#s-bg)" />
  {#each dust as [x, y, b]}<circle cx={x} cy={y} r={b > 0.95 ? 1.1 : 0.6} fill="#d6e4ff" opacity={0.08 + b * b * 0.4} />{/each}

  <!-- The chart -->
  {#each slices as k, i}<path d={wedge(k)} fill="url(#s-w{i})" /><path d={edge(k, R + 8)} fill="none" stroke={tone(k.g)} stroke-width="3" stroke-linecap="round" /><text class="s-kind" fill={tone(k.g)}><textPath href="#s-p{i}" startOffset="50%">{FIGURES[k.g].say}</textPath></text>{/each}
  {#each [0.36, 0.64, 1] as q}<circle cx={CX} cy={CY} r={R * q} fill="none" stroke="#a9c8ff" opacity=".12" />{/each}
  <g class="s-dial" style:transform-origin="{CX}px {CY}px">{#each Array(180) as _, i}{@const a = (i / 180) * 6.2832}{@const [x0, y0] = polar(a, R - 1)}{@const [x1, y1] = polar(a, R - (i % 15 ? 5 : 11))}<line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#a9c8ff" opacity=".28" />{/each}</g>

  {#key main.id + tick}<g opacity={star && !hit(main, star) ? 0.25 : 1}>{@render lines(main, GOLD, 'm')}</g>{/key}
  {#if other}{#key other.id}{@render lines(other, ICE, 'o')}{/key}{/if}

  {#each stars as s (s.id)}{@const mine = hit(main, s)}{@const its = other && hit(other, s)}{@const on = mine || its || s === star}{@const i = ORDER.indexOf(s.g)}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <g class="s-star" onpointerenter={() => { alone = false; star = s }} onpointerleave={() => (star = null)}>
      <circle cx={s.x} cy={s.y} r="11" fill="transparent" />
      {#key on && main.id + tick}<circle class={[on && 's-pop']} style:--at="{(main.when.get(s) ?? 0) * 1100}ms" style:transform-origin="{s.x}px {s.y}px" cx={s.x} cy={s.y} r={on ? s.size * 3.6 + 3 : s.size * 1.5} fill="url(#s-g{i})" opacity={on ? 1 : 0.42} />{/key}
      <circle cx={s.x} cy={s.y} r={on ? s.size * 0.8 : s.size * 0.42} fill="#fff" opacity={on ? 1 : 0.5} />
      {#if (mine && its) || s === star}<circle cx={s.x} cy={s.y} r={s.size * 2 + 6} fill="none" stroke="#fff" stroke-width="1.4" />{/if}
    </g>{/each}
  {#key main.id + tick}<g class="s-names">{#each names as n (n.s.id)}<text x={n.x} y={n.y + 4.5} class={[n.big && 's-big']} opacity={star && n.s !== star ? 0.45 : 1}>{n.s.name}</text>{/each}</g>{/key}

  <!-- What it says -->
  <text x="28" y="38" class="s-brand">The AI Backer Index</text><text x="234" y="36" class="s-nav">Compare</text><text x="320" y="36" class="s-nav">About</text>
  {#each ['Every investor', 'draws its own', 'constellation.'] as t, i}<text x="28" y={138 + i * 49} class="s-h">{t}</text>{/each}
  <text x="28" y="272" class="s-s">Each star is an AI company. The lines join</text><text x="28" y="294" class="s-s">the companies that one investor backs.</text>
  <line x1="28" x2="28" y1="342" y2="396" stroke={star ? tone(star.g) : GOLD} stroke-width="2" />
  {#if star}
    <text x="42" y="366" class="s-who" fill="#fff">{star.name}</text><text x="42" y="393" class="s-s">Backed by {star.by.size} {star.by.size === 1 ? 'investor' : 'investors'} on record</text>
    {#each figures.filter((f) => hit(f, star)).slice(0, 10) as f, i}<text x="42" y={430 + i * 25} class="s-row" fill={GOLD}>{f.name}</text>{/each}
    {@const seen = figures.filter((f) => hit(f, star)).length}{#if star.by.size > seen}<text x="42" y={430 + seen * 25} class="s-s">{seen ? `and ${star.by.size - seen} more` : 'None of the ten shown here'}</text>{/if}
  {:else if other}
    <text x="42" y="366" class="s-who" fill="#fff"><tspan fill={GOLD}>{cut(main.name, 9)}</tspan> and <tspan fill={ICE}>{cut(other.name, 9)}</tspan></text><text x="42" y="393" class="s-s">{both.length ? `Share ${both.length} ${both.length === 1 ? 'company' : 'companies'}` : 'Share no company on record'}</text>
    {#each both.slice(0, 12) as s, i}<circle cx="47" cy={426 + i * 25} r="4" fill={tone(s.g)} /><text x="62" y={431 + i * 25} class="s-row">{s.name}</text>{/each}
  {:else}
    <text x="42" y="366" class="s-who" fill={GOLD}>{main.name}</text><text x="42" y="393" class="s-s">Backs {main.n} companies</text>
    {#each kinds as k, i}{#each Array(k.n) as _, j}<circle cx={48 + j * 12} cy={426 + i * 27} r="3.6" fill={tone(k.g)} />{/each}<text x={56 + k.n * 12} y={431 + i * 27} class="s-row">{FIGURES[k.g].say}</text>{/each}
  {/if}
  <text x="28" y="768" class="s-t">Nearer the middle: more investors.</text>
  <rect x="28" y="796" width="372" height="62" rx="6" fill="#071322" stroke="{GOLD}" stroke-opacity=".35" /><text x="44" y="822" class="s-q">Who invested in both</text><text x="44" y="845" class="s-q">OpenAI and Anthropic?</text><rect x="284" y="811" width="104" height="32" rx="4" fill={GOLD} /><text x="336" y="832" class="s-go">19 investors →</text>

  <!-- The other constellations -->
  <text x="1314" y="86" class="s-t s-mid">Point to compare, click to open</text>
  {#each plates as { f, x, y } (f.id)}{@const k = 45 / R}
    <g class="s-plate" role="button" tabindex="0" aria-label="{f.name}, {f.n} companies" aria-pressed={f === main} onclick={() => show(f)} onkeydown={key(() => show(f))} onpointerenter={() => { alone = false; other = f === main ? null : f }} onpointerleave={() => (other = null)} opacity={star && !hit(f, star) ? 0.3 : 1}>
      <rect x={x - 54} y={y - 50} width="108" height="136" fill="transparent" /><circle cx={x} cy={y} r="47" fill="#0a1828" stroke={f === main ? GOLD : f === other ? ICE : '#a9c8ff'} stroke-width={f === main || f === other ? 1.8 : 1} stroke-opacity={f === main || f === other ? 1 : 0.25} />
      {#each f.lines as l}<line x1={x + (l.a.x - CX) * k} y1={y + (l.a.y - CY) * k} x2={x + (l.b.x - CX) * k} y2={y + (l.b.y - CY) * k} stroke={f === main ? GOLD : f === other ? ICE : '#c8d8f2'} stroke-width=".8" opacity=".75" />{/each}
      {#each [...f.has] as s}<circle cx={x + (s.x - CX) * k} cy={y + (s.y - CY) * k} r={s === star ? 4 : 1.8} fill={tone(s.g)} />{/each}
      <text x={x} y={y + 65} class="s-cap" fill={f === main ? GOLD : '#fff'}>{cut(f.name, 16)}</text><text x={x} y={y + 80} class="s-t s-mid">{f.n}</text></g>{/each}
</svg>

<style>
  svg { position: fixed; inset: 0; width: 100vw; height: 100vh; background: #03070d; font-family: 'Libre Franklin', Arial, sans-serif; user-select: none; -webkit-user-select: none; }
  text { pointer-events: none; }
  .s-brand { font: 500 21px Newsreader, serif; fill: #fff; } .s-nav { font-size: 14px; fill: #bccbe6; } .s-h { font: 440 48px Newsreader, serif; fill: #fff; letter-spacing: -.025em; } .s-s { font-size: 15px; fill: #bccbe6; } .s-who { font: 480 28px Newsreader, serif; letter-spacing: -.01em; } .s-row { font-size: 14px; fill: #e4ecfa; } .s-t { font-size: 12.5px; fill: #92a6c8; } .s-mid { text-anchor: middle; }
  .s-kind { font: italic 480 19px Newsreader, serif; text-anchor: middle; } .s-q { font: 440 17px Newsreader, serif; fill: #fff; } .s-go { font-size: 12.5px; font-weight: 600; fill: #0a1220; text-anchor: middle; } .s-cap { font: 480 14.5px Newsreader, serif; text-anchor: middle; }
  .s-names text { font-size: 13px; font-weight: 500; fill: #fff; text-anchor: middle; paint-order: stroke; stroke: #06101ddd; stroke-width: 4px; stroke-linejoin: round; } .s-names .s-big { font-size: 14px; font-weight: 600; }
  .s-star, .s-plate { cursor: pointer; } .s-plate { outline: none; transition: opacity .2s; } .s-plate:focus-visible circle:first-of-type { stroke: #fff; stroke-opacity: 1; stroke-width: 3; }
  .s-line line { stroke-dasharray: 1; stroke-linecap: round; animation: draw var(--for) var(--at) linear backwards; } @keyframes draw { from { stroke-dashoffset: 1; } }
  .s-pop { animation: pop .5s var(--at) ease-out backwards; } @keyframes pop { from { transform: scale(.2); opacity: .2; } 60% { transform: scale(1.5); } }
  .s-names { animation: names .5s .9s backwards; } @keyframes names { from { opacity: 0; } }
  .s-dial { animation: turn 240s linear infinite; } @keyframes turn { to { transform: rotate(1turn); } }
  @media (prefers-reduced-motion: reduce) { .s-line line, .s-pop, .s-names, .s-dial { animation: none; } }
</style>
