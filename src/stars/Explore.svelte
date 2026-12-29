<script>
  // Explore: one company in the middle, and every company it is tied to around it, one star for each kind of tie.
  // The address holds what is chosen: #/sea/<company>/<other>?type=investment&from=<investor>&record=<key>&filter=funded
  import { tick, untrack } from 'svelte'
  import Stage from './Stage.svelte'
  import Mark from './Mark.svelte'
  import Records from './Records.svelte'
  import { tieOf } from '../lib/atlas.js'
  import { FILTERS, NO_RECORD, START, countsOf, exploreHash, pairsOf, recordKey } from '../lib/explore.js'
  import { plainName, proofOf, sayTie } from './data.js'
  import { GOLD, count, short, spark, wide } from './draw.svelte.js'
  import { CX, CY, KINDS, R, alsoTied, linkOf, orbit } from './orbit.js'
  import { say } from './chart.js'
  import { flows, pointed } from './view.svelte.js'
  let { atlas, evidence, id = null, to = null, query = {} } = $props()
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, flow = $derived(flows())
  const focus = $derived(atlas.byId.get(id ?? START)), name = $derived(plainName(focus)), counts = $derived(countsOf(atlas, focus.id))
  // A kind that would leave out the chosen company gives way to all of them.
  const has = (f) => pairsOf(atlas, focus.id, f).some((p) => p.id === to), filter = $derived(counts[query.filter] && !(to && has('all') && !has(query.filter)) ? query.filter : 'all'), view = $derived(orbit(atlas, focus.id, filter)), ask = $derived(FILTERS.find((f) => f.id === filter).ask(name))

  // --- What is chosen stays; what is pointed at only shows for as long as you point ---
  const tie = $derived(to ? linkOf(atlas, focus.id, to, { ...query, filter }) : null)
  // A tie of another kind than the one on show is lit on the star the company does have here.
  const chosen = $derived(tie && (view.stars.find((s) => s.key === `${tie.group}/${to}`) ?? view.stars.find((s) => s.id === to)))
  const lost = $derived(to && !tie ? (atlas.byId.has(to) ? plainName(atlas.byId.get(to)) : `“${to}”`) : null)
  const first = $derived(tie && query.record ? tie.link.evidence.map((i) => evidence[i]).find((e) => recordKey(e) === query.record) : null)
  const gone = $derived(!!tie && !!query.record && !first)
  let hot = $state.raw(null), away = $state.raw(null), kind = $state(null)
  let flight
  $effect(() => { void focus.id; void filter; hot = away = kind = null; return () => clearTimeout(flight) })
  const lit = $derived(hot ?? chosen), mates = $derived(lit ? alsoTied(atlas, lit.id, focus.id) : new Set()), met = $derived(lit ? [...new Set(view.stars.filter((s) => mates.has(s.id)).map((s) => s.id))] : [])
  const bright = (s) => (lit ? s.id === lit.id || mates.has(s.id) : kind ? s.group === kind : true)
  const absent = $derived(KINDS.filter((k) => !counts[k.id]).map((k) => ({ funded: 'investors', backs: 'investments it made', business: 'business ties', other: 'other ties' })[k.id]))
  let trail = $state.raw([])
  $effect(() => { const next = focus.id; untrack(() => { const at = trail.indexOf(next); trail = at < 0 ? [...trail, next].slice(-4) : trail.slice(0, at + 1) }) })

  // --- Moving through it: every step is one step of the Back button ---
  const go = (change) => { const next = exploreHash({ focus: focus.id, filter, ...change }); if (next === location.hash) return Promise.resolve(); const done = new Promise((r) => addEventListener('hashchange', () => tick().then(r), { once: true })); location.hash = next; return done }
  async function choose(s) { hot = null; if (chosen?.key === s.key) return travel(s); await go({ pair: s.id, type: s.link.type, from: s.link.from }); document.getElementById('evidence-title')?.focus({ preventScroll: !flow }) }
  async function close() { const was = chosen?.key; hot = null; await go({}); document.querySelector(`main [data-key="${was}"]`)?.focus({ preventScroll: !flow }) }
  // To another star: the sky moves until that star is in the middle, and its own ties light up around it.
  function travel(s) { if (away) return; const there = () => (location.hash = exploreHash({ focus: s.id })); if (calm || flow) return there(); hot = null; away = s; flight = setTimeout(there, 620) }
  const press = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn() } }
  function keys(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, dialog')) return
    if (e.key === 'Escape' && (chosen || lost)) return close()
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], at = view.stars.findIndex((s) => s.key === e.target.dataset?.key)
    if (step && at >= 0 && e.target.closest('svg')) { e.preventDefault(); document.querySelector(`svg [data-key="${view.stars[(at + step + view.stars.length) % view.stars.length].key}"]`)?.focus() }
  }
  // A finger is wider than a star: on a small chart a tap takes the nearest one.
  function near(e) { if (!flow || !view.stars.length) return; const m = e.currentTarget.getScreenCTM(), x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d, off = (s) => Math.hypot(s.x - x, s.y - y), s = view.stars.reduce((p, q) => (off(q) < off(p) ? q : p)); if (off(s) < 40) choose(s) }

  // --- Drawing ---
  const px = $derived(Math.min(18, view.room * 0.86))
  // Above and below the circle there is less room than beside it.
  // Browsers pick a wider or narrower cut of the letters in a scaled drawing, so each name is held to the width measured here.
  const named = (s) => { const LONG = Math.abs(Math.sin(s.a)) > 0.8 ? 139 : 160, full = short(plainName(s.company)), size = Math.max(px * 0.8, Math.min(px, (px * LONG) / wide(full, px))); let t = full; while (wide(t, size) > LONG + 2 && t.length > 4) t = `${t.replace(/…$/, '').slice(0, -1).trimEnd()}…`; return { t, size } }
  const at = (a, r) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r], arc = (a, b, r) => { const [x0, y0] = at(a, r), [x1, y1] = at(b, r); return b - a > 6.27 ? `M${CX - r} ${CY}A${r} ${r} 0 1 1 ${CX + r} ${CY}A${r} ${r} 0 1 1 ${CX - r} ${CY}` : `M${x0} ${y0}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${x1} ${y1}` }
  const beam = (s) => { const [x0, y0] = at(s.a, 44), [x1, y1] = at(s.a, s.r - s.size - 3); return s.way > 0 ? `M${x1} ${y1}L${x0} ${y0}` : `M${x0} ${y0}L${x1} ${y1}` }
  const chord = (p, q) => `M${p.x} ${p.y}Q${CX + (p.x + q.x - 2 * CX) * 0.16} ${CY + (p.y + q.y - 2 * CY) * 0.16} ${q.x} ${q.y}`
  const seen = $derived(away ? `translate(${(CX - away.x) * 2.3}px, ${(CY - away.y) * 2.3}px) scale(2.3)` : null)
