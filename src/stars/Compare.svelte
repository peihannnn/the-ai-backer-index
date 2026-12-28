<script>
  import { tick, untrack } from 'svelte'
  // Compare: a circle for each company, and the investors they share as one figure where the circles meet.
  import Stage from './Stage.svelte'
  import Mark from './Mark.svelte'
  import Picker from './Picker.svelte'
  import Proof from './Proof.svelte'
  import Nav from './Nav.svelte'
  import { flows, pointed } from './view.svelte.js'
  import { Pair } from './pair.svelte.js'
  import { ROSE, BLUE, GOLD, TONE, count, spark, random, wide, wrap } from './draw.svelte.js'
  let { atlas, evidence, left, right, query } = $props()
  const flow = $derived(flows())
  // svelte-ignore state_referenced_locally
  const pair = new Pair(atlas, evidence, () => ({ left, right, query }))
  const CY = 462, MID = 938, R = 366, AX = MID - 204, BX = MID + 204, TIP = Math.sqrt(R * R - 204 * 204), BULGE = 262, ARC = (TIP * TIP + BULGE * BULGE) / (2 * BULGE)
  const half = (dy) => (Math.abs(dy) >= TIP ? 0 : BULGE - ARC + Math.sqrt(ARC * ARC - dy * dy)) // half the width of the shared space at a height
  const lens = `M${MID} ${CY - TIP}A${ARC} ${ARC} 0 0 1 ${MID} ${CY + TIP}A${ARC} ${ARC} 0 0 1 ${MID} ${CY - TIP}Z`
  let inside = $state(false)

  // Shared investors stand along the edge of the shared space with their names turned inwards, so the line that joins them never meets a name.
  const ring = $derived.by(() => {
    const list = pair.groups.both, n = list.length; if (!n) return []
    const px = 17, slim = (l) => l.find((x) => wide(x.name, px) < 112) ?? l[0], head = n > 2 ? slim(list) : null, foot = n > 3 ? slim(list.filter((x) => x !== head).reverse()) : null, ends = [head, foot], rest = list.filter((x) => !ends.includes(x)), out = []
    if (head) out.push({ ...ends[0], x: MID, y: CY - TIP + 64, at: 'middle', tx: MID, ty: CY - TIP + 43, lines: [ends[0].name] })
    const sides = [1, -1].map((s, k) => ({ s, l: rest.filter((_, i) => i % 2 === k) })), low = []
    for (const { s, l } of sides) { const room = 384, step = Math.min(110, room / Math.max(1, l.length - 1)), top = CY + 2 - (step * (l.length - 1)) / 2
      l.forEach((x, i) => { const y = top + i * step, wall = half(y - CY), px0 = wall - 24 - (i % 2 ? 26 : 0), clear = Math.abs(y - CY) < 92 ? 96 : 12, lines = wrap(x.name, px, Math.min(128, px0 - 16 - clear)), p = { ...x, x: MID + s * px0, y, at: s > 0 ? 'end' : 'start', tx: MID + s * (px0 - 16), ty: y + (n > 4 ? (i === 0 ? 1 : i === l.length - 1 ? -1 : 0) * (lines.length > 1 ? 15 : 9) : 0), lines }; if (s > 0) out.push(p); else low.unshift(p) }) }
    if (foot) out.push({ ...ends[1], x: MID, y: CY + TIP - 64, at: 'middle', tx: MID, ty: CY + TIP - 41, lines: [ends[1].name] })
    return [...out, ...low]
  })
  const figure = $derived(ring.length < 2 ? '' : ring.length === 2 ? `M${ring[0].x} ${ring[0].y}Q${MID} ${CY - 330} ${ring[1].x} ${ring[1].y}` : `M${ring.map((p) => `${p.x} ${p.y}`).join('L')}${ring.length > 3 ? 'Z' : ''}`)

  // Everyone else is a star in their company's own space: as many stars as investors, kept clear of the words there.
  const loose = $derived.by(() => Object.fromEntries([['a', AX, -1], ['b', BX, 1]].map(([g, cx, s]) => {
    const rnd = random(g === 'a' ? 5 : 8), list = pair.groups[g].toSorted((p, q) => q.i.backs.size - p.i.backs.size), put = [], tx = MID + s * 342
    for (const x of list) { let best = null
      for (let t = 0; t < 160; t++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (R - 24), px = cx + Math.cos(a) * r, py = CY + Math.sin(a) * r; if ((px - MID) * s < half(py - CY) + 18) continue
        if (Math.abs(px - tx) < 122 && py > CY - 252 && py < CY - 92) continue; if (Math.abs(px - tx) < 78 && Math.abs(py - CY - 12) < 80) continue
        const d = Math.min(200, ...put.map((q) => Math.hypot(q.x - px, q.y - py))); if (!best || d > best.d) best = { d, x: px, y: py } }
      if (best) put.push({ ...x, x: best.x, y: best.y, r: 6 + Math.sqrt(x.i.backs.size) * 2 }) }
    return [g, put] })))
  // In a company's own space, names show when you ask for that group, wherever one fits; the list on the left always has them all.
  const named = $derived.by(() => { const g = pair.group; if (g === 'both') return []; const s = g === 'a' ? -1 : 1, cx = g === 'a' ? AX : BX, tx = MID + s * 342, taken = [[tx - 118, CY - 250, tx + 118, CY - 92], [tx - 78, CY - 66, tx + 78, CY + 76]], out = []
    for (const p of loose[g]) { const w = wide(p.name, 15); for (const [dx, dy] of [[0, 21], [0, -17], [12 + w / 2, 4], [-12 - w / 2, 4]]) { const x = p.x + dx, y = p.y + dy, b = [x - w / 2 - 4, y - 12, x + w / 2 + 4, y + 5]
        const out_ = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].some(([u, v]) => Math.hypot(u - cx, v - CY) > R - 10 || (u - MID) * s < half(v - CY) + 8); if (out_ || taken.some((o) => b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3]) || loose[g].some((o) => o !== p && o.x > b[0] - 5 && o.x < b[2] + 5 && o.y > b[1] - 5 && o.y < b[3] + 5)) continue
        taken.push(b); out.push({ p, x, y }); break } }
    return out })
  const empty = $derived([pair.a, pair.b].filter((c) => !c.by.size))
  // Opening an investor moves the focus to its evidence, and closing gives it back to the investor.
  let before = untrack(() => pair.open?.id)
  $effect(() => { const id = pair.open?.id, was = before; if (id === was) return; before = id; tick().then(() => { const to = id ? document.getElementById('evidence-title') : document.querySelector(`main [data-id="${was}"]`); to?.focus({ preventScroll: !flow }) }) })
  const told = $derived(inside ? pair.open : pair.now), tip = $derived(pair.hot && pair.hot.side !== 'both' && !named.some((q) => q.p.id === pair.hot.id) ? loose[pair.hot.side].find((p) => p.id === pair.hot.id) : null)
  // The name of the star you point at stands beside it, off the words in the middle of its space.
  const spot = (p) => { const w = wide(p.name, 17) / 2 + 4, tx = MID + (p.side === 'a' ? -342 : 342), busy = [[tx - 112, CY - 250, tx + 112, CY - 106], [tx - 72, CY - 40, tx + 72, CY + 72]], ways = [[0, -20], [0, 32], [20 + w, 5], [-20 - w, 5]].map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })); return ways.find(({ x, y }) => busy.every((o) => x + w < o[0] || o[2] < x - w || y + 5 < o[1] || o[3] < y - 15)) ?? ways[0] }
  const ticks = (cx) => Array.from({ length: 120 }, (_, i) => { const a = (i / 120) * 6.2832, r0 = R - (i % 10 ? 0 : 6), r1 = R + (i % 30 === 0 ? 22 : i % 10 === 0 ? 15 : i % 5 === 0 ? 10 : 6); return `M${cx + Math.cos(a) * r0} ${CY + Math.sin(a) * r0}L${cx + Math.cos(a) * r1} ${CY + Math.sin(a) * r1}` })
  const dim = (g) => (pair.group === g || (pair.group === 'both' && g !== 'both') ? 1 : 0.42), press = (x) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pair.tell(x) } }
  if (import.meta.env.DEV) window.compare = { pair, choose: (x, y) => pair.choose(pair.get(x), pair.get(y)), group: (g) => pair.pick(g), companies: pair.companies, drawn: () => ({ both: ring.length, a: loose.a.length, b: loose.b.length }) }
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && pair.open && !e.defaultPrevented) pair.tell(null) }} />
{#snippet list()}<ul class="d-list k-scroll d-grow">{#each pair.groups[pair.group] as x (x.id)}<li><button data-id={x.id} onclick={() => pair.tell(x)} onpointerenter={pointed(() => (pair.hot = x))} onpointerleave={() => (pair.hot = null)}><i style:--c={TONE[pair.group]}></i><span>{x.name}</span><time>{pair.group !== 'both' ? x[pair.group].say : x.a.say === x.b.say ? x.a.say : `${x.a.say} · ${x.b.say}`}</time></button></li>{/each}</ul>{/snippet}
<Stage haze={0.45} page="compare">
  {#if !flow}<svg viewBox="0 0 1600 900" width="1600" height="900" role="group" aria-label="{pair.groups.both.length} investors back both {pair.a.name} and {pair.b.name}">
    <defs>
      {#each [['a', AX, ROSE], ['b', BX, BLUE]] as [g, x, c]}<radialGradient id="d-f{g}" gradientUnits="userSpaceOnUse" cx={x} cy={CY} r={R}><stop offset=".2" stop-color={c} stop-opacity=".03" /><stop offset=".78" stop-color={c} stop-opacity=".085" /><stop offset="1" stop-color={c} stop-opacity=".27" /></radialGradient>{/each}
      <radialGradient id="d-l"><stop stop-color="#1b1710" /><stop offset=".72" stop-color="#15120d" /><stop offset="1" stop-color="#2b2010" /></radialGradient><radialGradient id="d-s"><stop stop-color="#fff3d2" stop-opacity=".95" /><stop offset=".18" stop-color={GOLD} stop-opacity=".5" /><stop offset=".5" stop-color={GOLD} stop-opacity=".12" /><stop offset="1" stop-color={GOLD} stop-opacity="0" /></radialGradient>
      {#each ['a', 'b'] as g}<radialGradient id="d-s{g}"><stop stop-color={TONE[g]} stop-opacity=".6" /><stop offset=".45" stop-color={TONE[g]} stop-opacity=".14" /><stop offset="1" stop-color={TONE[g]} stop-opacity="0" /></radialGradient>{/each}
      <linearGradient id="d-n" x2="0" y2="1"><stop stop-color="#fff0c9" /><stop offset="1" stop-color="#eebb62" /></linearGradient><filter id="d-b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9" /></filter></defs>
    {#each [['a', AX, ROSE], ['b', BX, BLUE]] as [g, x, c]}<g class="d-fade" opacity={dim(g)}><circle cx={x} cy={CY} r={R} fill="url(#d-f{g})" /><path d={ticks(x).join('')} stroke={c} stroke-width="1" opacity=".5" /><circle cx={x} cy={CY} r={R} fill="none" stroke={c} stroke-width="9" opacity=".5" filter="url(#d-b)" /><circle cx={x} cy={CY} r={R} fill="none" stroke={c} stroke-width="2.2" /><circle cx={x} cy={CY} r={R} fill="none" stroke="#fff" stroke-width=".8" opacity=".6" /></g>{/each}
    <path d={lens} fill="#05080e" /><g class="d-fade" opacity={pair.group === 'both' ? 1 : 0.5}><path d={lens} fill="url(#d-l)" opacity=".92" /><path d={lens} fill="none" stroke={GOLD} stroke-width="10" opacity=".5" filter="url(#d-b)" /><path d={lens} fill="none" stroke={GOLD} stroke-width="2.4" /><path d={lens} fill="none" stroke="#fff" stroke-width=".8" opacity=".65" /></g>

    {#each [['a', MID - 342], ['b', MID + 342]] as [g, x]}{@const c = pair[g]}<g class="d-fade" opacity={dim(g)}><g transform="translate({x - 28} {CY - 244})"><Mark id={c.id} size={56} color={TONE[g]} /></g><text class="d-name" {x} y={CY - 146} style:font-size="{Math.min(42, (42 * 218) / wide(c.name, 42))}px">{c.name}</text><text class="k-caps d-mid" {x} y={CY - 112}>{count(c.by.size, 'investor', 'investors')}</text>
      <text class="d-big" {x} y={CY + 18} fill={TONE[g]}>{pair.groups[g].length}</text><text class="k-caps d-mid" {x} y={CY + 47} style:fill={TONE[g]}>{c.name.length < 13 ? c.name : 'only'}</text><text class="k-caps d-mid" {x} y={CY + 67} style:fill={TONE[g]}>{c.name.length < 13 ? 'only' : 'here'}</text></g>{/each}

    {#key pair.a.id + pair.b.id}
      {#each ['a', 'b'] as g}{#each loose[g] as p, k (p.id)}{@const on = pair.now?.id === p.id}<!-- svelte-ignore a11y_no_static_element_interactions -->
        <g class="d-star" data-id={p.id} role="button" tabindex={pair.group === g ? 0 : -1} aria-label={p.name} opacity={on || (pair.group === g) ? 1 : pair.group === 'both' ? 0.92 : 0.3} onpointerenter={pointed(() => (pair.hot = p))} onpointerleave={() => (pair.hot = null)} onclick={() => pair.tell(p)} onkeydown={press(p)}><g class="d-in" style:--at="{300 + k * 18}ms"><circle cx={p.x} cy={p.y} r={p.r * (on ? 3 : 2)} fill="url(#d-s{g})" /><path d={spark(p.x, p.y, p.r * (on ? 1.5 : 1))} fill={on ? '#fff' : g === 'a' ? '#ffc4d2' : '#c8e2ff'} /></g><circle cx={p.x} cy={p.y} r="15" fill="transparent" /></g>{/each}{/each}
      {#if figure}<path class="d-line" d={figure} pathLength="1" />{/if}
      {#each ring as p, k (p.id)}{@const on = pair.now?.id === p.id}<!-- svelte-ignore a11y_no_static_element_interactions -->
        <g class="d-star d-both" data-id={p.id} role="button" tabindex="0" aria-label={p.name} opacity={pair.now ? (on ? 1 : 0.5) : pair.group === 'both' ? 1 : 0.45} onpointerenter={pointed(() => (pair.hot = p))} onpointerleave={() => (pair.hot = null)} onclick={() => pair.tell(p)} onkeydown={press(p)}><g class="d-in" style:--at="{200 + k * 45}ms"><circle cx={p.x} cy={p.y} r={on ? 34 : 21} fill="url(#d-s)" /><path d={spark(p.x, p.y, on ? 17 : 12)} fill="#fff6df" />{#each p.lines as t, j}<text class="d-who" x={p.tx} y={p.ty + 5.5 + (j - (p.lines.length - 1) / 2) * 18} text-anchor={p.at}>{t}</text>{/each}</g>
          {#if p.at === 'middle'}<rect x={MID - 70} y={Math.min(p.y, p.ty) - 14} width="140" height="44" fill="transparent" />{:else}<rect x={p.at === 'end' ? p.x - 144 : p.x - 14} y={p.y - 20} width="158" height="40" fill="transparent" />{/if}</g>{/each}
    {/key}
    <g class="d-fade" opacity={pair.group === 'both' ? 1 : 0.5}><text class="d-huge" x={MID} y={CY + 20}>{pair.groups.both.length}</text><text class="k-caps d-mid" x={MID} y={CY + 53} style:fill={GOLD}>shared</text><text class="k-caps d-mid" x={MID} y={CY + 73} style:fill={GOLD}>{pair.groups.both.length === 1 ? 'investor' : 'investors'}</text></g>
    {#each named as q (q.p.id)}<text class="d-own" x={q.x} y={q.y} opacity={pair.now && pair.now.id !== q.p.id ? 0.45 : 1}>{q.p.name}</text>{/each}
    {#if tip}{@const at = spot(tip)}<text class="d-own d-tip" x={at.x} y={at.y}>{tip.name}</text>{/if}
  </svg>{/if}

  {#if !flow}<Nav page="compare" />{/if}
  <h1 aria-label="Who invested in both {pair.a.name} and {pair.b.name}?">Who invested <br />in both?</h1>

  <div class="d-picks"><Picker {pair} side="a" width={flow ? '100%' : '212px'} /><button class="d-swap" onclick={() => pair.swap()} aria-label="Swap the two companies" title="Swap">vs</button><Picker {pair} side="b" width={flow ? '100%' : '212px'} /></div>
  {#if flow}<svg class="d-small" viewBox="0 0 360 214" role="img" aria-label="{pair.groups.a.length} back only {pair.a.name}, {pair.groups.both.length} back both, {pair.groups.b.length} back only {pair.b.name}">
    <defs>{#each ['a', 'b'] as g}<radialGradient id="d-m{g}"><stop offset=".3" stop-color={TONE[g]} stop-opacity=".04" /><stop offset="1" stop-color={TONE[g]} stop-opacity=".28" /></radialGradient>{/each}</defs>
    {#each [['a', 126], ['b', 234]] as [g, x]}<g class="d-fade" opacity={dim(g)}><circle cx={x} cy="107" r="100" fill="url(#d-m{g})" stroke={TONE[g]} stroke-width="1.6" /></g>{/each}<path d="M180 22.800A100 100 0 0 1 180 191.200A100 100 0 0 1 180 22.800Z" fill="#17130dee" stroke={GOLD} stroke-width="1.8" />
    {#each [['a', 76, 46], ['both', 180, 62], ['b', 284, 46]] as [g, x, size]}<text {x} y="118" text-anchor="middle" fill={TONE[g]} style:font-size="{size}px" opacity={pair.group === g ? 1 : 0.6}>{pair.groups[g].length}</text>{/each}<text x="180" y="142" text-anchor="middle" fill={GOLD} style:font-size="15px">shared</text>
    {#each [['a', 72], ['b', 288]] as [g, x]}<g transform="translate({x - 12} 48)"><Mark id={pair[g].id} size={24} color={TONE[g]} /></g>{/each}</svg>{/if}
  <div class="d-tabs">{#each ['both', 'a', 'b'] as g}<button aria-pressed={pair.group === g} style:--c={TONE[g]} onclick={() => pair.pick(g)}><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">{#if g === 'both'}<path d={spark(11, 11, 11)} fill={GOLD} />{:else}<circle cx="11" cy="11" r="7" fill="none" stroke={TONE[g]} stroke-width="2" />{/if}</svg>{pair.says(g)} ({pair.groups[g].length})</button>{/each}</div>
  <section class="d-side" role="group" aria-label="The comparison in words" aria-live="polite" onpointerenter={() => (inside = true)} onpointerleave={() => { inside = false; pair.hot = null }}>
    {#if pair.lost}<p class="k-caveat" role="status">{pair.lost === '?' ? 'The investor in this link is not in our data, so none is selected.' : `We have no recorded investment by ${pair.lost} in ${pair.a.name} or ${pair.b.name}. That is a gap in our sources, not proof that there was none.`}</p>{/if}
    {#if told}<div class="d-top"><h2 id="evidence-title" tabindex="-1" style:color={TONE[told.side]}>{told.name}</h2>{#if pair.open}<button class="k-x" onclick={() => pair.tell(null)} aria-label="Close {told.name}"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.4" /></svg></button>{/if}</div>
      <p class="d-sub">Backs {count(told.i.backs.size, 'AI company', 'AI companies')}. <a class="k-link" href="#/?investor={told.id}">Its star chart</a></p><div class="k-scroll d-grow"><Proof {pair} of={told} /></div>
    {:else if pair.group === 'both'}<p class="d-lead">{pair.groups.both.length ? `${count(pair.groups.both.length, 'investor has', 'investors have')} backed both ${pair.a.name} and ${pair.b.name}. Choose a ${flow ? 'name' : 'star'} to read the evidence.` : pair.a === pair.b ? `That is ${pair.a.name} twice. Choose another company to compare it with.` : empty.length ? `We have no recorded investors in ${empty.map((c) => c.name).join(' or ')}.` : `No shared investors found in our sources for ${pair.a.name} and ${pair.b.name}.`}</p>
      {#if !flow}<ul class="d-key">{#each ['both', 'a', 'b'] as g}<li><button onclick={() => pair.pick(g)}><i style:--c={TONE[g]}></i>{pair.says(g)}<b>{pair.groups[g].length}</b></button></li>{/each}</ul>{/if}
      {#if flow}{@render list()}{/if}{#if pair.lead.length}<h3 class="k-caps">First of them to back</h3><ul class="d-first">{#each pair.lead as l}<li><button onclick={() => pair.tell(l.x)} onpointerenter={pointed(() => (pair.hot = l.x))} onpointerleave={() => (pair.hot = null)}><small style:color={TONE[l.g]}>{pair[l.g].name}</small><Mark id={l.x.id} size={24} color="#ffe2a8" /><span>{l.x.name}{l.more ? ` +${l.more}` : ''}</span><time>{l.say}</time></button></li>{/each}</ul>{/if}
    {:else}<p class="d-lead">{count(pair.groups[pair.group].length, 'investor backs', 'investors back')} {pair[pair.group].name} but not {pair[pair.group === 'a' ? 'b' : 'a'].name}.</p>{@render list()}{/if}
  </section>
</Stage>

<style>
  .d-picks { position: absolute; z-index: 5; right: 24px; top: 10px; display: flex; align-items: center; gap: 20px; font-size: 18px; }
  h1 { position: absolute; left: 36px; top: 148px; font-size: 58px; line-height: 58px; }
  .d-side { position: absolute; left: 36px; top: 288px; width: 296px; height: 520px; display: flex; flex-direction: column; } .d-lead { font-size: 20px; line-height: 30px; color: #e8e2d8; } .d-grow { flex: 1; min-height: 0; padding-right: 10px !important; }
  .d-swap { min-width: 26px; height: 40px; text-align: center !important; } .d-swap:hover { color: var(--gold); } #evidence-title { outline: none !important; }
  .d-key { margin: 22px 0 24px !important; padding-bottom: 22px !important; border-bottom: 1px solid #ffffff40; } .d-key button { display: flex; align-items: center; gap: 18px; width: 100%; height: 40px; font-size: 19px; } .d-key b { margin-left: auto; font-weight: 440; font-size: 21px; } .d-key button:hover, .d-first button:hover span, .d-list button:hover span { color: var(--gold); }
  i { flex: none; width: 16px; height: 16px; border-radius: 50%; background: var(--c); box-shadow: 0 0 14px var(--c); }
  .d-first { margin-top: 12px !important; } .d-first button { display: grid; grid-template-columns: 24px 1fr auto; align-items: center; column-gap: 14px; width: 100%; padding: 5px 0; } .d-first small { grid-column: 1 / -1; font-size: 15px; font-style: italic; } .d-first span { font-size: 21px; } time { font-size: 16.5px; color: #ddd6ca; white-space: nowrap; }
  .d-top { display: flex; justify-content: space-between; align-items: flex-start; } h2 { font-size: 33px; line-height: 37px; } .d-sub { margin: 4px 0 16px !important; color: var(--dim); font-size: 17px; }
  .d-list { margin-top: 12px !important; } .d-list button { display: flex; align-items: center; gap: 13px; width: 100%; min-height: 34px; font-size: 17.5px; line-height: 21px; } .d-list i { width: 9px; height: 9px; } .d-list span { flex: 1; } .d-list time { font-size: 15px; color: var(--dim); }
  .d-tabs { position: absolute; left: 938px; top: 846px; transform: translateX(-50%); display: flex; border: 1px solid #c9d6ea66; border-radius: 24px; background: #060b14cc; } .d-tabs button { display: flex; align-items: center; justify-content: center; gap: 14px; height: 46px; min-width: 244px; padding: 0 28px; margin: -1px; border: 1px solid transparent; border-radius: 24px; font-size: 19px; white-space: nowrap; transition: border-color .2s, background .2s; } .d-tabs button:hover { background: #ffffff0f; } .d-tabs button[aria-pressed='true'] { border-color: var(--c); background: color-mix(in srgb, var(--c) 13%, #060b14); box-shadow: 0 0 22px -6px var(--c), inset 0 0 18px -8px var(--c); }
  .d-mid { text-anchor: middle; fill: var(--cream); } .d-name { text-anchor: middle; fill: var(--cream); letter-spacing: -.02em; } .d-big { font-size: 74px; text-anchor: middle; letter-spacing: -.03em; font-variant-numeric: lining-nums; } .d-huge { font-size: 98px; text-anchor: middle; fill: url(#d-n); letter-spacing: -.03em; font-variant-numeric: lining-nums; }
  .d-who { font-size: 17px; font-weight: 460; fill: #fff7e8; } .d-own { font-size: 15px; font-weight: 460; fill: #fff; text-anchor: middle; paint-order: stroke; stroke: #070c16e0; stroke-width: 4px; stroke-linejoin: round; transition: opacity .2s; } .d-tip { font-size: 17px; }
  .d-star { cursor: pointer; transition: opacity .25s; } .d-star:focus-visible { outline: none !important; } .d-star:focus-visible :global(path) { stroke: #fff; stroke-width: 2; } .d-fade { transition: opacity .3s; } .d-line { fill: none; stroke: #e9bf74; stroke-width: 1.1; opacity: .62; stroke-dasharray: 1; animation: draw 1.5s .25s ease-in-out backwards; } @keyframes draw { from { stroke-dashoffset: 1; } } .d-in { animation: in .5s var(--at) backwards; } @keyframes in { from { opacity: 0; } }

  :global(.k-flow) { :is(h1, .d-side, .d-tabs, .d-picks) { position: static; width: auto; height: auto; transform: none; } h1 :global(br) { display: none; }
    .d-picks :global(i) { left: 11px; } .d-picks :global(.k-pick > svg) { right: 11px; } .d-picks :global(input) { padding: 2px 25px 0 44px; font-size: 17.5px; }
    .d-picks { position: relative; inset: 0; z-index: 3; display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 9px; margin-top: 18px; font-size: 16px; } .d-small { width: 100%; height: auto; margin: 18px 0 14px; font-variant-numeric: lining-nums; }
    .d-tabs { border-radius: 23px; } .d-tabs button { flex: 1; min-width: 0; padding: 0 8px; gap: 7px; font-size: 15px; line-height: 17px; white-space: normal; } .d-tabs svg { display: none; } .d-side { margin-top: 20px; min-height: 60svh; } .d-list button { min-height: 46px; border-bottom: 1px solid #ffffff1c; font-size: 18px; } .d-key button, .d-first button { min-height: 46px; } .d-first { margin-bottom: 24px !important; } h3.k-caps { margin-top: 28px; } }
</style>
