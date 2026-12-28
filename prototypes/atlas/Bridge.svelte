<script>
  // Compare 2, the orbital bridge: two worlds, and one line for each investor that crosses from one to the other.
  import Stage from './Stage.svelte'
  import Mark from './Mark.svelte'
  import Picker from './Picker.svelte'
  import Proof from './Proof.svelte'
  import { Pair } from './pair.svelte.js'
  import { ROSE, BLUE, GOLD, TONE, count, spark, wide } from './draw.svelte.js'
  let { atlas, evidence } = $props()
  const pair = new Pair(atlas, evidence), CY = 505, AX = 214, BX = 1386, ORB = 80, dark = '#070d18'
  let reading = $state(false)
  // Each line has a lane of its own, and names take turns between the columns, so no line runs through a name or over another line.
  const lanes = $derived.by(() => {
    const g = pair.group, list = pair.groups[g], n = list.length, cols = n > 36 ? 5 : n > 20 ? 4 : n > 2 ? 3 : 1, step = Math.min(n > 8 ? 30 : 60, 366 / Math.max(1, n - 1)), px = Math.max(13.5, Math.min(20, step * 0.98)), L = 398, room = cols > 3 ? 610 : 540, apart = room / (cols - 1 || 1)
    const env = (x) => 1 - 0.07 * ((x - 800) / 360) ** 2, slope = (x) => (-0.14 * (x - 800)) / 360 ** 2
    return list.map((x, k) => {
      const off = (k - (n - 1) / 2) * step, y = (u) => CY + off * env(u), col = k % cols, sx = cols === 1 ? 740 : L + 24 + (col * room) / (cols - 1 || 1) - (cols > 3 ? 20 : 0), fits = (t) => cols < 4 || wide(t, px) < apart - 42, name = fits(x.name) ? x.name : [...x.name].map((_, i) => x.name.slice(0, -i - 1).trimEnd() + '…').find(fits), w = wide(name, px), tx = sx + 19, share = n > 1 ? (k / (n - 1)) * 2 - 1 : 0, ang = share * 0.86
      const a0 = [AX + Math.cos(ang) * ORB, CY + Math.sin(ang) * ORB], b0 = [BX - Math.cos(ang) * ORB, CY + Math.sin(ang) * ORB], E = 1172, through = (u, v) => { let d = ''; const m = Math.max(1, Math.ceil((v - u) / 30)); for (let i = 1; i <= m; i++) { const q = u + ((v - u) * i) / m; d += `L${q.toFixed(1)} ${y(q).toFixed(2)}` } return d }
      const enter = `M${a0[0]} ${a0[1]}C${a0[0] + 80} ${a0[1] + Math.sin(ang) * 46} ${L - 82} ${y(L) - off * slope(L) * 82} ${L} ${y(L)}`, leave = `C${E + 82} ${y(E) + off * slope(E) * 82} ${b0[0] - 80} ${b0[1] + Math.sin(ang) * 46} ${b0[0]} ${b0[1]}`, end = tx + w + 9
      const left = g === 'b' ? '' : sx > L ? enter + through(L, sx - 6) : enter, right = g === 'a' ? '' : `M${end} ${y(end)}${end < E ? through(end, E) : ''}${leave}`
      return { x, name, sx, y: y(sx), ty: step < 17 ? y(tx + w / 2) : (y(sx) + y(tx + w / 2)) / 2, tx, w, px, left, right }
    })
  })
  const lit = $derived(pair.now ?? null), card = $derived(pair.open ?? pair.hot)
  // The first one is chosen at the start, so the page opens with an answer on it.
  let shown = ''
  $effect.pre(() => { const key = pair.a.id + pair.b.id + pair.group; if (key !== shown) { shown = key; reading = false; pair.open = pair.groups[pair.group][0] ?? null } })
  const take = (x) => { pair.open = x }, press = (x) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); take(x) } }
  window.compare = { pair, choose: (x, y) => pair.choose(pair.get(x), pair.get(y)), group: (g) => pair.pick(g), companies: pair.companies, lanes: () => lanes }
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') { if (reading) reading = false; else pair.open = null } }} />
<Stage haze={0.3} page="bridge">
  <svg viewBox="0 0 1600 900" width="1600" height="900" role="group" aria-label="{pair.groups[pair.group].length} investors: {pair.says(pair.group)}">
    <defs><linearGradient id="b-l" gradientUnits="userSpaceOnUse" x1="290" x2="1100"><stop stop-color={ROSE} /><stop offset=".55" stop-color="#e9a38f" /><stop offset="1" stop-color={GOLD} /></linearGradient><linearGradient id="b-r" gradientUnits="userSpaceOnUse" x1="560" x2="1310"><stop stop-color={GOLD} /><stop offset=".4" stop-color="#b7c4d8" /><stop offset="1" stop-color={BLUE} /></linearGradient>
      <radialGradient id="b-s"><stop stop-color="#fff3d2" stop-opacity=".95" /><stop offset=".18" stop-color={GOLD} stop-opacity=".5" /><stop offset=".5" stop-color={GOLD} stop-opacity=".12" /><stop offset="1" stop-color={GOLD} stop-opacity="0" /></radialGradient><linearGradient id="b-n" x2="0" y2="1"><stop stop-color="#fff0c9" /><stop offset="1" stop-color="#eebb62" /></linearGradient>
      {#each [['a', ROSE], ['b', BLUE]] as [g, c]}<radialGradient id="b-o{g}"><stop stop-color="#05080f" /><stop offset=".68" stop-color="#070a13" /><stop offset="1" stop-color={c} stop-opacity=".42" /></radialGradient><radialGradient id="b-h{g}"><stop offset=".48" stop-color={c} stop-opacity=".5" /><stop offset=".66" stop-color={c} stop-opacity=".13" /><stop offset="1" stop-color={c} stop-opacity="0" /></radialGradient>{/each}
      <linearGradient id="b-arc" gradientUnits="userSpaceOnUse" x1="500" x2="1100"><stop stop-color={GOLD} stop-opacity="0" /><stop offset=".32" stop-color={GOLD} stop-opacity=".7" /><stop offset=".68" stop-color={GOLD} stop-opacity=".7" /><stop offset="1" stop-color={GOLD} stop-opacity="0" /></linearGradient></defs>
    <path d="M500 300Q600 246 724 243M876 243Q1000 246 1100 300" fill="none" stroke="url(#b-arc)" />
    <text class="b-huge" x="800" y="262" style:fill={pair.group === 'both' ? 'url(#b-n)' : TONE[pair.group]}>{pair.groups[pair.group].length}</text><text class="k-caps b-mid" x="800" y="291">{pair.group === 'both' ? (pair.groups.both.length === 1 ? 'shared investor' : 'shared investors') : pair.says(pair.group)}</text>

    {#key pair.a.id + pair.b.id + pair.group}<g class="b-all">
      {#each lanes as l (l.x.id)}{@const on = lit?.id === l.x.id}{#each [[l.left, 'b-l'], [l.right, 'b-r']] as [d, c]}{#if d}{#if on}<path {d} class="b-line" stroke="url(#{c})" stroke-width="9" opacity=".16" /><path {d} class="b-line" stroke="url(#{c})" stroke-width="5" opacity=".28" />{/if}<path {d} class="b-line" stroke="url(#{c})" stroke-width={on ? 2.2 : 1} opacity={on ? 1 : 0.34} />{/if}{/each}{/each}</g>
      {#each lanes as l, k (l.x.id)}{@const on = lit?.id === l.x.id}<!-- svelte-ignore a11y_no_static_element_interactions -->
        <g class="b-who" data-id={l.x.id} role="button" tabindex="0" aria-label={l.x.name} onpointerenter={() => (pair.hot = l.x)} onpointerleave={() => (pair.hot = null)} onclick={() => take(l.x)} onkeydown={press(l.x)}><g class="b-in" style:--at="{400 + k * 35}ms"><circle cx={l.sx} cy={l.y} r={on ? 34 : 19} fill="url(#b-s)" /><path d={spark(l.sx, l.y, on ? 18 : Math.min(12, l.px * 0.62))} fill="#fff6df" /><text x={l.tx} y={l.ty + l.px * 0.31} style:font-size="{l.px}px" fill={on ? '#fff' : '#f3ebdd'} class={[on && 'b-on']}>{l.name}</text></g><rect x={l.sx - 14} y={l.y - Math.max(9, l.px * 0.7)} width={l.w + 40} height={Math.max(18, l.px * 1.4)} fill="transparent" /></g>{/each}{/key}
    {#if !lanes.length}<text class="b-none" x="800" y="510">No line crosses between them</text>{/if}

    {#each [['a', AX, ROSE], ['b', BX, BLUE]] as [g, x, c]}{@const s = g === 'a' ? -1 : 1}{@const name = pair[g].name}{@const px = Math.min(26, (26 * 126) / wide(name, 26))}<circle cx={x} cy={CY} r={ORB * 1.75} fill="url(#b-h{g})" style:pointer-events="none" /><circle cx={x} cy={CY} r={ORB} fill="url(#b-o{g})" /><circle cx={x} cy={CY} r={ORB} fill="none" stroke={c} stroke-width="2.6" /><circle cx={x} cy={CY} r={ORB} fill="none" stroke="#fff" stroke-width="1" opacity=".7" />
      <g transform="translate({x - 22} {CY - 48})"><Mark id={pair[g].id} size={44} color="#fff6ea" /></g><text class="b-orb" {x} y={CY + 26} style:font-size="{px}px">{name}</text>
      <path d="M{x + s * 34} {CY - 92}Q{x + s * 46} {CY - 120} {x + s * 62} {CY - 134}M{x + s * 34} {CY + 92}Q{x + s * 46} {CY + 118} {x + s * 60} {CY + 128}" fill="none" stroke={c} opacity=".55" />
      <text class="b-num" x={x + s * 112} y={CY - 138}>{pair[g].by.size}</text><text class="k-caps b-mid b-small" x={x + s * 112} y={CY - 116}>total</text><text class="k-caps b-mid b-small" x={x + s * 112} y={CY - 99}>investors</text>
      <!-- svelte-ignore a11y_no_static_element_interactions --><g class="b-pick" role="button" tabindex="0" aria-label="{pair.groups[g].length} back {name} only" onclick={() => pair.pick(pair.group === g ? 'both' : g)} onkeydown={(e) => { if (e.key === 'Enter') pair.pick(pair.group === g ? 'both' : g) }}><text class="b-num" x={x + s * 112} y={CY + 132} style:fill={c}>{pair.groups[g].length}</text><text class="k-caps b-mid b-small" x={x + s * 112} y={CY + 155} style:fill={c}>{name.length < 13 ? name : 'only'}</text><text class="k-caps b-mid b-small" x={x + s * 112} y={CY + 172} style:fill={c}>{name.length < 13 ? 'only' : 'here'}</text><rect x={x + s * 112 - 60} y={CY + 92} width="120" height="86" fill="transparent" /></g>{/each}
  </svg>

  <div class="k-brand b-brand"><svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true"><path d={spark(15, 15, 14)} fill="#ffe2a8" /></svg>The AI Backer Index</div><nav class="k-nav b-nav"><a href="?view=home">Star chart</a><a href="?view=bridge" aria-current="page">Compare</a><span>About</span></nav>
  <h1>Who invested in both?</h1><p class="b-sub">{#if !lanes.length}Nobody on record{pair.group === 'both' ? ` backs both ${pair.a.name} and ${pair.b.name}` : ''}.{:else if pair.group === 'both'}The <b>{pair.groups.both.length}</b> {pair.groups.both.length === 1 ? 'investor' : 'investors'} backing both {pair.a.name} and {pair.b.name}.{:else}The <b style:color={TONE[pair.group]}>{pair.groups[pair.group].length}</b> backing {pair[pair.group].name} but not {pair[pair.group === 'a' ? 'b' : 'a'].name}.{/if}</p>
  <div class="b-picks"><Picker {pair} side="a" width={246} /><button onclick={() => pair.choose(pair.b, pair.a)} aria-label="Swap the two companies"><svg width="34" height="16" viewBox="0 0 34 16"><path d="M8 2L2 8l6 6M26 2l6 6-6 6M2 8h30" fill="none" stroke="currentColor" stroke-width="1.4" /></svg></button><Picker {pair} side="b" width={246} /></div>

  <div class="b-stats">{#each [['a', pair.a.by.size, pair.a.name, 'only'], ['both', pair.groups.both.length, 'Invested', 'in both'], ['b', pair.b.by.size, pair.b.name, 'only']] as [g, , top, low]}<button aria-pressed={pair.group === g} style:--c={TONE[g]} onclick={() => pair.pick(g)}><b>{pair.groups[g].length}</b><span>{top}<br />{low}</span></button>{/each}</div>
  {#if card}<section class={['b-card', reading && 'b-open']} aria-live="polite"><div class="b-who2"><Mark id={card.id} size={46} color={TONE[card.side]} /><div><h2 style:font-size="{Math.min(36, (36 * 226) / wide(card.name, 36))}px">{card.name}</h2><p>Backs {count(card.i.backs.size, 'AI company', 'AI companies')}. <a class="k-link" href="?view=home&investor={card.id}">Its star chart</a></p></div></div>
    <div class="b-dates"><h3 class="k-caps">First investment</h3>{#each ['a', 'b'] as g}{#if card[g]}<p><i style:--c={TONE[g]}></i>{card[g].say} <span>— {pair[g].name}</span></p>{/if}{/each}<button class="k-link" onclick={() => { pair.open = card; reading = !reading }} aria-expanded={reading}>{reading ? 'Hide the evidence' : 'Read the evidence'}</button></div>
    {#if pair.open}<button class="k-x" onclick={() => { pair.open = null; reading = false }} aria-label="Close {card.name}"><svg width="16" height="16" viewBox="0 0 14 14"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.2" /></svg></button>{/if}
    {#if reading && pair.open}<div class="b-proof k-scroll"><Proof {pair} of={pair.open} /></div>{/if}</section>{:else if lanes.length}<p class="b-hint">Point at a name to follow its line. Choose it to keep it.</p>{/if}
</Stage>

<style>
  .b-brand { position: absolute; left: 50px; top: 12px; display: flex; align-items: center; gap: 18px; height: 40px; } .b-nav { position: absolute; right: 42px; top: 16px; } h1 { position: absolute; left: 66px; top: 88px; font-size: 70px; line-height: 74px; white-space: nowrap; } .b-sub { position: absolute; left: 72px; top: 164px; font-size: 25px; font-style: italic; } .b-sub b { font-weight: 500; font-size: 32px; color: var(--gold); font-style: normal; }
  .b-picks { position: absolute; z-index: 5; right: 42px; top: 114px; display: flex; align-items: center; gap: 22px; } .b-picks button:hover { color: var(--gold); }
  .b-stats { position: absolute; left: 66px; top: 752px; display: flex; } .b-stats button { min-width: 134px; padding: 0 34px 0 30px; border-left: 1px solid #e9c98a66; opacity: .72; transition: opacity .2s; } .b-stats button:first-child { padding-left: 4px; border: 0; } .b-stats b { display: block; font-size: 45px; line-height: 46px; font-weight: 440; color: var(--c); font-variant-numeric: lining-nums; } .b-stats span { display: block; margin-top: 5px; font-size: 19px; line-height: 24px; } .b-stats button:hover, .b-stats button[aria-pressed='true'] { opacity: 1; } .b-stats button[aria-pressed='true'] span { text-decoration: underline; text-decoration-color: var(--c); text-underline-offset: 6px; text-decoration-thickness: 1px; }
  .b-card { position: absolute; z-index: 3; right: 42px; bottom: 40px; width: 724px; min-height: 142px; display: grid; grid-template-columns: 1fr 340px; align-items: center; box-sizing: border-box; padding: 16px 24px 16px 34px; border: 1px solid #e9c98a88; border-radius: 18px; background: linear-gradient(140deg, #1c1917f5, #0a0e17f7 45%); box-shadow: 0 0 40px -14px #ffd58766; } .b-who2 { display: flex; align-items: center; gap: 20px; } h2 { line-height: 1.1; white-space: nowrap; } .b-who2 p { color: var(--dim); font-size: 16px; }
  .b-dates { padding-left: 34px; border-left: 1px solid #ffffff33; } .b-dates h3 { margin-bottom: 7px; font-size: 12.5px; letter-spacing: .2em; font-weight: 500; } .b-dates p { display: flex; align-items: center; gap: 10px; font-size: 19px; line-height: 28px; white-space: nowrap; } .b-dates i { width: 9px; height: 9px; border-radius: 50%; background: var(--c); box-shadow: 0 0 9px var(--c); } .b-dates button { margin-top: 4px; font-size: 16.5px; } .k-x { position: absolute; right: 14px; top: 12px; }
  .b-proof { grid-column: 1 / -1; max-height: 380px; margin-top: 16px; padding-top: 16px; padding-right: 14px; border-top: 1px solid #ffffff26; } .b-hint { position: absolute; right: 42px; top: 800px; font-size: 19px; font-style: italic; color: var(--dim); }
  .b-huge { font-size: 92px; text-anchor: middle; letter-spacing: -.03em; font-variant-numeric: lining-nums; } .b-mid { text-anchor: middle; fill: var(--cream); font-size: 14px; } .b-small { font-size: 11.5px; } .b-num { font-size: 42px; text-anchor: middle; fill: var(--cream); font-variant-numeric: lining-nums; } .b-orb { text-anchor: middle; fill: #fff6ea; } .b-none { font-size: 24px; font-style: italic; fill: var(--dim); text-anchor: middle; }
  .b-line { fill: none; stroke-linecap: round; pointer-events: none; } .b-who, .b-pick { cursor: pointer; } .b-who text { font-weight: 450; paint-order: stroke; stroke: #050a12; stroke-width: 5px; stroke-linejoin: round; } .b-who .b-on { font-weight: 560; } .b-who:focus-visible text { text-decoration: underline; } .b-pick:hover .b-num { fill: #fff !important; }
  .b-all { animation: in 1s .1s backwards; } .b-in { animation: in .5s var(--at) backwards; } @keyframes in { from { opacity: 0; } }
</style>