</script>

<svelte:window onkeydown={keys} />
{#snippet cut()}<button class="k-x" onclick={close} aria-label="Close the evidence"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.4" /></svg></button>{/snippet}
{#snippet proof()}<div class="e-top"><h2 id="evidence-title" tabindex="-1" style:color={chosen?.c ?? GOLD}>{plainName(tie.company)}</h2>{@render cut()}</div>
  <p class="e-act"><button class="k-pill k-main" onclick={() => travel(chosen)}>Travel here</button> <a class="k-link" href="#/company/{to}">Profile</a></p>
  <div class="k-scroll e-grow">{#if gone}<p class="k-caveat" role="status">The record in this link is no longer in our data.</p>{/if}{#each tie.links as l, i (l.type + l.from)}<section><h3>{sayTie(atlas, l)}</h3><Records tie={proofOf(atlas, evidence, l)} most={2} first={i ? null : first} /></section>{/each}</div>{/snippet}
{#snippet list()}{#each KINDS.filter((k) => view.arcs.some((a) => a.id === k.id)) as k (k.id)}<h3 class="k-caps" style:color={k.c}>{k.name}</h3><ul class="e-list">{#each view.stars.filter((s) => s.group === k.id) as s (s.key)}<li><button data-key={flow ? s.key : null} class={[chosen === s && 'on']} style:opacity={flow || bright(s) ? 1 : 0.45} onclick={() => choose(s)} onpointerenter={pointed(() => { if (!flow) hot = s })} onpointerleave={() => (hot = null)}><span>{plainName(s.company)}</span><small>{s.group === 'funded' || s.group === 'backs' ? count(s.n, 'record', 'records') : s.kind.toLowerCase()}</small></button></li>{/each}</ul>{/each}{/snippet}

<Stage haze={0.9} page="explore">
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <svg class="e-sky" viewBox={flow ? `${CX - R - 24} ${CY - R - 24} ${2 * R + 48} ${2 * R + 48}` : '0 0 1600 900'} width={flow ? null : 1600} height={flow ? null : 900} role="group" aria-label="{name} and its {count(view.stars.length, 'tie', 'ties')}. {flow ? 'The list below has the same.' : 'Use the arrow keys to go round.'}" onclick={near}>
    <defs>{#each KINDS as k}<radialGradient id="e-{k.id}"><stop stop-color="#fff" /><stop offset=".18" stop-color={k.c} stop-opacity=".85" /><stop offset=".48" stop-color={k.c} stop-opacity=".22" /><stop offset="1" stop-color={k.c} stop-opacity="0" /></radialGradient>{/each}
      <radialGradient id="e-sun"><stop stop-color="#fff4d6" stop-opacity=".75" /><stop offset=".3" stop-color="#ffc94a" stop-opacity=".34" /><stop offset="1" stop-color="#ffc94a" stop-opacity="0" /></radialGradient><radialGradient id="e-disc" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={R}><stop stop-color="#12233f" stop-opacity=".6" /><stop offset="1" stop-color="#04080f" stop-opacity=".35" /></radialGradient></defs>
    <g class={['e-all', away && 'e-away']} style:transform={seen} style:transform-origin="{CX}px {CY}px">{#key focus.id + filter}<g class="e-in" style:transform-origin="{CX}px {CY}px">
      <circle cx={CX} cy={CY} r={R} fill="url(#e-disc)" />{#each [0.36, 0.58, 0.8] as q}<circle cx={CX} cy={CY} r={R * q} fill="none" stroke="#e9c98a" stroke-dasharray="1.5 5" opacity=".34" />{/each}<circle cx={CX} cy={CY} r={R} fill="none" stroke="#f1cd8a" opacity=".35" />
      {#each view.arcs as k (k.id)}<path d={arc(k.a, k.b, R + 5)} fill="none" stroke={k.c} stroke-width="8" opacity=".14" stroke-linecap="round" /><path d={arc(k.a, k.b, R + 5)} fill="none" stroke={k.c} stroke-width="2.4" stroke-linecap="round" opacity={kind && kind !== k.id ? 0.3 : 1} />{/each}
      {#each view.stars as s, i (s.key)}{@const on = bright(s)}{@const [rx, ry] = at(s.a, R)}<g class="e-tie" opacity={on ? 1 : 0.14} style:--at="{Math.min(900, i * 16)}ms">
        <path class="e-line" d={beam(s)} stroke={s.c} stroke-width={s.id === lit?.id ? 2.6 : 1.2} opacity={s.id === lit?.id ? 1 : 0.55} stroke-dasharray={s.unsure ? '3 6' : null} />{#if s.way && !s.unsure && (s.id === lit?.id || (!lit && i % 3 === 0))}<path class="e-run" d={beam(s)} style:animation-delay="{-i * 0.37}s" />{/if}
        <line x1={s.x} y1={s.y} x2={rx} y2={ry} stroke={s.c} opacity=".22" /></g>{/each}
      {#if lit}{#each view.stars.filter((s) => mates.has(s.id)) as s (s.key)}<path class="e-chord" d={chord(lit, s)} pathLength="1" />{/each}{/if}
      <circle cx={CX} cy={CY} r="96" fill="url(#e-sun)" /><circle cx={CX} cy={CY} r="36" fill="#0a1120" stroke={GOLD} stroke-width="1.6" /><g transform="translate({CX - 20} {CY - 20})"><Mark id={focus.id} size={40} color="#ffe2a8" /></g>
      {#each view.stars as s, i (s.key)}{@const on = bright(s)}{@const flip = Math.cos(s.a) < -0.001}{@const n = named(s)}{@const [tx, ty] = at(s.a, R + 16)}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <g class="e-star" data-key={flow ? null : s.key} data-id={s.id} role={flow ? null : 'button'} tabindex={flow ? null : s.key === (chosen ?? view.stars[0]).key ? 0 : -1} aria-label={flow ? null : `${sayTie(atlas, s.link)}. ${count(s.n, 'record', 'records')}`} aria-hidden={flow ? 'true' : null} aria-pressed={flow ? null : chosen === s} opacity={on ? 1 : hot ? 0.32 : 0.5} style:--at="{Math.min(900, i * 16)}ms" onpointerenter={pointed(() => { if (!flow) hot = s })} onpointerleave={() => (hot = null)} onfocus={(e) => { if (e.currentTarget.matches(':focus-visible')) hot = s }} onblur={() => (hot = null)} onclick={() => { if (!flow) choose(s) }} onkeydown={press(() => choose(s))}>
          <circle cx={s.x} cy={s.y} r={s.size * (s.id === lit?.id ? 5.4 : 3.6)} fill="url(#e-{s.group})" /><circle cx={s.x} cy={s.y} r={s.size * 0.62} fill="#fff" />{#if chosen === s}<circle class="e-ring" cx={s.x} cy={s.y} r={s.size + 8} stroke={s.c} />{/if}
          {#if !flow}<text x={tx} y={ty} dy=".34em" text-anchor={flip ? 'end' : 'start'} transform="rotate({(s.a * 180) / Math.PI + (flip ? 180 : 0)} {tx} {ty})" style:font-size="{n.size}px" textLength={wide(n.t, n.size)} lengthAdjust="spacingAndGlyphs" fill={s.id === lit?.id ? s.c : 'var(--cream)'}>{n.t}</text><path d="M{s.x} {s.y}L{at(s.a, R + 170).join(' ')}" stroke="transparent" stroke-width={Math.max(9, view.room - 2)} />{/if}<circle cx={s.x} cy={s.y} r="11" fill="transparent" /></g>{/each}
    </g>{/key}</g>
  </svg>

  <div class="e-side">
    {#if trail.length > 1}<nav class="e-trail" aria-label="Companies you came through">{#each trail as t (t)}{#if t === focus.id}<span aria-current="page">{name}</span>{:else}<a href={exploreHash({ focus: t })}>{plainName(atlas.byId.get(t))}</a><i aria-hidden="true">›</i>{/if}{/each}</nav>{/if}
    <h1>{ask}</h1><p class="e-who">{[say(focus.group), focus.country, focus.founded && `founded ${focus.founded}`].filter(Boolean).join(' · ')} · <a class="k-link" href="#/company/{focus.id}">Profile</a></p>
    {#if lost}<p class="k-caveat" role="status">{NO_RECORD} between {name} and {lost}. That is a gap in our sources, not proof that there is no tie.</p>{/if}
    {#if counts.all}<ul class="e-kinds" role="group" aria-label="Which ties to show">{#each [{ id: 'all', name: 'All ties', c: 'var(--cream)' }, ...KINDS] as k (k.id)}<li><button aria-pressed={filter === k.id} disabled={!counts[k.id]} style:--c={k.c} onclick={() => go({ filter: k.id, pair: tie && (k.id === 'all' || tie.links.some((l) => tieOf(l, focus.id) === k.id)) ? to : null })} onpointerenter={pointed(() => { if (k.id !== 'all' && !flow) kind = k.id })} onpointerleave={() => (kind = null)}><i></i>{k.name}<b>{counts[k.id] || '—'}</b></button></li>{/each}</ul>
      <p class="e-say" aria-live="polite">{#if lit}<b style:color={lit.c}>{sayTie(atlas, lit.link)}.</b> {met.length ? `Also tied to ${count(met.length, 'other name', 'other names')} here.` : 'Tied to none of the others here.'}{:else if filter === 'all'}{count(counts.all, 'company', 'companies')}{counts.all < view.stars.length ? `. ${view.stars.length - counts.all === 1 ? 'One star more, because a company' : `${view.stars.length - counts.all} stars more, because companies`} can be tied in two ways` : ''}. The nearer a star, the more records we hold.{:else}The nearer a star, the more records we hold.{/if}</p>
      {#if absent.length && filter === 'all' && !lit}<p class="e-gap">No {new Intl.ListFormat('en', { type: 'disjunction' }).format(absent)} on record. That is a gap in our sources, not proof that there are none.</p>{/if}
    {:else}<p class="e-say">We have no recorded connections for {name}. The sentence may not exist in our sources, or our program may have missed it.</p>{/if}
  </div>
  {#if counts.all}<div class="e-panel">{#if tie}{@render proof()}{:else if !flow}<h2>{FILTERS.find((f) => f.id === filter).name === 'Overview' ? 'Every tie' : KINDS.find((k) => k.id === filter).name}</h2><p class="e-hint">Point at a star to see who else it is tied to. Choose it to read the evidence, and once more to travel there.</p><div class="k-scroll e-grow">{@render list()}</div>{/if}</div>{#if flow}<div class="e-below">{@render list()}</div>{/if}{/if}
</Stage>

<style>
  .e-side { position: absolute; left: 48px; top: 96px; width: 304px; } h1 { font-size: 42px; line-height: 45px; } .e-who { margin-top: 12px !important; font-size: 16.5px; color: var(--dim); }
  .e-trail { display: flex; flex-wrap: wrap; gap: 0 9px; margin: 0 0 12px; font-size: 16px; color: var(--dim); } .e-trail a { color: var(--gold); text-decoration: none; } .e-trail a:hover { text-decoration: underline; } .e-trail i { font-style: normal; }
  .e-kinds { margin-top: 22px !important; border-top: 1px solid var(--hair); } .e-kinds li { border-bottom: 1px solid #e9c98a33; } .e-kinds button { display: flex; align-items: center; gap: 15px; width: 100%; min-height: 46px; padding: 0 8px; font-size: 20px; border-radius: 6px; } .e-kinds button:hover:enabled { background: #ffffff0d; } .e-kinds button[aria-pressed='true'] { background: color-mix(in srgb, var(--c) 13%, transparent); color: var(--c); } .e-kinds button:disabled { opacity: .45; cursor: default; } .e-kinds i { width: 11px; height: 11px; border-radius: 50%; background: var(--c); box-shadow: 0 0 10px var(--c); } .e-kinds b { margin-left: auto; font-weight: 440; font-variant-numeric: lining-nums; }
  .e-say { margin-top: 20px !important; min-height: 78px; font-size: 18px; line-height: 26px; font-style: italic; color: #e6decf; } .e-say b { font-weight: 500; } .e-gap { margin-top: 10px !important; font-size: 16px; line-height: 22px; color: var(--dim); }
  .e-panel { position: absolute; left: 1262px; top: 96px; width: 296px; height: 776px; display: flex; flex-direction: column; } h2 { font-size: 32px; line-height: 1.1; outline-offset: 4px; } .e-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; } .e-hint { margin: 8px 0 6px !important; font-size: 16.5px; line-height: 23px; font-style: italic; color: var(--dim); }
  .e-grow { flex: 1; min-height: 0; padding-right: 10px; } .e-grow section + section { margin-top: 16px; padding-top: 14px; border-top: 1px solid #ffffff22; } section h3 { margin: 4px 0 6px !important; font-size: 19px; font-style: italic; color: #e9dcc4; }
  .e-act { display: flex; align-items: center; gap: 18px; margin: 14px 0 16px !important; font-size: 18px; } h3.k-caps { margin: 20px 0 6px !important; }
  .e-list li { border-bottom: 1px solid #e9c98a26; } .e-list button { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 36px; padding: 3px 6px; font-size: 18px; line-height: 21px; border-radius: 6px; transition: opacity .2s; } .e-list button:hover, .e-list .on { background: #ffffff12; } .e-list small { font-size: 16px; color: var(--dim); white-space: nowrap; font-variant-numeric: lining-nums; }
  .e-tie, .e-star { transition: opacity .22s; } .e-star { cursor: pointer; } .e-star text { font-weight: 450; pointer-events: none; } .e-star:focus-visible { outline: none !important; } .e-star:focus-visible text { text-decoration: underline; text-underline-offset: 4px; } .e-line { fill: none; }
  .e-run { fill: none; stroke: #fff; stroke-width: 2.8; stroke-linecap: round; stroke-dasharray: .1 64; opacity: .85; animation: run 2.6s linear infinite; } .e-chord { fill: none; stroke: #fff3d8; stroke-width: 1.3; opacity: .5; stroke-dasharray: 1; animation: draw .55s ease-out backwards; pointer-events: none; } .e-ring { fill: none; stroke-width: 1.6; }
  .e-in { animation: arrive .7s cubic-bezier(.2, .8, .3, 1) backwards; } .e-star { animation: in .5s var(--at) backwards; } .e-all { transition: none; } .e-away { transition: transform .62s cubic-bezier(.6, 0, .7, .4), opacity .62s ease-in; opacity: 0; }
  @keyframes run { to { stroke-dashoffset: -64.1; } } @keyframes draw { from { stroke-dashoffset: 1; } } @keyframes in { from { opacity: 0; } } @keyframes arrive { from { opacity: 0; transform: scale(.72); } }
  :global(.k-flow) { display: flex; flex-direction: column; :is(.e-side, .e-panel) { position: static; width: auto; height: auto; } .e-sky { order: 2; width: calc(100% + 20px); height: auto; margin: 6px -10px 0; touch-action: manipulation; } .e-panel { order: 3; margin-top: 10px; } .e-below { order: 4; margin-top: 18px; } .e-kinds { display: flex; flex-wrap: wrap; gap: 8px; border: 0; } .e-kinds li { border: 0; } .e-kinds button { min-height: 44px; padding: 0 14px; gap: 9px; border: 1px solid #e9c98a44; border-radius: 22px; font-size: 17px; } .e-kinds b { margin-left: 2px; } .e-say { min-height: 0; } .e-list button { min-height: 46px; } .e-trail a, .e-trail span, .e-trail i { line-height: 44px; } .e-act a { line-height: 44px; } .k-x { width: 44px; height: 44px; } }
</style>
