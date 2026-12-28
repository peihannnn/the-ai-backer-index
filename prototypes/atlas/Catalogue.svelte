<script>
  // Compare 3, the star catalogue: every investor as a small orbit. A longer arc means an earlier first investment.
  import Stage from './Stage.svelte'
  import Mark from './Mark.svelte'
  import Picker from './Picker.svelte'
  import Proof from './Proof.svelte'
  import { Pair } from './pair.svelte.js'
  import { ROSE, BLUE, GOLD, TONE, count, spark, wrap, wide } from './draw.svelte.js'
  let { atlas, evidence } = $props()
  const pair = new Pair(atlas, evidence), X0 = 566, X1 = 1572, Y0 = 164, Y1 = 852, NOW = 2027
  let reading = $state(false)
  const grid = $derived.by(() => {
    const list = pair.groups[pair.group], n = list.length, cols = n > 48 ? 9 : n > 35 ? 8 : n > 20 ? 7 : n > 12 ? 5 : n > 6 ? 4 : 3, rows = Math.max(1, Math.ceil(n / cols)), cw = (X1 - X0) / cols, ch = Math.min(200, (Y1 - Y0) / rows), k = Math.min(1.25, cw / 200, ch / 160), top = Y0 + Math.max(0, (Y1 - Y0 - rows * ch) / 2) * 0.35
    const since = Math.min(2021, ...list.map((x) => x.since)), px = Math.max(14, Math.min(20, 19.5 * k))
    // Half an orbit for each company, from today at the foot round to the top.
    const arc = (x0, y0, side, d) => { const s = side === 'a' ? -1 : 1, far = d.t === null ? 0.3 : 0.46 + 0.54 * Math.sqrt(Math.min(1, Math.max(0, (NOW - d.t) / (NOW - since)))), p = (q) => { const a = 0.16 + q * 2.75, u = Math.sin(a) * 60 * k * s, v = Math.cos(a) * 25 * k, t = -0.21; return [x0 + u * Math.cos(t) - v * Math.sin(t), y0 + u * Math.sin(t) + v * Math.cos(t)] }, bits = []
      for (let i = 0; i < 10; i++) { const m = [0, 0.5, 1].map((h) => p(((i + h) / 10) * far)); bits.push({ d: `M${m.map((q) => q.map((z) => z.toFixed(2)).join(' ')).join('L')}`, o: 0.08 + 0.92 * ((i + 1) / 10) ** 1.3 }) }
      return { bits, end: p(far), side, known: d.t !== null } }
    return list.map((x, i) => { const cx = X0 + (i % cols + 0.5) * cw, cy = top + (Math.floor(i / cols) + 0.5) * ch - 27 * k, lines = wrap(x.name, px, cw - 14); return { x, cx, cy, cw, ch, k, px, lines, arcs: ['a', 'b'].filter((g) => x[g]).map((g) => arc(cx, cy, g, x[g])), when: ['a', 'b'].filter((g) => x[g]).map((g) => ({ g, say: x[g].t === null ? 'no date' : x[g].say })) } })
  })
  let shown = ''
  $effect.pre(() => { const key = pair.a.id + pair.b.id + pair.group; if (key !== shown) { shown = key; reading = false; pair.open = pair.groups[pair.group][0] ?? null } })
  const told = $derived(reading ? pair.open : pair.now), press = (x) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pair.open = x } }
  // The small picture on the left is also the switch between the three groups.
  const VX = 268, VY = 588, VR = 122, OFF = 76, TIP = Math.sqrt(VR * VR - OFF * OFF), lens = `M${VX} ${VY - TIP}A${VR} ${VR} 0 0 1 ${VX} ${VY + TIP}A${VR} ${VR} 0 0 1 ${VX} ${VY - TIP}Z`
  window.compare = { pair, choose: (x, y) => pair.choose(pair.get(x), pair.get(y)), group: (g) => pair.pick(g), companies: pair.companies, grid: () => grid }
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') reading = false }} />
<Stage haze={0.3} page="cat">
  <svg viewBox="0 0 1600 900" width="1600" height="900" role="group" aria-label="{pair.groups[pair.group].length} investors: {pair.says(pair.group)}">
    <defs><radialGradient id="s-s"><stop stop-color="#fff3d2" stop-opacity=".95" /><stop offset=".18" stop-color={GOLD} stop-opacity=".45" /><stop offset=".5" stop-color={GOLD} stop-opacity=".12" /><stop offset="1" stop-color={GOLD} stop-opacity="0" /></radialGradient><linearGradient id="s-n" x2="0" y2="1"><stop stop-color="#fff0c9" /><stop offset="1" stop-color="#eebb62" /></linearGradient><linearGradient id="s-ring" x1="1" x2="0" y2="1"><stop stop-color={GOLD} stop-opacity=".25" /><stop offset=".35" stop-color="#fff0c9" /><stop offset="1" stop-color={GOLD} stop-opacity=".35" /></linearGradient><radialGradient id="s-in"><stop offset=".6" stop-color={GOLD} stop-opacity="0" /><stop offset="1" stop-color={GOLD} stop-opacity=".16" /></radialGradient>
      {#each ['a', 'b'] as g}<radialGradient id="s-v{g}"><stop offset=".3" stop-color={TONE[g]} stop-opacity=".02" /><stop offset="1" stop-color={TONE[g]} stop-opacity=".3" /></radialGradient>{/each}<radialGradient id="s-vl"><stop stop-color="#14110c" /><stop offset="1" stop-color="#5a431e" /></radialGradient></defs>
    <path d="M40 142H1560M534 180V862" stroke="#e9c98a" opacity=".32" />
    {#if !reading}<text class="s-huge" x="44" y="432" style:fill={pair.group === 'both' ? 'url(#s-n)' : TONE[pair.group]}>{pair.groups[pair.group].length}</text><text class="k-caps" x={86 + wide(String(pair.groups[pair.group].length), 106)} y="394" style:fill="var(--cream)" style:font-size="19px">{pair.group === 'both' ? 'shared' : pair[pair.group].name.slice(0, 16)}</text><text class="k-caps" x={86 + wide(String(pair.groups[pair.group].length), 106)} y="423" style:fill="var(--cream)" style:font-size="19px">{pair.group === 'both' ? (pair.groups.both.length === 1 ? 'investor' : 'investors') : 'only'}</text>
      {#each [['a', VX - OFF, ROSE], ['b', VX + OFF, BLUE]] as [g, x, c]}<!-- svelte-ignore a11y_no_static_element_interactions --><g class="s-part" role="button" tabindex="0" aria-label={pair.says(g)} onclick={() => pair.pick(g)} onkeydown={(e) => { if (e.key === 'Enter') pair.pick(g) }}><circle cx={x} cy={VY} r={VR} fill="url(#s-v{g})" /><circle cx={x} cy={VY} r={VR} fill="none" stroke={c} stroke-width="6" opacity=".18" /><circle cx={x} cy={VY} r={VR} fill="none" stroke={c} stroke-width={pair.group === g ? 2.6 : 1.4} /></g>{/each}
      <!-- svelte-ignore a11y_no_static_element_interactions --><g class="s-part" role="button" tabindex="0" aria-label="Shared" onclick={() => pair.pick('both')} onkeydown={(e) => { if (e.key === 'Enter') pair.pick('both') }}><path d={lens} fill="url(#s-vl)" /><path d={lens} fill="none" stroke={GOLD} stroke-width="7" opacity=".2" /><path d={lens} fill="none" stroke={GOLD} stroke-width={pair.group === 'both' ? 2.4 : 1.2} /></g>
      {#each [-1, 1] as s}<circle cx={VX} cy={VY + s * TIP} r="13" fill="url(#s-s)" />{/each}
      {#each [['a', VX - 122], ['both', VX], ['b', VX + 122]] as [g, x]}<text class="s-vn" {x} y={VY + 4}>{pair.groups[g].length}</text><text class="s-vl" {x} y={VY + 29}>{g === 'both' ? 'both' : 'only'}</text>{/each}
      <text class="s-vc" x={VX - 116} y={VY + VR + 31} style:fill={ROSE}>{pair.a.name}</text><text class="s-vc" x={VX + 116} y={VY + VR + 31} style:fill={BLUE}>{pair.b.name}</text>{/if}

    {#key pair.a.id + pair.b.id + pair.group}{#each grid as c, n (c.x.id)}{@const on = pair.now?.id === c.x.id}<!-- svelte-ignore a11y_no_static_element_interactions -->
      <g class="s-cell" data-id={c.x.id} role="button" tabindex="0" aria-label="{c.x.name}, {c.when.map((q) => `${pair[q.g].name} ${q.say}`).join(', ')}" onpointerenter={() => (pair.hot = c.x)} onpointerleave={() => (pair.hot = null)} onclick={() => (pair.open = c.x)} onkeydown={press(c.x)}><g class="s-in" style:--at="{n * 28}ms">
        <rect x={c.cx - c.cw / 2} y={c.cy - 45 * c.k} width={c.cw} height={c.ch - 4} fill="transparent" />
        {#if on}<ellipse cx={c.cx} cy={c.cy} rx={77 * c.k} ry={43 * c.k} fill="url(#s-in)" stroke={GOLD} stroke-width="6" stroke-opacity=".14" /><ellipse cx={c.cx} cy={c.cy} rx={77 * c.k} ry={43 * c.k} fill="none" stroke="url(#s-ring)" stroke-width="1.7" />{/if}
        <ellipse cx={c.cx} cy={c.cy} rx={60 * c.k} ry={25 * c.k} transform="rotate(-12 {c.cx} {c.cy})" fill="none" stroke="#c9d6ea" stroke-width=".7" opacity=".17" />
        {#each c.arcs as q}{#each q.bits as b}<path d={b.d} fill="none" stroke={TONE[q.side]} stroke-width="1.8" stroke-linecap="round" opacity={b.o} stroke-dasharray={q.known ? null : '2 3'} />{/each}<circle cx={q.end[0]} cy={q.end[1]} r={7.5 * c.k} fill={TONE[q.side]} opacity=".26" /><circle cx={q.end[0]} cy={q.end[1]} r={3.3 * Math.max(0.75, c.k)} fill={q.side === 'a' ? '#ffd9e2' : '#dbeeff'} />{/each}
        <circle cx={c.cx} cy={c.cy} r={(on ? 30 : 23) * c.k} fill="url(#s-s)" /><path d={spark(c.cx, c.cy, (on ? 16 : 13) * c.k)} fill="#fff6df" />
        {#each c.lines as t, j}<text class="s-who" x={c.cx} y={c.cy + 48 * c.k + 12 + j * c.px * 1.08} style:font-size="{c.px}px">{t}</text>{/each}
        <text class="s-when" x={c.cx} y={c.cy + 48 * c.k + 12 + (c.lines.length - 1) * c.px * 1.08 + Math.max(17, 21 * c.k)} style:font-size="{Math.max(12.5, Math.min(15, 15 * c.k))}px">{#each c.when as w, j}{#if j}<tspan fill="#77839a" dx="6">·</tspan>{/if}<tspan fill={TONE[w.g]} dx={j ? 6 : 0}>{w.say}</tspan>{/each}</text></g></g>{/each}{/key}
    {#if !grid.length}<text class="s-none" x={(X0 + X1) / 2} y="480">Nobody on record</text>{/if}
    <text class="s-note" x={X1 - 12} y="888">Longer arc: an earlier first investment. Dotted: date unknown.</text>
  </svg>

  <div class="k-brand s-brand">The AI Backer Index</div><nav class="k-nav s-nav"><a href="?view=home">Star chart</a><a href="?view=catalogue" aria-current="page">Compare</a><span>About</span></nav>
  <div class="s-picks"><Picker {pair} side="a" /><button onclick={() => pair.choose(pair.b, pair.a)} aria-label="Swap the two companies"><svg width="34" height="16" viewBox="0 0 34 16"><path d="M8 2L2 8l6 6M26 2l6 6-6 6M3 6h28M3 10h28" fill="none" stroke="currentColor" stroke-width="1.2" /></svg></button><Picker {pair} side="b" /></div>
  <div class="s-strip"><p style:color={ROSE}>{pair.a.name} <b>{count(pair.a.by.size, 'investor', 'investors')}</b></p><p style:color={BLUE}>{pair.b.name} <b>{count(pair.b.by.size, 'investor', 'investors')}</b></p>{#each ['both', 'a', 'b'] as g}<button style:color={TONE[g]} aria-pressed={pair.group === g} onclick={() => pair.pick(g)}>{g === 'both' ? 'Both' : `${pair[g].name} only`}&nbsp; <b>{pair.groups[g].length}</b></button>{/each}</div>
  {#if reading && pair.open}<section class="s-read"><button class="k-link" onclick={() => (reading = false)}>← Back</button><h2>{pair.open.name}</h2><p class="s-sub">Backs {count(pair.open.i.backs.size, 'AI company', 'AI companies')}. <a class="k-link" href="?view=home&investor={pair.open.id}">Its star chart</a></p><div class="k-scroll"><Proof {pair} of={pair.open} /></div></section>
  {:else}<h1>Who invested<br />in both?</h1>{#if told}<section class="s-told" aria-live="polite"><div><h2 style:font-size="{Math.min(34, (34 * 212) / wide(told.name, 34))}px">{told.name}</h2><button class="k-link" onclick={() => { pair.open = told; reading = true }}>Read the evidence</button></div><ul>{#each ['a', 'b'] as g}{#if told[g]}<li><Mark id={pair[g].id} size={24} color={TONE[g]} /><span>{pair[g].name}</span><time>{told[g].say}</time></li>{/if}{/each}</ul></section>{/if}{/if}
</Stage>

<style>
  .s-brand { position: absolute; left: 38px; top: 10px; font-size: 32px; } .s-nav { position: absolute; left: 380px; top: 16px; padding-left: 38px; border-left: 1px solid #ffffff44; } .s-picks { position: absolute; z-index: 5; right: 38px; top: 11px; display: flex; align-items: center; gap: 22px; } .s-picks button:hover { color: var(--gold); }
  .s-strip { position: absolute; left: 40px; right: 40px; top: 84px; display: flex; justify-content: space-between; align-items: center; font-size: 25px; white-space: nowrap; } .s-strip > * { padding-left: 34px; border-left: 1px solid #e9c98a55; line-height: 30px; } .s-strip > :first-child { padding-left: 14px; border: 0; } .s-strip p b { margin-left: 6px; } .s-strip b { font-weight: 440; font-size: 23px; color: var(--cream); } .s-strip button { font-size: 25px; line-height: 30px; text-decoration: underline transparent 1.5px; text-underline-offset: 8px; } .s-strip button:hover, .s-strip button[aria-pressed='true'] { text-decoration-color: currentColor; }
  h1 { position: absolute; left: 40px; top: 176px; font-size: 78px; line-height: 77px; white-space: nowrap; }
  .s-told { position: absolute; left: 40px; top: 766px; width: 462px; display: flex; align-items: center; padding-top: 18px; border-top: 1px solid #e9c98a55; } .s-told div { width: 214px; } .s-told h2 { line-height: 1.12; } .s-told .k-link { margin-top: 4px; font-size: 16.5px; } .s-told ul { flex: 1; margin-left: 14px; padding-left: 22px; border-left: 1px solid #ffffff33; } .s-told li { display: flex; align-items: center; gap: 12px; height: 36px; font-size: 17px; white-space: nowrap; } .s-told span { max-width: 104px; overflow: hidden; text-overflow: ellipsis; } .s-told time { margin-left: auto; }
  .s-read { position: absolute; left: 40px; top: 166px; width: 468px; height: 696px; display: flex; flex-direction: column; } .s-read h2 { margin-top: 12px; font-size: 44px; line-height: 48px; color: var(--gold); } .s-sub { margin: 4px 0 18px !important; font-size: 18px; color: var(--dim); } .s-read .k-scroll { flex: 1; min-height: 0; padding-right: 14px; } .s-read > button { align-self: flex-start; }
  .s-huge { font-size: 106px; letter-spacing: -.03em; font-variant-numeric: lining-nums; } .s-vn { font-size: 40px; text-anchor: middle; fill: var(--cream); font-variant-numeric: lining-nums; } .s-vl { font-size: 19px; text-anchor: middle; fill: var(--cream); } .s-vc { font-size: 18px; font-style: italic; text-anchor: middle; }
  .s-part, .s-cell { cursor: pointer; } .s-part :global(*) { transition: stroke-width .15s; } .s-part:hover :global([fill='none']) { stroke-width: 3; } .s-cell:focus-visible, .s-part:focus-visible { outline: none !important; } .s-cell:focus-visible text { text-decoration: underline; } .s-who { text-anchor: middle; fill: #f8eede; font-weight: 450; } .s-when { text-anchor: middle; font-variant-numeric: lining-nums; } .s-cell:hover .s-who { fill: #fff; } .s-note { font-size: 15px; font-style: italic; fill: var(--dim); text-anchor: end; } .s-none { font-size: 24px; font-style: italic; fill: var(--dim); text-anchor: middle; }
  .s-in { animation: in .5s var(--at) backwards; } @keyframes in { from { opacity: 0; } }
</style>
